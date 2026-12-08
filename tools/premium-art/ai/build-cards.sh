#!/usr/bin/env bash
# Turns the chosen AI card paintings (tools/premium-art/ai/out/, not in git) into the revision 4 cards:
#   img/premium/royal-rajasthan-cards/<card>.webp   930 x 1395, words are laid on top by js/motion/heritage.js
#   js/motion/heritage-thumbs.js 'royal-rajasthan:<card>'   small picture for tiles, share card, print
#   img/premium/royal-rajasthan/og-<card>.jpg        WhatsApp / social preview for invitations using that card
# Usage: bash tools/premium-art/ai/build-cards.sh floral <floral.png> arch <arch.png>
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; root="$(cd "$here/../../.." && pwd)"; out="$root/img/premium/royal-rajasthan-cards"
mkdir -p "$out"
while [ $# -ge 2 ]; do
  card=$1; pic=$2; shift 2
  python3 -c "from PIL import Image; import sys; Image.open(sys.argv[1]).convert('RGB').resize((930,1395), Image.LANCZOS).save(sys.argv[2], 'WEBP', quality=76, method=6)" "$pic" "$out/$card.webp"
  python3 "$here/set-thumb.py" "royal-rajasthan:$card" "$pic" 300 450
  node -e '
  const { chromium } = require("playwright");
  (async () => {
    const [root, card] = process.argv.slice(1);
    const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
    await p.goto("file://" + root + "/tools/premium-art/og.html?card=" + card); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.screenshot({ path: root + "/img/premium/royal-rajasthan/og-" + card + ".jpg", type: "jpeg", quality: 84 }); await b.close();
  })();' "$root" "$card"
done
ls -la "$out" "$root"/img/premium/royal-rajasthan/og-*.jpg
