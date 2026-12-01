"""Add the far (right) leg to src/data/gan_runAnchors.json, found from the rendered runner frames.

The Blender export only tracked the near (left) leg: heel, calf and z (foot height). The right leg is read
from the alpha mask of public/blender/gan_run/f####.webp: below y=1150 the lower legs form one or two blobs;
the blob that is not the left foot (or the merged blob while the left foot is in the air) is the right leg.
Its sole point gets the same heel/calf offsets the left leg has at ground contact. Frames where the right leg
is hidden behind the left one are interpolated. Adds heelR, calfR, zR to every frame.
Usage (from gan-v2/): ../.venv/bin/python -I tools/run_far_leg.py   (needs numpy, scipy, pillow)
"""
import json

import numpy as np
from PIL import Image
from scipy import ndimage

PATH = 'src/data/gan_runAnchors.json'
TOP, GROUND_R = 1150, 1449  # band of the lower legs; screen y of the right sole on the ground
d = json.load(open(PATH))
F = d['frames']

def blobs(f):
    m = np.array(Image.open(f'public/blender/gan_run/f{f:04d}.webp'))[..., 3] > 200
    lab, n = ndimage.label(m[TOP:])
    out = []
    for i in range(1, n + 1):
        ys, xs = np.where(lab == i)
        if len(ys) < 400:
            continue
        yb = ys.max()
        out.append(np.array([xs[ys >= yb - 25].mean(), yb + TOP]))
    return out

# left-leg offsets heel/calf - sole at ground contact
soles = []
for a in F:
    b = blobs(a['f'])
    a['_b'] = b
    if a['z'] < 0.03 and len(b) == 1:
        soles.append((np.array(a['heel']) - b[0], np.array(a['calf']) - b[0]))
HEEL = np.mean([s[0] for s in soles], axis=0)
CALF = np.mean([s[1] for s in soles], axis=0)

right = []
for a in F:
    b, lsole = a.pop('_b'), np.array(a['heel']) - HEEL
    if len(b) >= 2:
        b.sort(key=lambda p: np.hypot(*(p - lsole)))
        right.append(b[-1] if len(b) == 2 else b[1])
    elif len(b) == 1 and a['z'] > 0.08:
        right.append(b[0])  # left foot is up: the lowest point of the merged blob is the right foot
    else:
        right.append(None)
idx = [i for i, r in enumerate(right) if r is not None]
for c in range(2):
    vals = np.interp(range(len(F)), idx, [right[i][c] for i in idx])
    for i, a in enumerate(F):
        a.setdefault('_r', [0, 0])[c] = vals[i]
for a in F:
    s = np.array(a.pop('_r'))
    a['heelR'] = [round(float(v), 1) for v in s + HEEL]
    a['calfR'] = [round(float(v), 1) for v in s + CALF]
    a['zR'] = round(max(0.0, (GROUND_R - float(s[1])) / 300), 4)
json.dump(d, open(PATH, 'w'), separators=(',', ':'))
print('heel offset', HEEL, 'calf offset', CALF)
print('right strikes', [a['f'] for i, a in enumerate(F) if i and a['zR'] < 0.04 and F[i - 1]['zR'] >= 0.04])
print('left strikes ', [a['f'] for i, a in enumerate(F) if i and a['z'] < 0.04 and F[i - 1]['z'] >= 0.04])
