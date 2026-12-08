#!/usr/bin/env bash
# Turns the chosen AI paintings of the Royal collection (tools/premium-art/ai/out/, not in git) into:
#   img/premium/royal-collection/<key>.webp                    the card, 930 x 1395 (words are laid on top by js/motion/heritage.js)
#   img/premium/royal-collection/<key>-gate-{left,right}.webp  the opening doors, split on the centre line
#   js/motion/heritage-thumbs.js '<key>:painted'               small picture for tiles, share card, print
#   img/premium/royal-collection/<key>-og.jpg                  WhatsApp / social preview
# Usage: bash tools/premium-art/ai/build-royal-collection.sh <key> <card.png> <gate.png> [<key> <card.png> <gate.png> ...]
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; root="$(cd "$here/../../.." && pwd)"; out="$root/img/premium/royal-collection"
mkdir -p "$out"
while [ $# -ge 3 ]; do
  key=$1; card=$2; gate=$3; shift 3
  python3 - "$card" "$gate" "$out" "$key" <<'PY'
import sys
from PIL import Image
card, gate, out, key = sys.argv[1:5]
Image.open(card).convert('RGB').resize((930, 1395), Image.LANCZOS).save(f'{out}/{key}.webp', 'WEBP', quality=76, method=6)
im = Image.open(gate).convert('RGB'); w, h = im.size; m = w // 2
S = (448, 1344)
im.crop((0, 0, m, h)).resize(S, Image.LANCZOS).save(f'{out}/{key}-gate-left.webp', 'WEBP', quality=68, method=6)
im.crop((m, 0, w, h)).resize(S, Image.LANCZOS).save(f'{out}/{key}-gate-right.webp', 'WEBP', quality=68, method=6)
PY
  python3 "$here/set-thumb.py" "$key:painted" "$card" 300 450
  node -e '
  const { chromium } = require("playwright");
  (async () => {
    const [root, key, out] = process.argv.slice(1);
    const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
    await p.goto("file://" + root + "/tools/premium-art/og.html?t=" + key); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
    await p.screenshot({ path: out + "/" + key + "-og.jpg", type: "jpeg", quality: 84 }); await b.close();
  })();' "$root" "$key" "$out"
done
ls -la "$out"
