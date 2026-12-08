#!/usr/bin/env bash
# Splits the AI-painted palace gate (closed double doors, seam on the centre line) into the two
# opening doors: img/premium/royal-rajasthan-gate/{left,right}.webp
# Usage: bash tools/premium-art/ai/build-gate.sh <gate.png>
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; out="$here/../../../img/premium/royal-rajasthan-gate"; mkdir -p "$out"
python3 - "$1" "$out" <<'PY'
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB'); w, h = im.size; m = w // 2
S = (448, 1344)  # about 2x a phone's door; keeps the first screen light
im.crop((0, 0, m, h)).resize(S, Image.LANCZOS).save(f'{sys.argv[2]}/left.webp', 'WEBP', quality=68, method=6)
im.crop((m, 0, w, h)).resize(S, Image.LANCZOS).save(f'{sys.argv[2]}/right.webp', 'WEBP', quality=68, method=6)
PY
ls -la "$out"
