"""Shared Whisper alignment: transcribe a voice file locally (faster-whisper) and time subtitle lines and
animation beats against it. Used by align_whisper.py (engine video) and align_motor.py (motor video).

align(audio, cache, subs, beats, out_json):
  subs  = [(line id, text exactly as spoken), ...]   one subtitle line each
  beats = {beat id: [(line, word) start, optional (line, word) end]}   (line, -1) = end of that line
Output JSON: {duration, phrases: [{id, text, start, end, words}], beats: {id: [start, end]}}
"""
import difflib
import json
import os
import re
import subprocess
import unicodedata

MODEL = 'large-v3'
LEAD, TAIL = 0.08, 0.25  # s before the first / after the last word of a subtitle line


def norm(s):
    s = unicodedata.normalize('NFD', s.lower().replace('đ', 'd'))
    return re.sub(r'[^a-z0-9]', '', ''.join(c for c in s if unicodedata.category(c) != 'Mn'))


def probe_duration(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path],
                         capture_output=True, text=True, check=True).stdout
    return float(out)


def transcribe(audio_path, cache, language='vi'):
    if os.path.exists(cache):
        return json.load(open(cache, encoding='utf-8'))
    import numpy as np
    from faster_whisper import WhisperModel
    # decode with ffmpeg ourselves: faster-whisper's PyAV reader breaks on some PyAV versions
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', audio_path, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'],
                         capture_output=True, check=True).stdout
    audio = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    model = WhisperModel(MODEL, device='cpu', compute_type='int8')
    segs, _ = model.transcribe(audio, language=language, word_timestamps=True, beam_size=5,
                               condition_on_previous_text=False)
    words = [{'w': w.word.strip(), 's': round(w.start, 3), 'e': round(w.end, 3)} for seg in segs for w in seg.words]
    os.makedirs(os.path.dirname(cache), exist_ok=True)
    json.dump(words, open(cache, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    return words


def align(audio_path, cache, SUBS, BEATS, out_json):
    dur = probe_duration(audio_path)
    heard = transcribe(audio_path, cache)

    # heard syllables: split tokens on spaces/hyphens, spread glued syllables ("piston") over the token span
    hs, ht = [], []
    for w in heard:
        parts = [p for p in re.split(r'[\s\-]+', w['w']) if norm(p)]
        for i, p in enumerate(parts):
            hs.append(norm(p))
            ht.append((w['s'] + (w['e'] - w['s']) * i / len(parts), w['s'] + (w['e'] - w['s']) * (i + 1) / len(parts)))

    # script syllables, remembering which line/word each belongs to
    ss, owner = [], []
    for li, (_, text) in enumerate(SUBS):
        for wi, word in enumerate(text.split()):
            for si, syl in enumerate(word.split('-')):
                ss.append(norm(syl))
                owner.append((li, wi, si))

    times = [None] * len(ss)
    for a, b, n in difflib.SequenceMatcher(None, ss, hs, autojunk=False).get_matching_blocks():
        for k in range(n):
            times[a + k] = ht[b + k]
    print(f'{sum(t is not None for t in times)}/{len(ss)} script syllables matched ({len(hs)} heard)')

    known = [i for i, t in enumerate(times) if t is not None]
    for i in range(len(times)):
        if times[i] is not None:
            continue
        lo = max((k for k in known if k < i), default=None)
        hi = min((k for k in known if k > i), default=None)
        t0 = times[lo][1] if lo is not None else 0.0
        t1 = times[hi][0] if hi is not None else dur
        a, b = (lo if lo is not None else -1), (hi if hi is not None else len(times))
        times[i] = (t0 + (t1 - t0) * (i - a - 1) / (b - a - 1), t0 + (t1 - t0) * (i - a) / (b - a - 1))

    phrases = []
    for li, (lid, text) in enumerate(SUBS):
        idx = [i for i, o in enumerate(owner) if o[0] == li]
        phrases.append({'id': lid, 'text': text, 'start': times[idx[0]][0] - LEAD, 'end': times[idx[-1]][1] + TAIL,
                        'words': [round(times[i][0], 3) for i in idx if owner[i][2] == 0]})
    phrases[0]['start'] = 0.0
    for i in range(len(phrases) - 1):
        phrases[i]['end'] = min(phrases[i]['end'], phrases[i + 1]['start'])
    phrases[-1]['end'] = dur
    for p in phrases:
        p['start'], p['end'] = round(p['start'], 3), round(p['end'], 3)

    line = {p['id']: p for p in phrases}

    def anchor(a):
        p = line[a[0]]
        return p['end'] if a[1] == -1 else p['words'][a[1]]

    beats = {}
    for bid, spec in BEATS.items():
        start = anchor(spec[0])
        end = anchor(spec[1]) if len(spec) > 1 else line[spec[0][0]]['end']
        beats[bid] = [round(start, 3), round(max(end, start + 0.1), 3)]

    json.dump({'duration': round(dur, 3), 'phrases': phrases, 'beats': beats},
              open(out_json, 'w', encoding='utf-8'), ensure_ascii=False, indent=None,
              separators=(',', ':'))
    for p in phrases:
        print(f"{p['start']:7.2f} {p['end']:7.2f}  {p['text']}")
    print(' '.join(f'{k}={v[0]:.2f}' for k, v in beats.items()))



HALLUCINATIONS = ('subscribe', 'ghiền', 'mì gõ', 'bỏ lỡ', 'hấp dẫn', 'đăng ký kênh')


def phrase_pass(audio_path, a, b, model='large-v3', min_gap=0.22):
    """Re-transcribe [a, b] phrase by phrase: split at pauses (ffmpeg silencedetect), pad each phrase with 0.5 s of
    silence and transcribe it on its own. Fixes Whisper's "Hãy subscribe cho kênh…" hallucinations on long passes.
    Returns words [{w, s, e}] in absolute seconds; phrases that still look hallucinated are dropped (and printed)."""
    import numpy as np
    from faster_whisper import WhisperModel
    log = subprocess.run(['ffmpeg', '-v', 'info', '-ss', str(a), '-t', str(b - a), '-i', audio_path, '-af',
                          f'silencedetect=n=-40dB:d={min_gap}', '-f', 'null', '-'], capture_output=True, text=True).stderr
    starts = [float(x) + a for x in re.findall(r'silence_start: ([0-9.]+)', log)]
    ends = [float(x) + a for x in re.findall(r'silence_end: ([0-9.]+)', log)]
    cuts = [a] + [(s + e) / 2 for s, e in zip(starts, ends) if a + 0.3 < (s + e) / 2 < b - 0.3] + [b]
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', audio_path, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    m = WhisperModel(model, device='cpu', compute_type='int8')
    pad = np.zeros(8000, np.float32)
    words = []
    for c0, c1 in zip(cuts, cuts[1:]):
        if c1 - c0 < 0.25:
            continue
        seg = np.concatenate([pad, x[int(c0 * 16000):int(c1 * 16000)], pad])
        segs, _ = m.transcribe(seg, language='vi', word_timestamps=True, beam_size=5, condition_on_previous_text=False)
        ws = [{'w': w.word.strip(), 's': round(max(c0, w.start + c0 - 0.5), 3), 'e': round(min(c1, w.end + c0 - 0.5), 3)}
              for s in segs for w in s.words]
        text = ' '.join(w['w'] for w in ws).lower()
        if any(h in text for h in HALLUCINATIONS):
            print(f'  dropped {c0:.2f}-{c1:.2f}: {text}')
            continue
        print(f'  {c0:6.2f}-{c1:6.2f}: {text}')
        words += ws
    return words


def patch_cache(cache, a, b, new_words):
    """replace the cached words in [a, b) with new_words"""
    words = json.load(open(cache, encoding='utf-8'))
    words = [w for w in words if not (a <= w['s'] < b)] + new_words
    words.sort(key=lambda w: w['s'])
    json.dump(words, open(cache, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    return words
