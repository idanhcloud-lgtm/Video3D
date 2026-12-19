"""Time subtitle lines against a voice file without a speech model (huggingface.co is not reachable from the
cloud container, so Whisper cannot download its weights).

Every Vietnamese word is one syllable and each syllable is one peak of the loudness envelope. The peaks are spread
over the script words in order; pauses found by silencedetect snap the start and end of each line.
Works well when the voice follows the script word for word. If the peak count printed is far from the word count
(more than about 10 %), the voice differs from the script: fix SUBS or re-record before trusting the times.

Line boundaries are chosen by dynamic programming over pauses and inter-peak gaps (each line should hold as
many peaks as words; ending a line without a pause costs a little), then the words of each line are taken from the peaks inside
it, so a miscount in one line does not shift the rest. Lines whose peak count is far from their word count are
flagged in the printout: check those by ear.
Pass speed=1.2 with the ORIGINAL voice when the published voice is sped up: peaks separate better at speed 1.

Usage from a per-video script (copy templates/video-2-5d/tools/align_template.py):
    from syllable_align import align
    align('public/voice/<slug>.mp3', SUBS, 'src/data/<slug>Voice.json')
Output: {duration, phrases: [{id, text, start, end, words: [start of each word]}]}  (same shape as whisper_align)
"""
import json
import re
import subprocess

import numpy as np
from scipy.signal import find_peaks

LEAD, TAIL = 0.08, 0.25  # s before the first / after the last word of a line


def probe_duration(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path],
                         capture_output=True, text=True, check=True).stdout
    return float(out)


def pauses(path, noise_db=-38, min_len=0.08):
    log = subprocess.run(['ffmpeg', '-v', 'info', '-i', path, '-af', f'silencedetect=n={noise_db}dB:d={min_len}', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r'silence_start: ([0-9.]+)', log)]
    ends = [float(x) for x in re.findall(r'silence_end: ([0-9.]+)', log)]
    return list(zip(starts, ends))


def syllable_peaks(path, prominence=3.0, min_gap=0.09):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.int16).astype(np.float64) / 32768
    c = np.concatenate([[0], np.cumsum(x * x)])
    win, hop = 400, 160  # 25 ms window, 10 ms hop
    idx = np.arange(0, len(x) - win, hop)
    rms = np.sqrt((c[idx + win] - c[idx]) / win)
    h = np.hanning(9)
    env = np.convolve(rms, h / h.sum(), 'same')
    db = 20 * np.log10(env + 1e-6)
    peaks, _ = find_peaks(db, prominence=prominence, distance=max(1, int(min_gap * 100)), height=db.max() - 35)
    return (peaks * hop + win / 2) / 16000


def _vi_num(n):
    """Syllables when a number is read aloud in Vietnamese (157 = mot tram nam muoi bay = 5)."""
    if n < 10:
        return 1
    if n < 20:
        return 1 if n == 10 else 2
    if n < 100:
        return 2 + (n % 10 > 0)
    if n < 1000:
        r = n % 100
        return 2 + (0 if r == 0 else 2 if r < 10 else _vi_num(r))
    if n < 1_000_000:
        r = n % 1000
        tail = 0 if r == 0 else (2 + (2 if r < 10 else _vi_num(r))) if r < 100 else _vi_num(r)
        return _vi_num(n // 1000) + 1 + tail
    return _vi_num(n // 1_000_000) + 1 + (_vi_num(n % 1_000_000) if n % 1_000_000 else 0)


def syllables(word):
    """Spoken syllables of one subtitle word: 1 for a Vietnamese word, more for a number written in digits."""
    digits = re.sub(r'[.,]', '', re.sub(r'[^0-9.,]', '', word))
    return _vi_num(int(digits)) if digits.isdigit() else 1


def _spread(peaks, a, b, w):
    """w word starts inside [a, b]: the peaks found there, resampled to w if the count differs."""
    inside = [float(x) for x in peaks if a - 0.02 <= x <= b]
    if not inside:
        return [a + (b - a) * j / w for j in range(w)], 0
    if len(inside) == w:
        return inside, len(inside)
    idx = np.linspace(0, len(inside) - 1, w) if len(inside) > w else None
    if idx is not None:
        return [inside[round(i)] for i in idx], len(inside)
    # fewer peaks than words: interpolate between the peaks and the line end
    pts = np.interp(np.linspace(0, len(inside), w, endpoint=False), np.arange(len(inside) + 1), inside + [b - 0.1])
    return [float(x) for x in pts], len(inside)


def align(audio, subs, out_json, speed=1.0, spoken=None, **peak_opts):
    """spoken: {word: syllables} for foreign words read as several syllables (Vario=3, Indonesia=5).
    speed > 1: audio is the ORIGINAL voice, times are divided by speed (for a voice later sped up with atempo).
    Syllables are counted more reliably on the original speed."""
    dur = probe_duration(audio)
    gaps = pauses(audio)
    peaks = syllable_peaks(audio, **peak_opts)
    spoken = {k.lower(): v for k, v in (spoken or {}).items()}
    sylls = [[spoken.get(re.sub(r'[^\w]', '', x).lower(), syllables(x)) for x in text.split()] for _, text in subs]  # per word
    words = [sum(ws) for ws in sylls]                                     # syllables per line
    total = sum(words)
    scale = len(peaks) / total
    print(f'{len(peaks)} syllable peaks for {total} spoken syllables ({100 * (len(peaks) - total) / total:+.1f} %)')
    pk = lambda i: float(peaks[min(len(peaks) - 1, max(0, i))])
    # 1. line boundaries by dynamic programming: candidates are every pause and every gap between two peaks;
    #    a line costs (peaks inside - words)^2, plus NO_PAUSE if it ends without a pause (read on in one breath).
    NO_PAUSE = 2.0
    cands = [(0.0, 0.0, True)]
    cands += [(x, y, True) for x, y in gaps if 0 < x and y < dur]
    cands += [((peaks[i] + peaks[i + 1]) / 2 - 0.01, (peaks[i] + peaks[i + 1]) / 2 + 0.01, False)
              for i in range(len(peaks) - 1) if not any(x - 0.05 <= (peaks[i] + peaks[i + 1]) / 2 <= y + 0.05 for x, y in gaps)]
    cands.sort()
    cands.append((dur, dur, True))
    C, L = len(cands), len(subs)
    cnt = np.searchsorted(peaks, [c[1] for c in cands])  # peaks before the end of each candidate
    INF = 1e18
    best = np.full((L + 1, C), INF)
    back = np.zeros((L + 1, C), int)
    best[0, 0] = 0
    for i in range(1, L + 1):
        w = words[i - 1]
        for k in range(1, C):
            if i == L and k != C - 1:
                continue
            pen = 0 if cands[k][2] else NO_PAUSE
            for j in range(k):
                if best[i - 1, j] >= INF:
                    continue
                n = int(np.searchsorted(peaks, cands[k][0]) - cnt[j])
                if n <= 0:
                    continue
                c = best[i - 1, j] + (n - w) ** 2 + pen
                if c < best[i, k]:
                    best[i, k], back[i, k] = c, j
    path, k = [], C - 1
    for i in range(L, 0, -1):
        path.append(k)
        k = back[i, k]
    path = [0] + path[::-1]
    starts = [cands[path[i]][1] for i in range(L)]
    ends = [cands[path[i + 1]][0] for i in range(L)]
    starts[0] = 0.0
    # 2. words of each line from the peaks inside it
    out = []
    for i, ((pid, text), w) in enumerate(zip(subs, words)):
        st_syl, found = _spread(peaks, starts[i], ends[i], w)
        first = np.concatenate([[0], np.cumsum(sylls[i])[:-1]]).astype(int)  # first syllable of each word
        wt = [st_syl[k] for k in first]
        flag = '' if abs(found - w) <= max(1, w // 4) else f'   <-- {found} peaks / {w} syllables'
        st = max(starts[i], wt[0] - LEAD) if i else 0.0
        out.append({'id': pid, 'text': text, 'start': st, 'end': ends[i], 'words': [x - 0.05 for x in wt], 'flag': flag})
    for p in out:
        for key in ('start', 'end'):
            p[key] = round(p[key] / speed, 3)
        p['words'] = [round(max(0.0, x) / speed, 3) for x in p['words']]
        print(f"{p['start']:7.2f} {p['end']:7.2f}  {p['id']:<10} {p['text']}{p.pop('flag')}")
    with open(out_json, 'w', encoding='utf-8') as f:
        json.dump({'duration': round(dur / speed, 3), 'phrases': out}, f, ensure_ascii=False, separators=(',', ':'))
    return out
