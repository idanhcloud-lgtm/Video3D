"""Tile the stills written by tools/stills.mjs: python tools/stills_sheet.py <dir> <out.jpg> [cols]"""
import glob, os, sys
from PIL import Image
d, o = sys.argv[1:3]
c = int(sys.argv[3]) if len(sys.argv) > 3 else 7
fs = sorted(glob.glob(os.path.join(d, 't*.png')), key=lambda f: float(os.path.basename(f)[1:-4]))
W = Image.new('RGB', (c * 270, (len(fs) + c - 1) // c * 480))
for i, f in enumerate(fs):
    W.paste(Image.open(f).convert('RGB').resize((270, 480)), (i % c * 270, i // c * 480))
W.save(o, quality=90)
