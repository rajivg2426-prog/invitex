/* Royal Rajasthan Heritage, revision 2: Rajput miniature-style artwork drawn in code.
   Original InviteX vector artwork. No AI, no stock art, no traced paintings.
   Rendered to WebP layers by build.sh (sky, palace, terrace, couple, thumb).

   Style notes (what makes it read as a Rajasthani miniature):
   - flat lapis-to-saffron evening sky with curled "Persian" cloud bands and a crescent moon,
   - an ivory-and-sandstone lake palace with rows of jharokhas, bangaldar roofs, chhatris and gold finials,
   - figures in strict profile with almond eyes, Rajput moustache, safa with sarpech and kalgi,
   - patterned textiles (leheriya, butti, gota borders), pearl strings, gold leaf highlights,
   - warm rim light from the sunset between the couple and a fine paper grain over everything. */
(function (g) {
  'use strict';
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const reseed = (s) => { seed = s; };
  const f = (n) => Math.round(n * 100) / 100;
  const lin = (id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1, extra = '') => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${extra}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`;
  const rad = (id, stops, cx = 0.5, cy = 0.5, r = 0.5, extra = '') => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}" ${extra}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</radialGradient>`;

  const GOLD = '#e2b84f', GOLD_D = '#9c6b1c', GOLD_L = '#fbe6a2';

  /* ------------------------------------------------------------------ defs */
  function defs() {
    return `<defs>
    ${lin('mGold', [[0, GOLD_L], [0.45, GOLD], [1, GOLD_D]])}
    ${lin('mGoldH', [[0, GOLD_D], [0.5, GOLD_L], [1, GOLD_D]], 0, 0, 1, 0)}
    ${lin('mSky', [[0, '#14173f'], [0.3, '#2b2a64'], [0.55, '#6d3b73'], [0.75, '#c8656a'], [0.9, '#f0a463'], [1, '#f8cf86']])}
    ${rad('mSun', [[0, '#fff6d6'], [0.25, '#ffe1a0', 0.95], [0.6, '#ffb36b', 0.45], [1, '#ff8a5a', 0]])}
    ${rad('mHaze', [[0, '#ffd9a0', 0.55], [1, '#ffd9a0', 0]])}
    ${lin('mLake', [[0, '#f2b77d'], [0.25, '#b9707a'], [0.7, '#4b3567'], [1, '#2a2149']])}
    ${lin('mHill', [[0, '#8a5a86'], [1, '#5a3b66']])}
    ${lin('mHill2', [[0, '#6e4775'], [1, '#432c55']])}
    ${lin('mWall', [[0, '#fde6cc'], [0.5, '#f1c39e'], [1, '#d3937a']])}
    ${lin('mDome', [[0, '#fff1dc'], [0.5, '#f4cfa8'], [1, '#c98f74']], 0, 0, 1, 0)}
    ${lin('mSide', [[0, '#ffd9a0', 0.22], [0.45, '#ffd9a0', 0], [0.7, '#4a1c35', 0.05], [1, '#4a1c35', 0.32]], 0, 0, 1, 0)}
    ${lin('mWallShade', [[0, '#e9b994'], [1, '#b47a62']])}
    ${lin('mSand', [[0, '#f0b98a'], [1, '#c98a62']])}
    ${lin('mMarble', [[0, '#f7ecd8'], [1, '#dcc6a0']])}
    ${lin('mFloor', [[0, '#efe0c4'], [1, '#c7aa80']])}
    ${lin('mRim', [[0, '#000', 0.28], [0.55, '#000', 0.05], [0.86, '#ffd08a', 0], [1, '#ffd08a', 0.38]], 0, 0, 1, 0)}
    ${lin('mDown', [[0, '#000', 0], [0.7, '#000', 0.08], [1, '#000', 0.3]])}
    ${lin('mJama', [[0, '#fffaf0'], [0.6, '#f6ead2'], [1, '#e9d6b1']])}
    ${lin('mSheer', [[0, '#fffaf0', 0.95], [0.82, '#fff6e6', 0.8], [1, '#fff6e6', 0.45]])}
    ${lin('mLehenga', [[0, '#b0183a'], [0.6, '#8d0f2c'], [1, '#5c0a1f']])}
    ${lin('mOdhni', [[0, '#e0344f', 0.78], [1, '#b3173a', 0.7]])}
    ${lin('mSafa', [[0, '#f7b733'], [1, '#e0731f']])}
    ${lin('mChuri', [[0, '#a8173a'], [1, '#6e0c24']])}
    ${rad('mLamp', [[0, '#fff1c0', 0.95], [0.3, '#ffcf6e', 0.55], [1, '#ff9b3a', 0]])}
    <filter id="mGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="4"/><feColorMatrix type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.25  0 0 0 0 0.12  0 0 0 0.55 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
    <filter id="mSoft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.4"/></filter>
    <filter id="mBlur6" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="6"/></filter>
    <filter id="mBlur1" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="0.7"/></filter>
    <pattern id="pLeh" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width="5" height="2.2" fill="#c0392b" opacity="0.55"/><rect y="3.2" width="5" height="0.7" fill="#fff4c9" opacity="0.7"/></pattern>
    <pattern id="pButti" width="9" height="10" patternUnits="userSpaceOnUse"><g fill="${GOLD_L}" opacity="0.9"><circle cx="4.5" cy="4" r="0.9"/><path d="M4.5 1.6 L5.1 3.4 L4.5 4 L3.9 3.4Z"/><path d="M4.5 6.4 L5.1 4.6 L4.5 4 L3.9 4.6Z"/><path d="M2.1 4 L3.9 3.4 L4.5 4 L3.9 4.6Z"/><path d="M6.9 4 L5.1 3.4 L4.5 4 L5.1 4.6Z"/></g><circle cx="0" cy="9" r="0.55" fill="${GOLD_L}" opacity="0.7"/><circle cx="9" cy="9" r="0.55" fill="${GOLD_L}" opacity="0.7"/></pattern>
    <pattern id="pButtiS" width="6" height="7" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="0.7" fill="${GOLD_L}" opacity="0.85"/><circle cx="0" cy="6.5" r="0.4" fill="${GOLD_L}" opacity="0.6"/></pattern>
    <pattern id="pGota" width="8" height="6" patternUnits="userSpaceOnUse"><rect width="8" height="6" fill="${GOLD}"/><path d="M0 3 Q2 0 4 3 T8 3" stroke="${GOLD_D}" stroke-width="0.7" fill="none"/><circle cx="4" cy="4.8" r="0.6" fill="#fff6d2"/><circle cx="0" cy="1.2" r="0.5" fill="#fff6d2"/><circle cx="8" cy="1.2" r="0.5" fill="#fff6d2"/></pattern>
    <pattern id="pZari" width="7" height="5" patternUnits="userSpaceOnUse"><path d="M0 2.5 Q1.75 0 3.5 2.5 T7 2.5" stroke="${GOLD_L}" stroke-width="0.6" fill="none"/><circle cx="3.5" cy="4.2" r="0.5" fill="${GOLD_L}"/></pattern>
    <pattern id="pJaali" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#d8b98c"/><path d="M3 0.4 L5.6 3 L3 5.6 L0.4 3Z" fill="#6b4a33" opacity="0.75"/><circle cx="3" cy="3" r="0.8" fill="#f3dfbd"/></pattern>
    <pattern id="pInlay" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="#f3e6cc"/><path d="M11 1.5 L20.5 11 L11 20.5 L1.5 11Z" fill="none" stroke="#c9a46a" stroke-width="0.6"/><g transform="translate(11 11)"><path d="M0 -6 C2 -3 2 -1 0 0 C-2 -1 -2 -3 0 -6Z M0 6 C2 3 2 1 0 0 C-2 1 -2 3 0 6Z M-6 0 C-3 2 -1 2 0 0 C-1 -2 -3 -2 -6 0Z M6 0 C3 2 1 2 0 0 C1 -2 3 -2 6 0Z" fill="#a8323a" opacity="0.8"/><circle r="1.3" fill="#2f6b55"/></g><circle cx="0" cy="0" r="1.5" fill="#2f6b55" opacity="0.8"/><circle cx="22" cy="0" r="1.5" fill="#2f6b55" opacity="0.8"/><circle cx="0" cy="22" r="1.5" fill="#2f6b55" opacity="0.8"/><circle cx="22" cy="22" r="1.5" fill="#2f6b55" opacity="0.8"/></pattern>
    <pattern id="pRug" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#7a1426"/><path d="M5 1 L9 5 L5 9 L1 5Z" fill="#a8273a"/><circle cx="5" cy="5" r="1.2" fill="${GOLD}"/></pattern>
    </defs>`;
  }

  /* ------------------------------------------------------------- ornaments */
  // a marigold-and-rose garland hanging from (x0,y0) to (x1,y1) with sag d
  function garland(x0, y0, x1, y1, d, n, r = 2.4) {
    let s = '';
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + d * 4 * t * (1 - t);
      const kind = i % 4;
      const c1 = kind === 3 ? '#c8173a' : kind === 1 ? '#ffd23c' : '#f5961b', c2 = kind === 3 ? '#8e0f28' : kind === 1 ? '#e49a12' : '#d06a0c';
      s += `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${c2}"/><circle cx="${f(x - r * 0.25)}" cy="${f(y - r * 0.25)}" r="${f(r * 0.7)}" fill="${c1}"/><circle cx="${f(x - r * 0.4)}" cy="${f(y - r * 0.45)}" r="${f(r * 0.25)}" fill="#fff3c0" opacity="0.6"/>`;
      if (i % 6 === 0 && i) s += `<path d="M${f(x)} ${f(y + r)} c-1.5 4 1.5 6 0 9" stroke="#3f6b2c" stroke-width="1.2" fill="none"/>`;
    }
    return s;
  }
  // a garland hanging in a U from a hand: half an ellipse of flowers
  function garlandLoop(cx, y, w, h, n, r = 2.4) {
    let s = '';
    for (let i = 0; i <= n; i++) {
      const a = Math.PI * (i / n), x = cx - Math.cos(a) * w / 2, yy = y + Math.sin(a) * h;
      const kind = i % 4;
      const c1 = kind === 3 ? '#c8173a' : kind === 1 ? '#ffd23c' : '#f5961b', c2 = kind === 3 ? '#8e0f28' : kind === 1 ? '#e49a12' : '#d06a0c';
      s += `<circle cx="${f(x)}" cy="${f(yy)}" r="${r}" fill="${c2}"/><circle cx="${f(x - r * 0.25)}" cy="${f(yy - r * 0.25)}" r="${f(r * 0.7)}" fill="${c1}"/><circle cx="${f(x - r * 0.4)}" cy="${f(yy - r * 0.45)}" r="${f(r * 0.25)}" fill="#fff3c0" opacity="0.6"/>`;
    }
    const bx = cx, by = y + h + r;
    return s + `<path d="M${f(bx)} ${f(by)} c-2 5 2 8 0 12" stroke="#3f6b2c" stroke-width="1.2" fill="none"/><circle cx="${f(bx)}" cy="${f(by + 13)}" r="2" fill="${GOLD}"/>`;
  }
  function pearls(x0, y0, x1, y1, d, n, r = 0.9, col = '#fff7e4') {
    let s = '';
    for (let i = 0; i <= n; i++) { const t = i / n; s += `<circle cx="${f(x0 + (x1 - x0) * t)}" cy="${f(y0 + (y1 - y0) * t + d * 4 * t * (1 - t))}" r="${r}" fill="${col}"/>`; }
    return s;
  }

  /* ------------------------------------------------------------------ sky */
  function cloud(x, y, w, col, edge) {
    // a curled miniature-painting cloud band: lobes along the top, flat underside, gold edge
    const lobes = Math.max(3, Math.round(w / 14)); let d = `M${x} ${y}`;
    for (let i = 0; i < lobes; i++) { const x0 = x + (w / lobes) * i, x1 = x0 + w / lobes, h = 6 + (i % 2) * 3 + (i === Math.floor(lobes / 2) ? 3 : 0); d += ` C${f(x0)} ${f(y - h)} ${f(x1)} ${f(y - h)} ${f(x1)} ${y}`; }
    d += ` C${f(x + w * 0.7)} ${y + 4} ${f(x + w * 0.3)} ${y + 4} ${x} ${y}Z`;
    let curls = '';
    for (let i = 1; i < lobes; i += 2) { const cx = x + (w / lobes) * i; curls += `<path d="M${f(cx - 3)} ${y - 1} q3 -5 6 -1 q-2 2 -3.4 0.4" stroke="${edge}" stroke-width="0.7" fill="none" opacity="0.8"/>`; }
    return `<path d="${d}" fill="${col}"/><path d="${d}" fill="none" stroke="${edge}" stroke-width="0.8" opacity="0.85"/>${curls}`;
  }
  function sky() {
    reseed(5);
    let stars = '';
    for (let i = 0; i < 46; i++) { const x = 44 + rnd() * 300, y = 66 + rnd() * 120 * (0.4 + rnd() * 0.6); const r = 0.35 + rnd() * 0.8; stars += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#fff8dc" opacity="${f(0.35 + rnd() * 0.6)}"/>`; }
    // gold-leaf stars (small four-point sparkles), as in court paintings
    for (let i = 0; i < 7; i++) { const x = 60 + rnd() * 270, y = 74 + rnd() * 80; stars += `<path transform="translate(${f(x)} ${f(y)})" d="M0 -2.6 L0.6 -0.6 L2.6 0 L0.6 0.6 L0 2.6 L-0.6 0.6 L-2.6 0 L-0.6 -0.6Z" fill="${GOLD_L}" opacity="0.9"/>`; }
    return `<rect x="30" y="50" width="330" height="300" fill="url(#mSky)"/>
      <rect x="30" y="50" width="330" height="300" fill="url(#mSky)" filter="url(#mGrain)" opacity="0.55"/>
      ${stars}
      <g transform="translate(248 116)"><circle r="9" fill="#fff3cf"/><circle cx="4" cy="-2.5" r="8.4" fill="#24255a"/><circle r="15" fill="#fff3cf" opacity="0.08"/></g>
      <circle cx="195" cy="318" r="120" fill="url(#mHaze)"/>
      <circle cx="195" cy="316" r="46" fill="url(#mSun)"/>
      <g opacity="0.95">${cloud(52, 178, 96, '#d88a8a', '#ffd9a8')}${cloud(250, 168, 92, '#c97a8c', '#ffd2a0')}${cloud(150, 216, 66, '#eaa37f', '#ffe2b0')}${cloud(272, 236, 62, '#e9a07a', '#ffe0ae')}${cloud(64, 250, 54, '#eba67b', '#ffe4b4')}</g>`;
  }

  /* --------------------------------------------------------------- palace */
  // bangaldar (curved Bengali) roof pavilion
  function bangla(x, y, w, h, wall, roof) {
    const r = w / 2;
    return `<g><rect x="${f(x - r)}" y="${f(y - h)}" width="${f(w)}" height="${f(h)}" fill="${wall}"/>
      <path d="M${f(x - r * 1.15)} ${f(y - h)} Q${f(x)} ${f(y - h - r * 0.7)} ${f(x + r * 1.15)} ${f(y - h)} L${f(x + r * 1.05)} ${f(y - h + 2)} Q${f(x)} ${f(y - h - r * 0.45)} ${f(x - r * 1.05)} ${f(y - h + 2)}Z" fill="${roof}"/>
      <path d="M${f(x - r * 0.55)} ${f(y)} V${f(y - h * 0.55)} Q${f(x)} ${f(y - h * 0.95)} ${f(x + r * 0.55)} ${f(y - h * 0.55)} V${f(y)}Z" fill="#5a2f2a" opacity="0.65"/>
      <circle cx="${f(x)}" cy="${f(y - h - r * 0.52)}" r="${f(Math.max(0.8, w * 0.05))}" fill="${GOLD}"/></g>`;
  }
  function chhatri(x, y, w, wall, dome, lit) {
    const h = w * 0.7;
    return `<g><path d="M${f(x - w * 0.62)} ${f(y - h)} H${f(x + w * 0.62)} L${f(x + w * 0.5)} ${f(y - h - w * 0.12)} H${f(x - w * 0.5)}Z" fill="${wall}"/>
      ${[-0.42, -0.14, 0.14, 0.42].map((k) => `<rect x="${f(x + k * w - w * 0.045)}" y="${f(y - h)}" width="${f(w * 0.09)}" height="${f(h)}" fill="${wall}"/>`).join('')}
      <rect x="${f(x - w * 0.5)}" y="${f(y - h)}" width="${f(w)}" height="${f(h)}" fill="${lit ? '#ffcf7a' : '#6e3d3a'}" opacity="${lit ? 0.55 : 0.35}"/>
      <rect x="${f(x - w * 0.6)}" y="${f(y - w * 0.1)}" width="${f(w * 1.2)}" height="${f(w * 0.1)}" fill="${wall}"/>
      <path d="M${f(x - w * 0.46)} ${f(y - h - w * 0.12)} C${f(x - w * 0.5)} ${f(y - h - w * 0.75)} ${f(x + w * 0.5)} ${f(y - h - w * 0.75)} ${f(x + w * 0.46)} ${f(y - h - w * 0.12)}Z" fill="${dome}"/>
      <path d="M${f(x)} ${f(y - h - w * 0.6)} v${f(-w * 0.32)}" stroke="${GOLD}" stroke-width="${f(Math.max(0.6, w * 0.06))}"/><circle cx="${f(x)}" cy="${f(y - h - w * 0.95)}" r="${f(Math.max(0.6, w * 0.07))}" fill="${GOLD}"/></g>`;
  }
  // a row of jharokha windows: pointed arches, lit warmly from inside, small canopies
  function jharokhas(x0, x1, y, w, h, lit, canopy, wall) {
    let s = ''; const n = Math.floor((x1 - x0) / (w * 1.9));
    const step = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const cx = x0 + step * (i + 0.5), on = lit && rnd() > 0.22;
      s += `<path d="M${f(cx - w / 2)} ${f(y)} V${f(y - h * 0.6)} Q${f(cx - w / 2)} ${f(y - h)} ${f(cx)} ${f(y - h * 1.08)} Q${f(cx + w / 2)} ${f(y - h)} ${f(cx + w / 2)} ${f(y - h * 0.6)} V${f(y)}Z" fill="${on ? '#ffc964' : '#5b3530'}" opacity="${on ? 0.95 : 0.7}"/>`;
      if (on) s += `<path d="M${f(cx - w / 2)} ${f(y)} V${f(y - h * 0.6)} Q${f(cx - w / 2)} ${f(y - h)} ${f(cx)} ${f(y - h * 1.08)} Q${f(cx + w / 2)} ${f(y - h)} ${f(cx + w / 2)} ${f(y - h * 0.6)} V${f(y)}Z" fill="#ffe7a8" opacity="0.5" filter="url(#mBlur1)"/>`;
      if (canopy) s += `<path d="M${f(cx - w * 0.85)} ${f(y - h * 1.12)} Q${f(cx)} ${f(y - h * 1.6)} ${f(cx + w * 0.85)} ${f(y - h * 1.12)}Z" fill="${wall}"/><rect x="${f(cx - w * 0.8)}" y="${f(y)}" width="${f(w * 1.6)}" height="${f(Math.max(0.8, h * 0.14))}" fill="${wall}"/>`;
    }
    return s;
  }
  function kanguras(x0, x1, y, s, col) {
    let o = ''; for (let x = x0; x < x1 - 0.1; x += s) o += `<path d="M${f(x)} ${f(y)} V${f(y - s * 0.6)} Q${f(x + s / 2)} ${f(y - s * 1.1)} ${f(x + s)} ${f(y - s * 0.6)} V${f(y)}Z" fill="${col}"/>`;
    return o;
  }
  function palaceBody(lit) {
    reseed(9);
    const OL = 'stroke="#8f5b44" stroke-width="0.4"';
    const W = 'url(#mWall)', Ws = 'url(#mWallShade)', dome = '#f3dcb6', roof = '#e8c79a';
    let s = '';
    // central block: three storeys, wide, with central domed hall
    const blocks = [
      // x0, x1, top, base
      [96, 294, 268, 330],
      [120, 270, 238, 268],
      [150, 240, 210, 238],
    ];
    s += `<rect x="70" y="292" width="250" height="38" fill="${Ws}" ${OL}/><rect x="70" y="292" width="250" height="38" fill="url(#mSide)"/>`;
    s += kanguras(70, 320, 292, 5, '#d9b58b');
    s += jharokhas(74, 316, 326, 4.2, 9, lit, false, roof);
    blocks.forEach(([x0, x1, top, base], k) => {
      s += `<rect x="${x0}" y="${top}" width="${x1 - x0}" height="${base - top}" fill="${W}" ${OL}/><rect x="${x0}" y="${top}" width="${x1 - x0}" height="${base - top}" fill="url(#mSide)"/>`;
      s += `<rect x="${x0}" y="${top}" width="${x1 - x0}" height="2.2" fill="#e7c695"/>`;
      s += kanguras(x0, x1, top, 4.6, '#f6e3c2');
      s += jharokhas(x0 + 3, x1 - 3, base - 4, 5.4 - k * 0.5, 12 - k, lit, true, '#fbecd2');
      s += `<rect x="${x0}" y="${base - 1.6}" width="${x1 - x0}" height="1.6" fill="${GOLD}" opacity="0.55"/>`;
    });
    // corner towers with chhatris
    [[84, 292, 16], [306, 292, 16], [112, 268, 13], [278, 268, 13]].forEach(([x, y, w]) => {
      s += `<rect x="${x - w / 2}" y="${y - 40}" width="${w}" height="${40}" fill="${W}" ${OL}/><rect x="${x - w / 2}" y="${y - 40}" width="${w}" height="${40}" fill="url(#mSide)"/>`;
      s += jharokhas(x - w / 2 + 1, x + w / 2 - 1, y - 6, 3.4, 8, lit, true, '#fbecd2');
      s += jharokhas(x - w / 2 + 1, x + w / 2 - 1, y - 22, 3.4, 8, lit, true, '#fbecd2');
      s += chhatri(x, y - 40, w * 0.9, '#f7e6c8', dome, lit);
    });
    // bangla pavilions on the roof line
    s += bangla(136, 238, 16, 8, '#f8ead0', roof) + bangla(254, 238, 16, 8, '#f8ead0', roof);
    s += bangla(166, 210, 12, 7, '#f8ead0', roof) + bangla(224, 210, 12, 7, '#f8ead0', roof);
    // central dome over the darbar hall
    s += `<rect x="178" y="194" width="34" height="16" fill="${W}"/>${jharokhas(180, 210, 208, 3.6, 9, lit, false, roof)}
      <path d="M174 195 C172 168 218 168 216 195Z" fill="url(#mDome)" stroke="#8f5b44" stroke-width="0.4"/><path d="M180 192 C180 178 188 172 194 171" stroke="#fff6e4" stroke-width="1.4" fill="none" opacity="0.7"/>
      <path d="M195 170 v-14" stroke="${GOLD}" stroke-width="1"/><path d="M191.6 170 Q195 165 198.4 170Z" fill="${GOLD}"/><circle cx="195" cy="164" r="2" fill="${GOLD}"/><circle cx="195" cy="160" r="1.4" fill="${GOLD}"/><circle cx="195" cy="157" r="1" fill="${GOLD}"/>`;
    s += chhatri(158, 210, 10, '#f7e6c8', dome, lit) + chhatri(232, 210, 10, '#f7e6c8', dome, lit);
    // warm sunset light on the left faces, shade on the right
    // ghats: steps down to the water
    s += `<path d="M90 330 H300 L306 334 H84Z" fill="#e6c9a0"/><path d="M84 334 H306 L312 338 H78Z" fill="#d6b48a"/>`;
    return s;
  }
  function hills() {
    return `<path d="M30 300 C60 270 86 262 120 276 C150 288 160 262 196 258 C232 254 250 282 282 272 C312 262 334 268 360 284 V330 H30Z" fill="url(#mHill)" opacity="0.9"/>
      <path d="M40 286 l6 -6 h6 l6 6 h10 l6 -8 h6 l6 8" stroke="#9c6f90" stroke-width="1" fill="none" opacity="0.7"/>
      <path d="M262 274 l6 -6 h6 l6 6 h8 l5 -6 h5 l5 6" stroke="#9c6f90" stroke-width="1" fill="none" opacity="0.7"/>
      <path d="M30 312 C70 296 110 300 150 310 C190 318 230 300 270 304 C310 308 340 300 360 306 V330 H30Z" fill="url(#mHill2)"/>`;
  }
  function tree(x, y, h, dark, light) {
    // stylised miniature tree: dark mass with light leaf clusters, as in Mewar paintings
    let s = `<path d="M${x} ${y} V${y - h * 0.35}" stroke="#4a2f22" stroke-width="${f(h * 0.05)}"/>`;
    s += `<path d="M${x} ${y - h} C${x + h * 0.32} ${y - h * 0.85} ${x + h * 0.34} ${y - h * 0.42} ${x + h * 0.12} ${y - h * 0.28} H${x - h * 0.12} C${x - h * 0.34} ${y - h * 0.42} ${x - h * 0.32} ${y - h * 0.85} ${x} ${y - h}Z" fill="${dark}"/>`;
    reseed(Math.round(x * 7 + y));
    for (let i = 0; i < 16; i++) { const a = rnd() * Math.PI * 2, r = rnd() * h * 0.22; s += `<circle cx="${f(x + Math.cos(a) * r)}" cy="${f(y - h * 0.62 + Math.sin(a) * r * 1.4)}" r="${f(h * 0.035)}" fill="${light}" opacity="0.75"/>`; }
    return s;
  }
  function palace() {
    const p = palaceBody(true);
    return `${hills()}
      <rect x="30" y="328" width="330" height="80" fill="url(#mLake)"/>
      <g opacity="0.32" transform="translate(0 668) scale(1 -1)">${palaceBody(false)}</g>
      <rect x="30" y="338" width="330" height="70" fill="url(#mLake)" opacity="0.45"/>
      ${[350, 356, 363, 371, 380].map((y, i) => `<path d="M${120 + i * 6} ${y} H${270 - i * 9}" stroke="#ffdca0" stroke-width="${0.9 - i * 0.12}" opacity="${0.7 - i * 0.1}"/>`).join('')}
      ${p}
      ${[[62, 360], [92, 372], [300, 366], [326, 356]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="1.8" fill="#3f6b4a"/><path d="M${x - 1} ${y - 1} c-1 -4 2 -6 3 -3" fill="#f2a6b8"/>`).join('')}
      ${tree(54, 336, 70, '#1d3a2b', '#3f6b48')}${tree(76, 334, 50, '#244633', '#4b7a52')}${tree(338, 336, 72, '#1d3a2b', '#3f6b48')}${tree(316, 334, 48, '#244633', '#4b7a52')}`;
  }

  /* -------------------------------------------------------------- terrace */
  function terrace() {
    // carved marble balustrade with jaali panels, inlaid floor, a dhurrie, brass diyas and urns of flowers
    let rail = '';
    for (let x = 40; x < 350; x += 28) {
      rail += `<rect x="${x}" y="372" width="24" height="18" fill="url(#pJaali)"/><rect x="${x}" y="372" width="24" height="18" fill="none" stroke="#c9a46a" stroke-width="0.8"/>`;
      rail += `<rect x="${x + 24}" y="368" width="4" height="24" fill="url(#mMarble)"/><circle cx="${x + 26}" cy="366.5" r="2.6" fill="#f6ead4"/><circle cx="${x + 26}" cy="364" r="1" fill="${GOLD}"/>`;
    }
    const diya = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="10" fill="url(#mLamp)"/><path d="M${x - 5} ${y + 3} Q${x} ${y + 7} ${x + 5} ${y + 3}Z" fill="${GOLD_D}"/><path d="M${x} ${y + 2} c-2 -3 -1 -6 0 -8 c1 2 2 5 0 8Z" fill="#ffd36b"/>`;
    const urn = (x, y) => `<path d="M${x - 7} ${y} C${x - 9} ${y - 10} ${x - 5} ${y - 16} ${x - 4} ${y - 18} H${x + 4} C${x + 5} ${y - 16} ${x + 9} ${y - 10} ${x + 7} ${y}Z" fill="url(#mGold)"/><path d="M${x - 6} ${y - 8} H${x + 6}" stroke="${GOLD_D}" stroke-width="0.8"/>
      ${[[-6, -22], [0, -26], [6, -22], [-3, -20], [3, -20]].map(([dx, dy], i) => `<circle cx="${x + dx}" cy="${y + dy}" r="${3}" fill="${i % 2 ? '#ffcc33' : '#f28a1a'}"/>`).join('')}
      <path d="M${x - 9} ${y - 18} q-4 -4 -2 -8 M${x + 9} ${y - 18} q4 -4 2 -8" stroke="#3f6b2c" stroke-width="1.4" fill="none"/>`;
    return `<rect x="30" y="364" width="330" height="8" fill="url(#mMarble)"/><rect x="30" y="362" width="330" height="2.4" fill="${GOLD}" opacity="0.7"/>
      ${rail}
      <rect x="30" y="390" width="330" height="6" fill="#e6d2ae"/><rect x="30" y="395.4" width="330" height="1.2" fill="${GOLD}" opacity="0.7"/>
      <path d="M30 396 H360 V540 H30Z" fill="url(#pInlay)"/>
      <path d="M30 396 H360 V540 H30Z" fill="url(#mDown)"/>
      <path d="M60 470 L330 470 L352 540 L38 540Z" fill="url(#pRug)" opacity="0.95"/>
      <path d="M60 470 L330 470 L352 540 L38 540Z" fill="none" stroke="${GOLD}" stroke-width="2.2"/>
      <path d="M66 474 L324 474 L344 540 L46 540" fill="none" stroke="#f6d985" stroke-width="0.7" stroke-dasharray="2 2"/>
      ${urn(58, 420)}${urn(332, 420)}
      ${diya(92, 452)}${diya(298, 452)}
      <path d="M30 396 H360 V540 H30Z" fill="url(#mSky)" opacity="0.08"/>`;
  }

  /* -------------------------------------------------------------- figures */
  // Face in profile, facing right; head centre at 0,0; about 44 units from chin to crown.
  const FACE_G = 'M-15 -19 C-7 -26 5 -26 9.4 -21.5 C11.2 -18 11.2 -13 11.6 -9.4 C13.4 -5.4 17.6 -1.4 19.8 2.4 C18.8 4 16.4 4.6 14.6 5 C15.4 6 15.7 6.9 15.1 7.6 C15.9 8.4 15.7 9.6 14.9 10.2 C15.1 11 14.7 12 13.5 12.6 C13.9 15 12.7 18 10.5 19.6 C8.2 21 5.4 21.2 4.2 22.4 L5.4 40 L-11.5 40 L-10.5 18.5 C-15.5 12.5 -17.5 2 -16.6 -8Z';
  const FACE_B = 'M-14 -18 C-6 -25 4.6 -25 8.8 -20.8 C10.6 -17 10.6 -12.6 11 -9.2 C12.6 -5.6 16 -1.8 17.8 1.8 C16.8 3.4 15 4 13.6 4.4 C14.3 5.4 14.6 6.2 14.1 6.9 C14.8 7.7 14.6 8.8 13.9 9.4 C14 10.2 13.6 11.2 12.6 11.7 C12.9 14 11.9 16.8 9.9 18.3 C7.8 19.6 5.2 19.9 4.2 21 L5 38 L-10.5 38 L-9.6 17.5 C-14.4 11.5 -16.2 1.6 -15.4 -7.8Z';
  function eye(x, y, lowered) {
    return lowered
      ? `<path d="M${x - 4.6} ${y} Q${x} ${y - 2.6} ${x + 4.8} ${y - 0.6} Q${x + 0.4} ${y + 1.5} ${x - 4.6} ${y}Z" fill="#fbf4ea"/><path d="M${x - 4.6} ${y} Q${x} ${y - 2.6} ${x + 4.8} ${y - 0.6}" stroke="#1a0d08" stroke-width="1.1" fill="none"/><path d="M${x + 4.8} ${y - 0.6} l2.6 -0.9" stroke="#1a0d08" stroke-width="0.8"/><path d="M${x - 1} ${y - 1.2} q1.6 1.6 3.4 0.2" stroke="#2a160d" stroke-width="1.4" fill="none"/>`
      : `<path d="M${x - 4.6} ${y} Q${x} ${y - 4.2} ${x + 4.8} ${y - 0.8} Q${x + 0.4} ${y + 2.2} ${x - 4.6} ${y}Z" fill="#fbf4ea"/><circle cx="${x + 1.4}" cy="${y - 0.6}" r="1.75" fill="#1e120b"/><circle cx="${x + 1.9}" cy="${y - 1.2}" r="0.45" fill="#fff"/><path d="M${x - 4.6} ${y} Q${x} ${y - 4.2} ${x + 4.8} ${y - 0.8}" stroke="#1a0d08" stroke-width="1.1" fill="none"/><path d="M${x + 4.8} ${y - 0.8} l2.8 -1" stroke="#1a0d08" stroke-width="0.8"/>`;
  }
  function groom() {
    const skin = '#c88a62', skinS = '#a46a46', hair = '#140b07';
    // sword (talwar) behind, hanging from the left hip
    let s = `<g><path d="M-20 122 C-34 160 -50 196 -64 226" stroke="#2b1d16" stroke-width="5.4" stroke-linecap="round" fill="none"/><path d="M-20 122 C-34 160 -50 196 -64 226" stroke="${GOLD}" stroke-width="1" stroke-dasharray="1 9" fill="none"/>
      <path d="M-66 222 l-3 8 l5 -2Z" fill="${GOLD}"/><path d="M-24 112 l8 10 M-27 116 l9 3" stroke="url(#mGold)" stroke-width="2.6" stroke-linecap="round"/><circle cx="-14" cy="110" r="2.2" fill="${GOLD}"/></g>`;
    // churidar legs and mojari shoes
    s += `<path d="M-14 246 C-13 270 -12 286 -11 298 L-2 298 C-2 284 -3 266 -3 246Z" fill="url(#mChuri)"/><path d="M4 246 C6 268 9 284 11 298 L20 297 C17 282 14 264 13 246Z" fill="url(#mChuri)"/>
      ${[256, 264, 272, 280, 288].map((y) => `<path d="M-13 ${y} q4.5 1.6 9 0 M5.5 ${y} q4.5 1.6 9 -0.4" stroke="#5a0a1e" stroke-width="0.8" fill="none" opacity="0.7"/>`).join('')}
      <path d="M-13 296 C-6 293 3 295 8 293 C12 292 14 288 17 289 C15 294 12 299 6 300 L-13 301Z" fill="#7a1430"/><path d="M-12 297 C-4 295 4 296 9 294" stroke="${GOLD}" stroke-width="0.9" fill="none"/>
      <path d="M9 296 C16 293 24 295 29 292 C33 291 35 287 38 288 C36 293 33 298 27 299 L9 300Z" fill="#7a1430"/><path d="M10 297 C17 295 25 296 30 293" stroke="${GOLD}" stroke-width="0.9" fill="none"/>`;
    // jama skirt: many fine pleats, sheer hem, gold border
    const skirt = 'M-22 112 C-40 158 -62 206 -76 248 C-34 258 38 258 72 246 C58 204 38 158 20 112Z';
    s += `<path d="${skirt}" fill="url(#mJama)"/>`;
    for (let i = 0; i <= 16; i++) { const t = i / 16, xt = -20 + 38 * t, xb = -74 + 144 * t; s += `<path d="M${f(xt)} 114 C${f(xt + (xb - xt) * 0.3)} 170 ${f(xb - (xb - xt) * 0.12)} 220 ${f(xb)} ${f(250 - 6 * Math.sin(t * Math.PI))}" stroke="#d9c39b" stroke-width="${i % 2 ? 0.6 : 1.1}" fill="none" opacity="0.75"/>`; }
    s += `<path d="M-74 238 C-34 248 38 248 72 236 L72 246 C38 258 -34 258 -76 248Z" fill="url(#pGota)"/><path d="${skirt}" fill="url(#mRim)"/>`;
    // bodice (angarkha) with tie and gold edging
    const bodice = 'M-12 36 C-22 38 -28 46 -27 58 C-27 78 -26 98 -24 116 L20 116 C22 100 24 74 23 58 C22 46 16 39 6 36Z';
    s += `<path d="${bodice}" fill="url(#mJama)"/><path d="M6 37 C-4 56 -14 78 -18 112" stroke="${GOLD}" stroke-width="2" fill="none"/><path d="M6 37 C-4 56 -14 78 -18 112" stroke="${GOLD_L}" stroke-width="0.6" fill="none"/>
      <path d="M-8 74 l-6 6 M-10 74 l-2 9" stroke="#7a1430" stroke-width="1" /><circle cx="-9" cy="74" r="1.4" fill="#7a1430"/><path d="${bodice}" fill="url(#mRim)"/>`;
    // patka (sash) at the waist with a long hanging end in front
    s += `<path d="M-26 108 C-10 104 8 104 22 108 L22 120 C8 117 -10 117 -26 121Z" fill="#7a1430"/><path d="M-26 108 C-10 104 8 104 22 108 L22 120 C8 117 -10 117 -26 121Z" fill="url(#pZari)"/>
      <path d="M8 116 C10 150 12 186 16 224 L28 222 C24 186 20 150 18 116Z" fill="#7a1430"/><path d="M8 116 C10 150 12 186 16 224 L28 222 C24 186 20 150 18 116Z" fill="url(#pButtiS)"/>
      <path d="M15 206 L27 204 L28 222 L16 224Z" fill="url(#pGota)"/>${[17, 20, 23, 26].map((x) => `<path d="M${x} 223 v7" stroke="${GOLD}" stroke-width="0.9"/>`).join('')}`;
    // necklaces: emerald choker and three pearl strings
    s += `${pearls(-6, 42, 12, 44, 10, 12, 1.1)}${pearls(-8, 44, 14, 46, 22, 18, 1.1)}${pearls(-10, 46, 16, 48, 36, 24, 1.15)}
      <path d="M-4 40 Q6 46 12 41" stroke="#1f7a55" stroke-width="2.6" fill="none"/><circle cx="4" cy="44.6" r="2" fill="#1f7a55" stroke="${GOLD}" stroke-width="0.6"/><circle cx="3" cy="84" r="2.2" fill="#c8173a" stroke="${GOLD}" stroke-width="0.7"/>`;
    // arm forward, holding the varmala
    s += `<path d="M2 44 C14 46 18 58 18 72 C18 84 20 92 26 96 L46 90 L48 98 L24 106 C12 104 6 92 4 78Z" fill="url(#mJama)"/><path d="M44 88 L48 98" stroke="${GOLD}" stroke-width="3"/>
      <path d="M47 89 C51 86.5 56 86.6 59.5 88.4 C62 89.6 62.4 91.6 60.6 92.4 C62 93.4 61.4 95.2 59.4 95.4 C60 96.8 58.6 98 56.4 97.6 L48 98.6Z" fill="${skin}"/><path d="M52 88 C54 85 57.6 84.4 58.6 85.6 C58.8 86.8 56.8 87.6 55 88.6" fill="${skin}" stroke="${skinS}" stroke-width="0.5"/><path d="M55 92 h5 M55 94.6 h4.4" stroke="${skinS}" stroke-width="0.5"/>
      <path d="M2 44 C14 46 18 58 18 72 C18 84 20 92 26 96" fill="none" stroke="#d9c39b" stroke-width="0.8"/>`;
    // head: face, beard, moustache, ear, eye, turban
    s += `<g transform="translate(0 6)">
      <path d="M-24 -26 C-36 -8 -34 18 -28 42 L-20 40 C-25 16 -25 -6 -17 -20Z" fill="#c0581a"/><path d="M-24 -26 C-36 -8 -34 18 -28 42 L-20 40 C-25 16 -25 -6 -17 -20Z" fill="url(#pLeh)"/>
      <path d="${FACE_G}" fill="${skin}"/><path d="M-11.5 22 L-10.5 18.5 C-6 22 0 23 4.2 22.4 L5.4 40 L-11.5 40Z" fill="${skinS}" opacity="0.55"/>
      <path d="M-17 -6 C-16 4 -12 9 -7 11 L-6 -2Z" fill="${hair}"/>
      <path d="M-7 0 C-6 10 -1 17 7 20.2 C10 20.8 12.4 19 13.2 16.6 C10.4 17.4 6 16.4 2.6 13.2 C0 10.6 -2.6 6 -4 0Z" fill="${hair}"/>
      <path d="M14.6 5.6 C11 6.8 7 7.6 2.6 6.2 C0.4 5.2 -0.6 2.8 1.2 1.4 C1.6 3.6 3.8 4.4 6.4 4.4 C9 4.4 11.8 4.6 14.6 5.6Z" fill="${hair}"/>
      <ellipse cx="-6" cy="-1" rx="3.2" ry="5" fill="${skinS}"/><circle cx="-6" cy="5.4" r="1.7" fill="#fff6e2"/>
      ${eye(5.2, -8.2, false)}<path d="M0.4 -13.4 Q5.6 -16 11 -12.8" stroke="${hair}" stroke-width="1.5" fill="none" stroke-linecap="round"/>
      <path d="M14.4 7.8 Q15.6 8.6 15 9.6" stroke="#8a3524" stroke-width="0.9" fill="none"/>
      <path d="M11 -17 C15 -26 13 -37 4 -43 C-7 -49 -21 -45 -27 -33 C-31 -23 -27 -12 -18 -8 C-10 -13 0 -17 11 -17Z" fill="url(#mSafa)"/>
      <path d="M11 -17 C15 -26 13 -37 4 -43 C-7 -49 -21 -45 -27 -33 C-31 -23 -27 -12 -18 -8 C-10 -13 0 -17 11 -17Z" fill="url(#pLeh)"/>
      <g stroke="#a14713" stroke-width="1.1" fill="none" opacity="0.85"><path d="M-25 -16 C-12 -24 2 -27 12 -22"/><path d="M-27 -25 C-14 -33 0 -36 12 -31"/><path d="M-24 -35 C-12 -42 -2 -44 7 -40"/></g>
      <path d="M-27 -33 C-22 -44 -10 -48 2 -45" stroke="#ffe3a0" stroke-width="1" fill="none" opacity="0.7"/>
      <g transform="translate(9 -31)"><path d="M0 0 C2 -8 -1 -16 4 -24 C6 -14 6 -6 2 2Z" fill="#fffaf0" stroke="${GOLD}" stroke-width="0.5"/><path d="M-2 2 C-4 -4 -2 -10 2 -12 C4 -6 3 -2 0 4Z" fill="url(#mGold)"/><circle cx="0" cy="2" r="2.6" fill="url(#mGold)"/><circle cx="0" cy="2" r="1.3" fill="#c8173a"/>${pearls(-3, 5, 4, 5, 5, 6, 0.8)}</g>
      ${pearls(-26, -24, 10, -18, 6, 20, 0.8)}
    </g>`;
    return s;
  }
  function bride() {
    const skin = '#d9a37c', skinS = '#b97f5b', hair = '#120906';
    let s = '';
    // odhni back fall (sheer, behind the body)
    const back = 'M6 -26 C-8 -32 -24 -24 -28 -8 C-34 40 -52 150 -76 300 L-34 302 C-26 220 -16 150 -6 110 L-8 40Z';
    s += `<path d="${back}" fill="url(#mOdhni)"/><path d="${back}" fill="url(#pButtiS)" opacity="0.8"/><path d="M-28 -8 C-34 40 -52 150 -76 300" stroke="url(#mGold)" stroke-width="3" fill="none"/>`;
    // lehenga: wide flared skirt with pleats, butti and three gota bands
    const sk = 'M-20 104 C-46 160 -78 240 -88 300 C-40 310 50 310 84 298 C72 238 46 160 20 104Z';
    s += `<path d="${sk}" fill="url(#mLehenga)"/><path d="${sk}" fill="url(#pButti)" opacity="0.85"/>`;
    for (let i = 0; i <= 14; i++) { const t = i / 14, xt = -18 + 36 * t, xb = -86 + 168 * t; s += `<path d="M${f(xt)} 106 C${f(xt + (xb - xt) * 0.35)} 170 ${f(xb - (xb - xt) * 0.1)} 240 ${f(xb)} ${f(302 - 6 * Math.sin(t * Math.PI))}" stroke="#4d0718" stroke-width="${i % 2 ? 0.6 : 1.2}" fill="none" opacity="0.55"/>`; }
    s += `<path d="M-60 214 C-20 222 30 222 62 212 L64 220 C30 230 -20 230 -62 222Z" fill="url(#pGota)"/>
      <path d="M-78 260 C-30 270 40 270 76 258 L78 268 C40 280 -30 280 -80 270Z" fill="url(#pGota)"/>
      <path d="M-86 290 C-40 300 50 300 84 288 L84 298 C50 310 -40 310 -88 300Z" fill="url(#pGota)"/>
      <path d="${sk}" fill="url(#mRim)"/>`;
    // choli with sleeves, a sliver of waist
    s += `<path d="M-10 34 C-20 36 -24 44 -23 56 C-22 72 -20 86 -18 96 L18 96 C20 84 21 68 20 56 C19 44 14 37 4 34Z" fill="#c9962c"/><path d="M-10 34 C-20 36 -24 44 -23 56 C-22 72 -20 86 -18 96 L18 96 C20 84 21 68 20 56 C19 44 14 37 4 34Z" fill="url(#pZari)" opacity="0.6"/>
      <path d="M-18 96 L18 96 L20 106 L-20 106Z" fill="${skin}"/><path d="M-20 104 C-6 101 8 101 20 104 L20 110 C8 107 -6 107 -20 110Z" fill="url(#pGota)"/>`;
    // rani haar (long layered necklace) and choker
    s += `<path d="M-4 38 Q5 44 12 38" stroke="url(#mGold)" stroke-width="3" fill="none"/>${[0, 1, 2, 3, 4].map((i) => `<circle cx="${-2 + i * 3.2}" cy="${41.6 + Math.sin(i / 4 * Math.PI) * 2.4}" r="0.9" fill="#c8173a"/>`).join('')}
      ${pearls(-6, 40, 14, 40, 26, 18, 1)}${pearls(-8, 41, 16, 41, 40, 26, 1.05)}<path d="M2 78 l3 6 l3 -6 l-3 -3Z" fill="url(#mGold)"/><circle cx="5" cy="80" r="1.3" fill="#1f7a55"/>`;
    // arm forward with chooda bangles, mehndi hand holding her end of the varmala
    let chooda = '';
    for (let i = 0; i < 9; i++) chooda += `<path d="M${f(22 + i * 2.4)} ${f(93 - i * 0.35)} l1.2 -8.6" stroke="${i % 4 === 3 ? '#f4e7cc' : '#a3122c'}" stroke-width="1.9"/>`;
    s += `<path d="M2 42 C12 44 16 54 16 66 C16 74 15 80 16 84 L26 82 L26 90 L14 94 C8 90 6 78 4 68Z" fill="#c9962c"/><path d="M2 42 C12 44 16 54 16 66" stroke="url(#mGold)" stroke-width="1.2" fill="none"/>
      <path d="M14 84 C24 82 36 82 46 82 L46 92 C36 93 24 94 14 94Z" fill="${skin}"/>${chooda}
      <path d="M45 81.4 C49 79 54 79 57.4 80.6 C59.6 81.6 59.8 83.4 58.2 84 C59.4 85 58.8 86.6 57 86.8 C57.4 88 56.2 89.2 54.2 88.8 L46 92Z" fill="${skin}"/><path d="M50 80.4 C51.6 77.6 55 77 56 78.2 C56.2 79.4 54.4 80.2 52.6 81" fill="${skin}" stroke="${skinS}" stroke-width="0.5"/><path d="M48 84 q2 1.6 4 0 q2 -1.6 4 0 M49 87 q2 1 4 -0.4" stroke="#7a2e12" stroke-width="0.55" fill="none"/>`;
    // head: face, hair, jewellery (head and the veil over it sit a little lower for a shorter neck)
    s += `<g transform="translate(0 4)"><g>
      <path d="M-12 -2 C-20 6 -22 20 -16 34 C-14 44 -16 56 -20 70" stroke="${hair}" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="${FACE_B}" fill="${skin}"/><path d="M-10.5 21 L-9.6 17.5 C-5 21 0 22 4.2 21 L5 38 L-10.5 38Z" fill="${skinS}" opacity="0.5"/>
      <path d="M8 -21 C-4 -26 -16 -22 -16 -8 C-16 2 -12 10 -7 14 L-4 4 C-7 -2 -6 -10 0 -15 C3 -17 6 -18 9 -18Z" fill="${hair}"/>
      ${eye(4.6, -7.6, true)}<path d="M-0.2 -12.4 Q5 -15 10.2 -12.2" stroke="${hair}" stroke-width="1.2" fill="none" stroke-linecap="round"/>
      <circle cx="11.6" cy="-15.6" r="1.1" fill="#c8173a"/>
      <path d="M13.4 7.4 Q14.8 8.2 14.2 9.2" stroke="#a3283a" stroke-width="1.2" fill="none"/>
      <path d="M2 -24 C4 -22 7 -20 9 -19" stroke="url(#mGold)" stroke-width="1.2" fill="none"/><circle cx="9.6" cy="-18" r="2.4" fill="url(#mGold)"/><circle cx="9.6" cy="-18" r="1.1" fill="#c8173a"/>${pearls(7.6, -15.2, 11.6, -15.2, 2, 4, 0.55)}
      <circle cx="16.2" cy="4.6" r="4.6" fill="none" stroke="url(#mGold)" stroke-width="0.9"/><circle cx="20.4" cy="5.8" r="0.8" fill="#fff6e2"/><circle cx="17.6" cy="9" r="0.7" fill="#c8173a"/>
      <path d="M12 3 C4 2 -2 0 -5 -3" stroke="${GOLD_L}" stroke-width="0.5" fill="none"/>
      <g transform="translate(-6 4)"><circle r="1.6" fill="url(#mGold)"/><path d="M-3.6 9 C-3.6 2.6 3.6 2.6 3.6 9Z" fill="url(#mGold)"/>${pearls(-3.4, 9.6, 3.4, 9.6, 1, 5, 0.55)}</g>
    </g>`;
    // odhni over the head and shoulder (sheer front layer with gold border)
    const front = 'M9 -19 C4 -30 -16 -32 -24 -18 C-30 -6 -30 18 -22 34 C-14 46 -2 52 8 56 C10 78 14 92 18 104 L-12 104 C-16 80 -18 60 -16 40 C-18 20 -18 0 -10 -12 C-4 -18 4 -19 9 -19Z';
    s += `<path d="${front}" fill="url(#mOdhni)" opacity="0.92"/><path d="${front}" fill="url(#pButtiS)"/>
      <path d="M9 -19 C4 -30 -16 -32 -24 -18 C-30 -6 -30 18 -22 34 C-14 46 -2 52 8 56 C10 78 14 92 18 104" stroke="url(#mGold)" stroke-width="2.6" fill="none"/>
      <path d="M9 -19 C4 -30 -16 -32 -24 -18" stroke="${GOLD_L}" stroke-width="0.6" fill="none"/></g>`;
    return s;
  }

  function couple() {
    // shadows, then groom (left, facing right) and bride (right, facing left), and the varmala they hold
    return `<ellipse cx="130" cy="520" rx="62" ry="6" fill="#2a0d10" opacity="0.32" filter="url(#mSoft)"/><ellipse cx="262" cy="520" rx="70" ry="6" fill="#2a0d10" opacity="0.32" filter="url(#mSoft)"/>
      <g transform="translate(128 300) scale(0.74)">${groom()}</g>
      <g transform="translate(262 304) scale(-0.72 0.72)">${bride()}</g>
      ${garlandLoop(172, 369, 24, 40, 24, 2.4)}
      ${garlandLoop(218, 366, 24, 40, 24, 2.4)}`;
  }

  g.Mini = { defs, sky, palace, terrace, couple, groom, bride, garland, reseed, GOLD, GOLD_D, GOLD_L };
})(window);
