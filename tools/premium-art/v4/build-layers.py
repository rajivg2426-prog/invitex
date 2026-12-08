"""Turns the chosen AI pictures (tools/premium-art/v4/out/, not in git) into InviteX 4.0 layers.

  img/v4/<key>/scene-640.webp   painted background, 640 x 960 (phones)
  img/v4/<key>/scene-1024.webp  painted background, 1024 x 1536 (tablets, computers, retina phones)
  img/v4/<key>/fg.webp          see-through foreground, trimmed to its visible pixels
  img/v4/<key>/thumb.webp       small composed picture for gallery tiles and the share card
  img/v4/manifest.json          sizes and the foreground's box (fractions of the trimmed picture)

Usage: python3 tools/premium-art/v4/build-layers.py   (picks are listed in PICKS below)
"""
import json, os, sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '../../..'))
OUT = os.path.join(HERE, 'out')
PICKS = {
    'ivory-heirloom': ('ivory-scene-medium-0', 'ivory-fg-medium-1'),
    'cc-varmala': ('varmala-scene-medium-0', 'varmala-couple-medium-0'),
    'candy-celebration': ('candy-scene-medium-0', 'candy-fg-medium-1'),
    'executive-reveal': ('exec-scene-medium-0', 'exec-fg-medium-0'),
}
# a final (high quality) picture, when there is one, replaces the draft: tools/premium-art/v4/out/<name>.final.png
def find(prefix):
    fin = [f for f in os.listdir(OUT) if f.startswith(prefix.replace('-medium-0', '').replace('-medium-1', '') + '-high')]
    if os.environ.get('USE_FINAL') and fin: return os.path.join(OUT, sorted(fin)[-1])
    m = [f for f in os.listdir(OUT) if f.startswith(prefix + '-')]
    if not m: sys.exit('missing ' + prefix)
    return os.path.join(OUT, sorted(m)[0])

manifest = {}
for key, (scene, fg) in PICKS.items():
    d = os.path.join(ROOT, 'img/v4', key); os.makedirs(d, exist_ok=True)
    s = Image.open(find(scene)).convert('RGB')
    s.resize((1024, 1536), Image.LANCZOS).save(f'{d}/scene-1024.webp', 'WEBP', quality=74, method=6)
    s.resize((640, 960), Image.LANCZOS).save(f'{d}/scene-640.webp', 'WEBP', quality=72, method=6)
    f = Image.open(find(fg)).convert('RGBA')
    a = f.split()[-1].point(lambda v: 255 if v > 10 else 0)
    box = a.getbbox(); c = f.crop(box)
    sc = min(1, 720 / max(c.size)); c = c.resize((round(c.width * sc), round(c.height * sc)), Image.LANCZOS)
    c.save(f'{d}/fg.webp', 'WEBP', quality=76, method=6)
    t = s.resize((400, 600), Image.LANCZOS).convert('RGBA')
    t.save(f'{d}/thumb.webp', 'WEBP', quality=70, method=6)
    manifest[key] = {'scene': [1024, 1536], 'fg': [c.width, c.height], 'fgAspect': round(c.width / c.height, 4),
                     'bytes': {n: os.path.getsize(f'{d}/{n}') for n in ['scene-640.webp', 'scene-1024.webp', 'fg.webp', 'thumb.webp']}}
    print(key, manifest[key])
json.dump(manifest, open(os.path.join(ROOT, 'img/v4/manifest.json'), 'w'), indent=1)
