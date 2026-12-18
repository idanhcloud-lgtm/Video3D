"""Time subtitle lines against a voice file without a speech model (huggingface.co is not reachable from the
cloud container, so Whisper cannot download its weights).

Every Vietnamese word is one syllable and each syllable is one peak of the loudness envelope. The peaks are spread
over the script words in order; pauses found by silencedetect snap the start and end of each line.
Works well when the voice follows the script word for word. If the peak count printed is far from the word count
(more than about 10 %), the voice differs from the script: fix SUBS or re-record before trusting the times.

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


def align(audio, subs, out_json, **peak_opts):
    dur = probe_duration(audio)
    gaps = pauses(audio)
    peaks = syllable_peaks(audio, **peak_opts)
    words = [len(text.split()) for _, text in subs]
    total = sum(words)
    scale = len(peaks) / total
    print(f'{len(peaks)} syllable peaks for {total} words ({100 * (len(peaks) - total) / total:+.1f} %)')
    pk = lambda i: float(peaks[min(len(peaks) - 1, max(0, i))])
    starts, ends, word_times, k = [], [], [], 0
    for w in words:
        first, last = pk(round(k * scale)), pk(round((k + w) * scale) - 1)
        pe = [b for a, b in gaps if first - 0.6 <= b <= first]
        ps = [a for a, b in gaps if last <= a <= last + 0.6]
        starts.append(pe[-1] if pe else first - LEAD)
        ends.append(ps[0] if ps else last + TAIL)
        word_times.append([round(pk(round((k + j) * scale)) - 0.05, 3) for j in range(w)])
        k += w
    starts[0] = 0.0
    for i in range(len(starts) - 1):
        ends[i] = min(ends[i], starts[i + 1])
    ends[-1] = dur
    out = [{'id': pid, 'text': text, 'start': round(starts[i], 3), 'end': round(ends[i], 3), 'words': word_times[i]}
           for i, (pid, text) in enumerate(subs)]
    with open(out_json, 'w', encoding='utf-8') as f:
        json.dump({'duration': round(dur, 3), 'phrases': out}, f, ensure_ascii=False, separators=(',', ':'))
    for p in out:
        print(f"{p['start']:7.2f} {p['end']:7.2f}  {p['id']:<10} {p['text']}")
    return out
