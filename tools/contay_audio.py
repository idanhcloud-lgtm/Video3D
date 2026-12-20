"""Quiet pad + event sounds for "xe con tay ban chay nhat" (Contay). No drums, no plucks, 3 whooshes only.
    python tools/contay_audio.py [--mute name,...] [--stems]"""
import json
import os
import sys

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SLUG = 'contay'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V = json.load(open(os.path.join(ROOT, 'src', 'data', SLUG + 'Voice.json'), encoding='utf-8'))
PH = {p['id']: p for p in V['phrases']}
W = lambda i, k: PH[i]['words'][k]
A = lambda i: PH[i]['start']
SR = 48000
END = V['duration'] + 0.6
N = int(SR * END)
rng = np.random.default_rng(5)
MUTE = sys.argv[sys.argv.index('--mute') + 1].split(',') if '--mute' in sys.argv else []
STEMS = {}
norm = lambda s: s / np.abs(s).max()
tt = lambda d: np.arange(int(SR * d)) / SR


def filt(x, lo=None, hi=None):
    if lo and hi:
        return sosfilt(butter(2, [lo, hi], btype='band', fs=SR, output='sos'), x)
    return sosfilt(butter(2, lo or hi, btype='high' if lo else 'low', fs=SR, output='sos'), x)


def put(t, s, g, name):
    i = int(t * SR)
    if 0 <= i < N:
        j = min(N, i + len(s))
        STEMS.setdefault(name, np.zeros(N))[i:j] += g * s[:j - i]


def env(s, a=0.03, r=0.08):
    x = np.arange(len(s)) / SR
    return s * np.minimum(1, x / a) * np.minimum(1, np.maximum(0, len(s) / SR - x) / r)


def pad(fs, d):
    x = tt(d)
    s = sum(np.sin(2 * np.pi * f * m * x + p) for f in fs for m, p in ((1, 0), (1.004, 1), (0.996, 2)))
    return norm(filt(s, hi=1400)) * np.minimum(1, x / 0.9) * np.minimum(1, (d - x) / 0.9)


def whoosh(d=0.5):
    x = tt(d)
    n, k = rng.standard_normal(len(x)), x / d
    return norm((filt(n, 250, 900) * (1 - k) + filt(n, 900, 3200) * k) * np.sin(np.pi * k) ** 2)


def hiss(d):
    return env(norm(filt(rng.standard_normal(int(SR * d)), 3500, 9000)), 0.05, 0.25)


def voiced(f, d, bright=0.5):
    """sung-like tone: harmonics with a soft roll-off and slight vibrato; f = number or array"""
    x = tt(d)
    f = np.broadcast_to(f, x.shape) * (1 + 0.006 * np.sin(2 * np.pi * 5.2 * x))
    ph = 2 * np.pi * np.cumsum(f) / SR
    return env(norm(sum(np.sin(k * ph) * bright ** (k - 1) for k in range(1, 9))))


def honk(d=0.26):
    x = tt(d)
    ph = 2 * np.pi * np.cumsum(330 - 90 * x / d) / SR
    return env(norm(filt(np.sign(np.sin(ph)) * (0.7 + 0.3 * np.sin(2 * np.pi * 38 * x)), 500, 2600)), 0.01, 0.06)


def chirp(f, d=0.16):
    x = tt(d)
    return env(norm(np.sin(2 * np.pi * np.cumsum(f * (1 + 0.12 * np.sin(2 * np.pi * 14 * x))) / SR)), 0.01, 0.05)


def thud():
    x = tt(0.16)
    return norm(np.sin(2 * np.pi * 170 * x) * np.exp(-x / 0.03) + 0.5 * filt(rng.standard_normal(len(x)), 600, 3000) * np.exp(-x / 0.008))


def tick():
    x = tt(0.08)
    return norm(np.sin(2 * np.pi * 1300 * x) * np.exp(-x / 0.016))


def shine(d=1.4):
    x = tt(d)
    return norm(sum(np.sin(2 * np.pi * f * x) * np.exp(-x * (2 + i)) * (x > i * 0.06) for i, f in enumerate((1046, 1318, 1568, 2093))))


CH = [(130.8, 164.8, 196.0), (98.0, 146.8, 196.0), (110.0, 164.8, 220.0), (87.3, 130.8, 174.6)]
t, i = 0.0, 0
while t < END:
    put(max(0, t - 0.3), pad(CH[i % 4], 4.0), 0.3, 'pad')
    t, i = t + 3.2, i + 1


def knock():
    x = tt(0.12)
    return norm(sum(np.sin(2 * np.pi * f * x) * np.exp(-x / d) for f, d in ((1900, 0.018), (2750, 0.012), (420, 0.03))))


def scrape(d=0.55):
    x = tt(d)
    return env(norm(filt(rng.standard_normal(len(x)), 1800, 5200) * (0.6 + 0.4 * np.sin(2 * np.pi * 31 * x))), 0.02, 0.2)




def ting():
    x = tt(0.9)
    return norm(sum(np.sin(2 * np.pi * f * x) * np.exp(-x * d) for f, d in ((2637, 5), (3520, 7), (5274, 11))))


def pop():
    x = tt(0.09)
    return norm(np.sin(2 * np.pi * (500 + 1400 * x / 0.09) * x) * np.exp(-x / 0.025))


def drip():
    x = tt(0.18)
    return norm(np.sin(2 * np.pi * (900 + 900 * x / 0.18) * x) * np.exp(-x / 0.04))


def press_clank():
    x = tt(0.25)
    return norm(sum(np.sin(2 * np.pi * f * x) * np.exp(-x / d) for f, d in ((310, 0.06), (740, 0.04), (1630, 0.02))) + 0.4 * filt(rng.standard_normal(len(x)), 800, 4000) * np.exp(-x / 0.01))


def heartbeat():
    s = np.zeros(int(SR * 0.6))
    for o in (0, 0.22):
        x = tt(0.14)
        b = np.sin(2 * np.pi * 55 * x) * np.exp(-x / 0.04)
        i = int(o * SR); s[i:i + len(b)] += b
    return norm(filt(s, hi=300))


put(0.0, heartbeat(), 0.25, 'beat')
for i in range(10):
    put(0.1 + i * 0.12, tick(), 0.05, 'tick')                     # crowd rows pop
put(W('hook1', 1), whoosh(0.6), 0.12, 'whoosh')
put(W('hook1', 5), shine(), 0.13, 'shine')
put(W('hook1', 5) + 0.5, thud(), 0.2, 'thud')                      # crown lands
put(A('hook2') + 0.1, ting(), 0.12, 'ting')
put(W('hook2', 4), press_clank(), 0.25, 'clank')                   # crown cracks
put(A('s1b') - 0.1, whoosh(), 0.14, 'whoosh')
put(W('s1b', 6), pop(), 0.12, 'pop')
put(W('s2', 2) + 0.25, knock(), 0.2, 'knock')
put(W('s2', 4) + 0.25, knock(), 0.2, 'knock')
put(W('s2', 8) + 0.25, thud(), 0.22, 'thud')
for k in range(10):
    put(W('s3', 4) + k * 0.1, tick(), 0.06, 'tick')
put(W('s3', 7) + 0.2, ting(), 0.13, 'ting')
put(W('s4', 2), whoosh(), 0.13, 'whoosh')
put(W('s4', 6) + 0.25, thud(), 0.28, 'thud')                        # gloves
put(A('s4b'), scrape(), 0.1, 'scrape')
put(W('turn', 5), shine(), 0.15, 'shine')
put(W('turn', 7) + 0.3, thud(), 0.18, 'thud')
put(W('s5', 10), whoosh(0.8), 0.16, 'whoosh')
put(W('s5', 10) + 0.7, thud(), 0.3, 'thud')                         # crown lands on Winner X
put(W('s6', 5), scrape(), 0.1, 'scrape')
put(A('s6b'), scrape(), 0.1, 'scrape')
put(W('twist', 7), drip(), 0.14, 'drip')
put(W('twist2', 5), thud(), 0.25, 'thud')
for i in range(8):
    put(W('twist3', 7) + i * 0.05, pop(), 0.06, 'pop')
put(W('end', 7), ting(), 0.12, 'ting')
put(A('endb') + 0.2, shine(), 0.14, 'shine')
put(W('end2', 5), drip(), 0.12, 'drip')
put(A('vote') + 0.2, thud(), 0.2, 'thud')
for i in range(6):
    put(A('vote') + 0.5 + i * 0.42, pop(), 0.08, 'pop')

full = sum(STEMS.values())
peak = np.abs(full).max()
mix = full - sum((STEMS[m] for m in MUTE if m in STEMS), np.zeros(N))
mix[-int(SR * 0.8):] *= np.linspace(1, 0, int(SR * 0.8))
wavfile.write(os.path.join(ROOT, 'public', 'audio', SLUG + '_bed.wav'), SR, (mix / peak * 0.8 * 32767).astype(np.int16))
print('ok', round(END, 2), 's  peak', round(float(peak), 3))
