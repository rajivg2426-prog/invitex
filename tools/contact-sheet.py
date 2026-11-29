"""Contact sheets for the premium design audit: one image per screen width with all 12 designs.
Usage: python3 tools/contact-sheet.py <audit dir> <out dir>"""
import sys, os, glob, re
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
groups = {}
for f in sorted(glob.glob(os.path.join(src, '*.png'))):
    m = re.match(r'(\d+)-(.+)-(\d)-(closed|card(?:-hi|-pa)?)\.png$', os.path.basename(f))
    if m: groups.setdefault((m.group(1), m.group(4)), []).append((m.group(2), f))
for (w, kind), items in groups.items():
    tw = 300 if int(w) < 700 else 420
    tiles = []
    for name, f in items:
        im = Image.open(f).convert('RGB'); im.thumbnail((tw, 10000)); tiles.append((name, im))
    th = max(i.height for _, i in tiles) + 30; cols = 6 if int(w) < 700 else 4
    rows = (len(tiles) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * (tw + 12) + 12, rows * (th + 12) + 12), '#f3efe8'); d = ImageDraw.Draw(sheet)
    for k, (name, im) in enumerate(tiles):
        x, y = 12 + (k % cols) * (tw + 12), 12 + (k // cols) * (th + 12)
        sheet.paste(im, (x, y + 26)); d.text((x + 2, y + 6), name, fill='#2b1022')
    p = os.path.join(out, f'{w}px-{kind}.png'); sheet.save(p, optimize=True); print(p)
