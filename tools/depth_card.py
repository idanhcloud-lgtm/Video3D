"""Depth + normal maps for green-screen sprites, for the three.js DepthCard (src/common/DepthCard.tsx).

    python tools/depth_card.py sheet.png outdir name1 name2 ... [--rows N] [--depth sheet_depth.png] [--detail 0.45]

Cuts the sheet exactly like tools/green_cut.py (same objects, same crop, same 2x size), then for each object writes
<name>_depth.png (grey, white = near) and <name>_normal.png (tangent-space normal map) next to <name>.png.
Depth = a dome from the silhouette (distance to the edge) so every object has volume, blended with the detail of a
ChatGPT "depth map" of the same sheet when given (--depth). ChatGPT tends to return a shaded clay render rather
than true depth, so only its high-frequency detail is trusted (--detail sets how much).
"""
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

args = [a for a in sys.argv[1:] if not a.startswith('--')]
opt = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
rows = int(opt('--rows', 2))
dpath = opt('--depth', None)
detail = float(opt('--detail', 0.45))
for v in (str(rows), dpath, str(detail)):
    if v in args:
        args.remove(v)
src, out, names = args[0], args[1], args[2:]

im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32) / 255
r, g, b = im[..., 0], im[..., 1], im[..., 2]
alpha = np.clip(1 - (np.clip(g - np.maximum(r, b), 0, 1) - 0.06) / 0.62, 0, 1)
solid = alpha > 0.04
dmap = None
if dpath:
    dmap = np.asarray(Image.open(dpath).convert('L').resize((im.shape[1], im.shape[0]), Image.LANCZOS)).astype(np.float32) / 255

lab, n = ndi.label(ndi.binary_dilation(solid, iterations=3))
objs = [(i + 1, s) for i, s in enumerate(ndi.find_objects(lab)) if (lab[s] == i + 1).sum() > 2500]
H = im.shape[0]
objs.sort(key=lambda o: (int((o[1][0].start + o[1][0].stop) / 2 / (H / rows)), o[1][1].start))

for (i, _), name in zip(objs, names):
    mask = solid & (lab == i)
    ys, xs = np.where(mask)
    y0, y1, x0, x1 = max(0, ys.min() - 4), ys.max() + 5, max(0, xs.min() - 4), xs.max() + 5
    m = mask[y0:y1, x0:x1]
    dist = ndi.distance_transform_edt(m)
    dome = np.sqrt(np.clip(dist / max(1.0, dist.max()), 0, 1))           # rounded volume from the silhouette
    depth = dome
    if dmap is not None:
        d = dmap[y0:y1, x0:x1]
        hi = d - ndi.gaussian_filter(d, 18)                                  # keep only the fine relief
        depth = dome + detail * hi * 2.2
    depth = ndi.gaussian_filter(np.where(m, depth, 0), 1.2)
    depth = np.clip((depth - depth[m].min()) / max(1e-6, np.ptp(depth[m])), 0, 1) * m
    gy, gx = np.gradient(ndi.gaussian_filter(depth, 1.5) * 40)
    nrm = np.dstack([-gx, gy, np.ones_like(gx)])
    nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)
    size = ((x1 - x0) * 2, (y1 - y0) * 2)
    Image.fromarray((depth * 255).astype(np.uint8)).resize(size, Image.LANCZOS).save(f'{out}/{name}_depth.png')
    Image.fromarray(((nrm * 0.5 + 0.5) * 255).astype(np.uint8)).resize(size, Image.LANCZOS).save(f'{out}/{name}_normal.png')
    print(name, size)
