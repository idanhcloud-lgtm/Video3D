"""Quiet pad + event sounds for "xe con tay ban chay nhat" (Contay). No drums, no plucks, 3 whooshes only.
    python tools/hondaben_audio.py [--mute name,...] [--stems]"""
import json
import os
import sys

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SLUG = 'hondaben'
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
put(0.05, whoosh(0.5), 0.12, 'whoosh')                               # Wave slides in
put(W('hook', 3) + 0.3, thud(), 0.2, 'thud')                        # crown lands
put(A('hook1'), whoosh(0.6), 0.1, 'whoosh')                          # magnifier
put(W('hook1', 5), ting(), 0.1, 'ting')
put(A('hook2') + 0.1, pop(), 0.1, 'pop')                             # clipboard
put(W('hook2', 12), press_clank(), 0.25, 'clank')                    # crown cracks
put(W('s1', 4), whoosh(), 0.1, 'whoosh')
for k in range(12):
    put(W('s1', 4) + k * 0.25, tick(), 0.05, 'tick')                 # counter
put(A('s1b'), whoosh(), 0.12, 'whoosh')
for i in range(9):
    put(W('s1b', 9) + i * 0.06, pop(), 0.05, 'pop')                  # 9 Hondas light up
put(W('s2', 6), whoosh(0.6), 0.12, 'whoosh')                         # Dream
put(W('s2', 6) + 0.4, shine(), 0.12, 'shine')
put(A('s2b'), scrape(), 0.06, 'scrape')                              # photo
put(W('s3', 4) + 0.1, thud(), 0.3, 'thud')                           # warning slams
put(W('s3', 9) + 0.35, knock(), 0.18, 'knock')                       # tools land
put(A('s4') + 0.1, pop(), 0.1, 'pop')
for i in range(3):
    put(W('s4', 7) + 0.25 + i * 0.3, tick(), 0.08, 'tick')           # checks
put(W('s5', 3), whoosh(), 0.1, 'whoosh')
put(W('s5', 10), ting(), 0.12, 'ting')
put(A('s6'), whoosh(), 0.1, 'whoosh')
put(W('s6', 4), whoosh(), 0.1, 'whoosh')
put(W('twist', 3), ting(), 0.12, 'ting')
put(W('twist', 9), shine(), 0.12, 'shine')
put(A('s7') + 0.1, whoosh(0.8), 0.1, 'whoosh')                       # magnifier sweep
put(A('s7b'), pop(), 0.08, 'pop')
put(W('s7b', 7), pop(), 0.08, 'pop')
put(W('s7b', 8) + 0.5, thud(), 0.28, 'thud')                         # BMW bar tops out
put(A('s8') + 0.1, drip(), 0.14, 'drip')                             # question mark
for i in (5, 7, 10):
    put(W('s9', i), pop(), 0.1, 'pop')
    put(W('s9', i) + 0.25, ting(), 0.07, 'ting')
put(W('end', 1), scrape(), 0.1, 'scrape')                            # crown falls
put(W('end', 1) + 0.6, thud(), 0.18, 'thud')
put(A('endb'), whoosh(), 0.12, 'whoosh')
put(W('endb', 6), shine(), 0.15, 'shine')                            # shield
put(A('vote') + 0.2, thud(), 0.2, 'thud')
for i in range(6):
    put(A('vote') + 0.4 + i * 0.4, pop(), 0.08, 'pop')

full = sum(STEMS.values())
peak = np.abs(full).max()
mix = full - sum((STEMS[m] for m in MUTE if m in STEMS), np.zeros(N))
mix[-int(SR * 0.8):] *= np.linspace(1, 0, int(SR * 0.8))
wavfile.write(os.path.join(ROOT, 'public', 'audio', SLUG + '_bed.wav'), SR, (mix / peak * 0.8 * 32767).astype(np.int16))
print('ok', round(END, 2), 's  peak', round(float(peak), 3))
