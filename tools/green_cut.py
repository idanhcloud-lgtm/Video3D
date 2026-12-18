"""Cut a ChatGPT parts sheet on flat #00FF00 into transparent sprites (one PNG per object), removing green spill.

    python tools/green_cut.py in.png outdir name1 name2 ...   names in reading order (row by row, left to right)
    --one : keep the whole sheet as a single sprite;  --rows N : number of rows (default 2)
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

args = [a for a in sys.argv[1:] if not a.startswith('--')]
one = '--one' in sys.argv
rows = int(sys.argv[sys.argv.index('--rows') + 1]) if '--rows' in sys.argv else 2
if '--rows' in sys.argv:
    args.remove(str(rows))
src, out, names = args[0], args[1], args[2:]
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32) / 255
r, g, b = im[..., 0], im[..., 1], im[..., 2]
spill = np.clip(g - np.maximum(r, b), 0, 1)            # 1 on pure green, 0 on grey/orange/brass
alpha = np.clip(1 - (spill - 0.06) / 0.62, 0, 1)
a = np.maximum(alpha, 1e-3)[..., None]
key = np.median(im[:8].reshape(-1, 3), axis=0)
rgb = np.clip((im - (1 - a) * key) / a, 0, 1)
rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]))
alpha = np.where(alpha < 0.04, 0, alpha)
rgba = (np.dstack([rgb, alpha]) * 255 + 0.5).astype(np.uint8)


def save(mask, name):
    ys, xs = np.where(mask)
    y0, y1, x0, x1 = max(0, ys.min() - 4), ys.max() + 5, max(0, xs.min() - 4), xs.max() + 5
    p = rgba[y0:y1, x0:x1].copy()
    p[..., 3] = np.where(mask[y0:y1, x0:x1], p[..., 3], 0)
    s = Image.fromarray(p)
    s = s.resize((s.width * 2, s.height * 2), Image.LANCZOS)   # 2x so close-ups stay smooth
    s.save(f'{out}/{name}.png')
    print(name, s.size)


solid = alpha > 0.04
if one:
    save(solid, names[0])
else:
    lab, n = ndi.label(ndi.binary_dilation(solid, iterations=3))
    objs = [(i + 1, s) for i, s in enumerate(ndi.find_objects(lab)) if (lab[s] == i + 1).sum() > 2500]
    H = im.shape[0]
    objs.sort(key=lambda o: (int((o[1][0].start + o[1][0].stop) / 2 / (H / rows)), o[1][1].start))
    print(len(objs), 'objects')
    for (i, _), name in zip(objs, names):
        save(solid & (lab == i), name)
