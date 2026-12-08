#!/usr/bin/env bash
# Turns the chosen AI pictures (tools/premium-art/ai/out/, not in git) into the Royal Rajasthan layers:
#   img/premium/royal-rajasthan-painted/scene.webp   painted background (palace, lake, terrace), 930 x 1410
#   img/premium/royal-rajasthan-painted/couple.webp  see-through couple, standing on the rug
#   img/premium/royal-rajasthan-painted/thumb.webp + js/motion/heritage-thumbs.js ('royal-rajasthan')  small picture for tiles, share card, print
#   img/premium/royal-rajasthan/og.jpg                WhatsApp / social preview
# Usage: bash tools/premium-art/ai/build-painted.sh <background.png> <couple.png>
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; root="$here/../../.."; out="$root/img/premium/royal-rajasthan-painted"
mkdir -p "$out"
python3 - "$1" "$2" "$out" "$root" <<'PY'
import sys, io, base64
from PIL import Image
bgf, cpf, out, root = sys.argv[1:5]
W, H = 930, 1410   # same box as the vector layers (scene box 310 x 470 at 3x)
bg = Image.open(bgf).convert('RGB').resize((W, H), Image.LANCZOS)
bg.save(f'{out}/scene.webp', 'WEBP', quality=74, method=6)
cp = Image.open(cpf).convert('RGBA')
c = cp.crop(cp.split()[-1].point(lambda a: 255 if a > 8 else 0).getbbox())
h = 860; w = round(c.width * h / c.height)
c = c.resize((w, h), Image.LANCZOS)
layer = Image.new('RGBA', (W, H), (0, 0, 0, 0)); layer.paste(c, ((W - w) // 2, H - h - 28), c)
layer.save(f'{out}/couple.webp', 'WEBP', quality=84, method=6)
comp = bg.convert('RGBA'); comp.alpha_composite(layer)
comp.convert('RGB').save('/tmp/rr-scene-thumb.png')
import subprocess, os
subprocess.check_call(['python3', os.path.join(os.path.dirname(os.path.abspath(out)), '../../tools/premium-art/ai/set-thumb.py'), 'royal-rajasthan', '/tmp/rr-scene-thumb.png', '403', '611'])
buf = io.BytesIO(); comp.convert('RGB').resize((403, 611), Image.LANCZOS).save(buf, 'WEBP', quality=72, method=6)
open(f'{out}/thumb.webp', 'wb').write(buf.getvalue())
PY
node -e '
const { chromium } = require("playwright");
(async () => {
  const root = process.argv[1];
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.goto("file://" + root + "/tools/premium-art/og.html"); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await p.screenshot({ path: root + "/img/premium/royal-rajasthan/og.jpg", type: "jpeg", quality: 84 }); await b.close();
})();' "$(cd "$root" && pwd)"
ls -la "$out" "$root/img/premium/royal-rajasthan/og.jpg"
