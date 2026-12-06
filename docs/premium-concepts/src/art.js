/* InviteX 3.2 premium concept art: hand-drawn layered SVG figures and ornaments.
   Concept-stage only. Every shape here is original vector work; no AI and no stock art. */
(function (g) {
  'use strict';

  // ---------- small helpers ----------
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const reseed = (s) => { seed = s; };
  const f = (n) => Math.round(n * 10) / 10;
  const attrs = (o) => Object.entries(o || {}).map(([k, v]) => `${k}="${v}"`).join(' ');

  function linear(id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1) {
    return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`;
  }
  function radial(id, stops, cx = 0.5, cy = 0.5, r = 0.5, fx, fy) {
    return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"${fx != null ? ` fx="${fx}" fy="${fy}"` : ''}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</radialGradient>`;
  }

  // Shared filters: paper grain, watercolour edges, soft blur, glow.
  function filters() {
    return `
    <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="n"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 0.18"/></feComponentTransfer><feComposite in2="SourceGraphic" operator="in"/></filter>
    <filter id="wc" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="8" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="9" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="0.6" result="b"/><feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="2" seed="2" result="p"/><feColorMatrix in="p" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.9 1.25" result="pm"/><feComposite in="b" in2="pm" operator="in"/></filter>
    <filter id="wcSoft" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="11" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="16" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="1.4"/></filter>
    <filter id="blur2"><feGaussianBlur stdDeviation="2"/></filter>
    <filter id="blur4" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
    <filter id="blur8" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
    <filter id="blur16" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter>
    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="softShadow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceAlpha" stdDeviation="6"/><feOffset dy="6"/><feComponentTransfer><feFuncA type="linear" slope="0.35"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="halftone" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="1" seed="5"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="discrete" tableValues="0 0 0 0.22"/></feComponentTransfer><feComposite in2="SourceGraphic" operator="in"/></filter>`;
  }

  // Patterns used on clothes
  function patterns() {
    return `
    <pattern id="butti" width="14" height="16" patternUnits="userSpaceOnUse"><g fill="#f3cf6a" opacity="0.85"><circle cx="7" cy="6" r="1.4"/><path d="M7 2.6 L7.9 5 L7 6 L6.1 5Z"/><path d="M7 9.4 L7.9 7 L7 6 L6.1 7Z"/><path d="M3.6 6 L6 5.1 L7 6 L6 6.9Z"/><path d="M10.4 6 L8 5.1 L7 6 L8 6.9Z"/></g><circle cx="0" cy="14" r="0.9" fill="#f3cf6a" opacity="0.7"/><circle cx="14" cy="14" r="0.9" fill="#f3cf6a" opacity="0.7"/></pattern>
    <pattern id="buttiSmall" width="9" height="10" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="5" r="1.1" fill="#f6d98a" opacity="0.8"/><circle cx="0" cy="0" r="0.6" fill="#f6d98a" opacity="0.6"/></pattern>
    <pattern id="zari" width="12" height="10" patternUnits="userSpaceOnUse"><path d="M0 5 Q3 0 6 5 T12 5" stroke="#f6d77c" stroke-width="1.2" fill="none"/><circle cx="6" cy="8.5" r="0.9" fill="#fff3c4"/><circle cx="0" cy="1.5" r="0.7" fill="#fff3c4"/><circle cx="12" cy="1.5" r="0.7" fill="#fff3c4"/></pattern>
    <pattern id="bandhani" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="0.9" fill="#fff4d6" opacity="0.8"/><circle cx="6" cy="6" r="0.9" fill="#fff4d6" opacity="0.8"/></pattern>
    <pattern id="jaali" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M8 0 L16 8 L8 16 L0 8Z" fill="none" stroke="#e8c372" stroke-width="0.8" opacity="0.6"/><circle cx="8" cy="8" r="1.6" fill="#e8c372" opacity="0.5"/></pattern>
    <pattern id="tiles" width="28" height="28" patternUnits="userSpaceOnUse"><rect width="28" height="28" fill="#f2e6cf"/><path d="M14 2 L26 14 L14 26 L2 14Z" fill="#e5cf9f"/><circle cx="14" cy="14" r="4" fill="#b8402e"/><circle cx="14" cy="14" r="1.6" fill="#f2e6cf"/></pattern>`;
  }

  // ---------- jewellery & bits ----------
  function beadArc(cx, cy, rx, ry, n, r, fill, a0 = 0.15, a1 = 0.85) {
    let s = '';
    for (let i = 0; i <= n; i++) {
      const t = Math.PI * (a0 + (a1 - a0) * (i / n));
      s += `<circle cx="${f(cx - Math.cos(t) * rx)}" cy="${f(cy + Math.sin(t) * ry)}" r="${r}" fill="${fill}"/>`;
    }
    return s;
  }
  function marigold(x, y, r, c1 = '#f59a1b', c2 = '#ffc93c', tex = true) {
    let s = `<g transform="translate(${f(x)} ${f(y)})">`;
    s += `<circle r="${r}" fill="${c1}"/>`;
    for (let k = 0; k < 3; k++) {
      const rr = r * (0.95 - k * 0.28), n = 10 - k * 2;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + k * 0.4;
        s += `<circle cx="${f(Math.cos(a) * rr * 0.55)}" cy="${f(Math.sin(a) * rr * 0.55)}" r="${f(rr * 0.5)}" fill="${k % 2 ? c2 : c1}" opacity="0.9"/>`;
      }
    }
    s += `<circle r="${f(r * 0.22)}" fill="#c9590a"/>`;
    if (tex) s += `<circle r="${r}" fill="url(#mgShade)"/>`;
    return s + '</g>';
  }
  function strand(x, y, len, r = 7, colA = '#f59a1b', colB = '#ffcd3c') {
    let s = `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + len}" stroke="#5b7a2c" stroke-width="1"/>`;
    for (let yy = y + r; yy < y + len; yy += r * 1.55) s += marigold(x, yy, r, (Math.round(yy / r) % 2) ? colA : colB, '#ffe07a');
    s += `<circle cx="${x}" cy="${y + len + r}" r="${r * 0.9}" fill="#c4153a"/><path d="M${x - 3} ${y + len + r * 1.8} L${x} ${y + len + r * 3} L${x + 3} ${y + len + r * 1.8}Z" fill="#7a9b3a"/>`;
    return s;
  }
  function petal(x, y, rot, sc, col, op = 1) {
    return `<path transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${sc})" d="M0 0 C4 -6 12 -6 14 0 C12 5 4 6 0 0Z" fill="${col}" opacity="${op}"/>`;
  }
  function petals(n, box, cols, opts = {}) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = box[0] + rnd() * box[2], y = box[1] + rnd() * box[3];
      const sc = (opts.min || 0.5) + rnd() * ((opts.max || 1.2) - (opts.min || 0.5));
      s += petal(x, y, rnd() * 360, sc, cols[i % cols.length], (opts.op || 0.9) * (0.6 + rnd() * 0.4));
    }
    return s;
  }
  function bokeh(n, box, cols, rmin, rmax, op = 0.5) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const r = rmin + rnd() * (rmax - rmin);
      s += `<circle cx="${f(box[0] + rnd() * box[2])}" cy="${f(box[1] + rnd() * box[3])}" r="${f(r)}" fill="${cols[i % cols.length]}" opacity="${f(op * (0.35 + rnd() * 0.65))}"/>`;
    }
    return s;
  }
  function leaf(x, y, rot, len, col, vein) {
    const w = len * 0.32;
    return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><path d="M0 0 C${f(len * 0.3)} ${f(-w)} ${f(len * 0.75)} ${f(-w)} ${len} 0 C${f(len * 0.75)} ${f(w)} ${f(len * 0.3)} ${f(w)} 0 0Z" fill="${col}"/>${vein ? `<path d="M0 0 L${f(len * 0.92)} 0" stroke="${vein}" stroke-width="0.7" opacity="0.6"/>` : ''}</g>`;
  }
  function paisley(x, y, s, fill, stroke) {
    return `<path transform="translate(${x} ${y}) scale(${s})" d="M0 10 C-10 10 -12 -4 -4 -10 C4 -16 16 -12 14 0 C13 8 6 14 -2 22 C2 16 4 10 0 10Z" fill="${fill}" ${stroke ? `stroke="${stroke}" stroke-width="${1 / s}"` : ''}/>`;
  }

  // ---------- FRONT-FACING FIGURES (adult proportions, ~7 heads) ----------
  // p: skin, skinShade, lip, hair, outfit, outfitShade, trim, safa, safaShade, pants, eyes:'open'|'soft', beard, glasses, shade3d
  function groomHeadFront(p) {
    const eyes = [-1, 1].map((s) => {
      const cx = s * 10, cy = -5;
      if (p.eyes === 'soft') return `<path d="M${cx - 6.5} ${cy} Q${cx} ${cy + 4.2} ${cx + 6.5} ${cy}" stroke="${p.line || '#2a160c'}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`;
      return `<path d="M${cx - 7} ${cy} Q${cx} ${cy - 5.5} ${cx + 7} ${cy} Q${cx} ${cy + 4} ${cx - 7} ${cy}Z" fill="#fbf6ee"/>
      <circle cx="${cx}" cy="${cy - 0.2}" r="3.3" fill="#4a2a17"/><circle cx="${cx}" cy="${cy - 0.2}" r="1.7" fill="#140a05"/><circle cx="${cx + 1.1}" cy="${cy - 1.5}" r="0.9" fill="#fff"/>
      <path d="M${cx - 7.6} ${cy + 0.3} Q${cx} ${cy - 6} ${cx + 7.6} ${cy - 0.3}" stroke="#1e0f07" stroke-width="1.5" fill="none" stroke-linecap="round"/>
      <path d="M${cx - 5} ${cy + 3.6} Q${cx} ${cy + 5} ${cx + 5} ${cy + 3.4}" stroke="${p.skinShade}" stroke-width="0.8" fill="none" opacity="0.7"/>`;
    }).join('');
    const brows = [-1, 1].map((s) => `<path d="M${s * 3.5} -13.5 Q${s * 11} -18.5 ${s * 18} -13" stroke="${p.hair}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`).join('');
    const beard = p.beard ? `<path d="M-23 -2 C-22 22 -10 37 0 38 C10 37 22 22 23 -2 L20 3 C19 18 10 25 3 24.5 L0 23 L-3 24.5 C-10 25 -19 18 -20 3Z" fill="${p.hair}" opacity="0.92"/>` : '';
    const mous = `<path d="M-11 13.5 C-7 9.5 -2 10.5 0 12 C2 10.5 7 9.5 11 13.5 C7 15.5 2 14.2 0 14.6 C-2 14.2 -7 15.5 -11 13.5Z" fill="${p.hair}"/>`;
    const glasses = p.glasses ? `<g fill="rgba(255,255,255,0.12)" stroke="#2a1a0e" stroke-width="1.4"><rect x="-19" y="-11" width="16" height="12" rx="5"/><rect x="3" y="-11" width="16" height="12" rx="5"/><path d="M-3 -6 Q0 -8 3 -6" fill="none"/></g>` : '';
    const safa = `
      <path d="M-29 -13 C-36 -55 36 -55 29 -13 C18 -20 -18 -20 -29 -13Z" fill="${p.safa}"/>
      <path d="M-29 -13 C-36 -55 36 -55 29 -13 C18 -20 -18 -20 -29 -13Z" fill="url(#bandhani)" opacity="0.55"/>
      <g fill="none" stroke="${p.safaShade}" stroke-width="2.2" stroke-linecap="round" opacity="0.85">
        <path d="M-28 -21 C-12 -31 10 -39 27 -33"/><path d="M-26 -30 C-8 -42 12 -47 24 -42"/><path d="M-19 -40 C-4 -50 9 -52 17 -50"/><path d="M28 -18 C14 -26 -4 -30 -20 -44"/></g>
      <path d="M-29 -13 C-18 -20 18 -20 29 -13 L29 -18 C18 -25 -18 -25 -29 -18Z" fill="${p.trim}" opacity="0.9"/>
      <path d="M2 -33 C6 -52 0 -62 12 -78 C9 -62 15 -50 7 -33Z" fill="#fff8e6" stroke="${p.trim}" stroke-width="0.8"/>
      <circle cx="3" cy="-30" r="6" fill="${p.trim}"/><circle cx="3" cy="-30" r="3" fill="#b3122e"/><circle cx="3" cy="-21.5" r="1.8" fill="#fffaf0"/>
      ${beadArc(3, -27, 7, 5, 6, 1, '#fffaf0', 0.1, 0.9)}`;
    return `
      <ellipse cx="-24.5" cy="-2" rx="5.5" ry="9.5" fill="${p.skinShade}"/><ellipse cx="24.5" cy="-2" rx="5.5" ry="9.5" fill="${p.skinShade}"/>
      <path d="M-24 -22 C-25 -40 25 -40 24 -22 L23 2 C22 19 12 33 0 35 C-12 33 -22 19 -23 2Z" fill="${p.skin}"/>
      ${p.shade3d ? `<path d="M-24 -22 C-25 -40 25 -40 24 -22 L23 2 C22 19 12 33 0 35 C-12 33 -22 19 -23 2Z" fill="url(#face3d)"/>` : ''}
      <path d="M-24.5 -21 L-24 -3 L-21 -5 L-20.5 -19Z" fill="${p.hair}"/><path d="M24.5 -21 L24 -3 L21 -5 L20.5 -19Z" fill="${p.hair}"/>
      <ellipse cx="-14" cy="9" rx="6" ry="3.4" fill="${p.blush || '#e9927a'}" opacity="0.28"/><ellipse cx="14" cy="9" rx="6" ry="3.4" fill="${p.blush || '#e9927a'}" opacity="0.28"/>
      ${brows}${eyes}
      <path d="M-1.5 -4 C-2.5 3 -5 7.5 -4 9.6 C-2 11.4 2 11.4 4.2 9.6" stroke="${p.skinShade}" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      ${beard}${mous}
      <path d="M-6.5 18 Q0 20.5 6.5 18 Q0 23.5 -6.5 18Z" fill="${p.lip || '#9c4a3c'}"/>
      ${glasses}${safa}`;
  }

  function groomFront(p) {
    let mala = '';
    for (let i = 0; i <= 22; i++) {
      const t = i / 22, a = Math.PI * t;
      mala += `<circle cx="${f(-17 * Math.cos(a))}" cy="${f(52 + 92 * Math.sin(a))}" r="2.4" fill="#fff6e2" stroke="#d8c39c" stroke-width="0.5"/>`;
    }
    let buttons = '';
    for (let y = 66; y < 220; y += 19) buttons += `<circle cx="0" cy="${y}" r="2.6" fill="${p.trim}"/><circle cx="-0.8" cy="${y - 0.8}" r="0.9" fill="#fff7d6"/>`;
    const garland = p.garland ? garlandFront(0, 50, 30, 128) : '';
    return `<g>
      <path d="M-26 322 L-24 452 L-8 452 L-4 322Z" fill="${p.pants}"/><path d="M4 322 L8 452 L24 452 L26 322Z" fill="${p.pants}"/>
      <g stroke="${p.pantsShade || '#d8cdb6'}" stroke-width="1" fill="none" opacity="0.8">${[408, 418, 428, 438].map((y) => `<path d="M-24 ${y} Q-16 ${y + 4} -8 ${y}"/><path d="M8 ${y} Q16 ${y + 4} 24 ${y}"/>`).join('')}</g>
      <path d="M-27 450 C-34 462 -18 468 -5 466 L-6 450Z" fill="${p.shoe || '#b8862e'}"/><path d="M6 450 L5 466 C18 468 36 466 31 452 C34 450 36 448 35 446Z" fill="${p.shoe || '#b8862e'}"/>
      <path d="M-11 25 L-11 52 L11 52 L11 25Z" fill="${p.skinShade}"/>
      <path d="M-46 60 C-60 66 -66 120 -66 200 L-64 238 L-46 238 L-44 140Z" fill="${p.outfit}"/>
      <path d="M-46 60 C-60 66 -66 120 -66 200 L-64 238 L-46 238 L-44 140Z" fill="url(#zari)" opacity="0.25"/>
      <rect x="-66" y="228" width="21" height="10" fill="${p.trim}"/>
      <ellipse cx="-56" cy="249" rx="9" ry="12" fill="${p.skin}"/>
      <path d="M46 60 C60 66 66 108 64 150 C63 180 66 206 72 222 L58 232 C48 212 46 186 47 160Z" fill="${p.outfitShade}"/>
      <rect x="56" y="216" width="18" height="10" transform="rotate(-30 65 221)" fill="${p.trim}"/>
      <path d="M-48 58 C-40 50 -24 47 -12 46 L12 46 C24 47 40 50 48 58 L50 150 C50 200 54 260 62 330 L-62 330 C-54 260 -50 200 -50 150Z" fill="${p.outfit}"/>
      <path d="M-48 58 C-40 50 -24 47 -12 46 L12 46 C24 47 40 50 48 58 L50 150 C50 200 54 260 62 330 L-62 330 C-54 260 -50 200 -50 150Z" fill="url(#zari)" opacity="0.18"/>
      <path d="M20 48 C40 50 48 58 48 58 L50 150 C50 200 54 260 62 330 L26 330 C32 250 30 140 20 48Z" fill="${p.outfitShade}" opacity="0.55"/>
      ${p.shade3d ? `<path d="M-48 58 C-40 50 -24 47 -12 46 L12 46 C24 47 40 50 48 58 L50 150 C50 200 54 260 62 330 L-62 330 C-54 260 -50 200 -50 150Z" fill="url(#body3d)"/>` : ''}
      <path d="M-62 330 C-58 300 -56 290 -55 300 L55 300 C56 290 58 300 62 330Z" fill="${p.trim}" opacity="0.95"/>
      <path d="M-58 303 L58 303 L60 322 L-60 322Z" fill="url(#zari)" opacity="0.9"/>
      <rect x="-6" y="48" width="12" height="282" fill="${p.trim}" opacity="0.55"/>
      <rect x="-4.5" y="48" width="9" height="282" fill="url(#zari)"/>
      ${buttons}
      <path d="M-14 42 L-13 58 L13 58 L14 42 C6 45 -6 45 -14 42Z" fill="${p.outfit}" stroke="${p.trim}" stroke-width="1.6"/>
      <path d="M-30 52 L-24 80 L-30 84 L-38 58Z" fill="${p.trim}" opacity="0.9"/><circle cx="-29" cy="66" r="3.2" fill="#b3122e"/><circle cx="-29" cy="66" r="1.2" fill="#fff"/>
      ${p.mala !== false ? mala : ''}
      ${p.stole ? `<path d="M-42 56 C-22 120 18 168 54 196 L56 226 C16 196 -28 134 -50 66Z" fill="${p.stole}" opacity="0.92"/><path d="M-42 56 C-22 120 18 168 54 196" stroke="${p.trim}" stroke-width="2.2" fill="none"/><path d="M-50 66 C-28 134 16 196 56 226" stroke="${p.trim}" stroke-width="2.2" fill="none"/>` : ''}
      ${garland}
      <ellipse cx="70" cy="232" rx="9" ry="10" fill="${p.skin}"/>
      <g transform="translate(0 0)">${groomHeadFront(p)}</g>
    </g>`;
  }

  function brideHeadFront(p) {
    const eyes = [-1, 1].map((s) => {
      const cx = s * 9, cy = -4;
      if (p.eyes === 'soft') return `<path d="M${cx - 6.5} ${cy} Q${cx} ${cy + 4.5} ${cx + 6.5} ${cy}" stroke="#1d0e07" stroke-width="1.9" fill="none" stroke-linecap="round"/><path d="M${cx + s * 6.3} ${cy + 0.2} q${s * 2.4} -0.6 ${s * 3.6} -2.6" stroke="#1d0e07" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
      return `<path d="M${cx - 6.5} ${cy} Q${cx} ${cy - 5.5} ${cx + 6.5} ${cy} Q${cx} ${cy + 4} ${cx - 6.5} ${cy}Z" fill="#fbf6ee"/>
        <circle cx="${cx}" cy="${cy - 0.2}" r="3.3" fill="#4a2a17"/><circle cx="${cx}" cy="${cy - 0.2}" r="1.7" fill="#140a05"/><circle cx="${cx + 1.1}" cy="${cy - 1.5}" r="0.9" fill="#fff"/>
        <path d="M${cx - 7} ${cy + 0.4} Q${cx} ${cy - 6.4} ${cx + 7} ${cy - 0.2} L${cx + s * 9.5} ${cy - 2.8}" stroke="#140a05" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
    }).join('');
    const brows = [-1, 1].map((s) => `<path d="M${s * 3.5} -11.5 Q${s * 10} -16 ${s * 16.5} -11.5" stroke="${p.hair}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`).join('');
    return `
      <path d="M-26 -16 C-30 -44 30 -44 26 -16 L25 4 C18 -2 -18 -2 -25 4Z" fill="${p.hair}"/>
      <path d="M-22 -20 C-23 -38 23 -38 22 -20 L21 2 C20 17 11 30 0 32 C-11 30 -20 17 -21 2Z" fill="${p.skin}"/>
      ${p.shade3d ? `<path d="M-22 -20 C-23 -38 23 -38 22 -20 L21 2 C20 17 11 30 0 32 C-11 30 -20 17 -21 2Z" fill="url(#face3d)"/>` : ''}
      <path d="M0 -36 C-14 -36 -25 -28 -25 -11 L-22 -4 C-21 -20 -12 -30 0 -31Z" fill="${p.hair}"/><path d="M0 -36 C14 -36 25 -28 25 -11 L22 -4 C21 -20 12 -30 0 -31Z" fill="${p.hair}"/>
      <path d="M0 -37 L0 -31" stroke="#c8102e" stroke-width="1.8"/>
      <ellipse cx="-13" cy="9" rx="5.5" ry="3.2" fill="${p.blush || '#ee8b7c'}" opacity="0.35"/><ellipse cx="13" cy="9" rx="5.5" ry="3.2" fill="${p.blush || '#ee8b7c'}" opacity="0.35"/>
      ${brows}${eyes}
      <circle cx="0" cy="-13.5" r="1.5" fill="#c8102e"/>
      <path d="M-1 -2 C-1.6 4 -3.6 7.6 -2.8 9 C-1.4 10.2 1.6 10.2 3.2 9" stroke="${p.skinShade}" stroke-width="1.1" fill="none" stroke-linecap="round"/>
      <path d="M-6.5 17 Q-3 14.6 0 15.8 Q3 14.6 6.5 17 Q0 18.8 -6.5 17Z" fill="${p.lip || '#b51f34'}"/><path d="M-6.5 17 Q0 22.6 6.5 17 Q0 18.8 -6.5 17Z" fill="${p.lip || '#b51f34'}"/><path d="M-2 19.4 Q0 20.2 2 19.4" stroke="#fff" stroke-width="0.6" opacity="0.5"/>
      <path d="M0 -36 L0 -27" stroke="${p.gold}" stroke-width="1"/><circle cx="0" cy="-24.5" r="3.6" fill="${p.gold}"/><circle cx="0" cy="-24.5" r="1.9" fill="#b3122e"/><circle cx="0" cy="-19.6" r="1.3" fill="#fffaf0"/>
      <circle cx="5.6" cy="10.4" r="7" fill="none" stroke="${p.gold}" stroke-width="1.2"/><circle cx="12" cy="7.6" r="1.1" fill="#fffaf0"/><circle cx="8.6" cy="16.6" r="1.1" fill="#b3122e"/>
      <path d="M12.4 6.4 C18 2 22 -2 25 -9" stroke="${p.gold}" stroke-width="0.7" fill="none"/>
      ${[-1, 1].map((s) => `<g transform="translate(${s * 23} 4)"><circle r="2" fill="${p.gold}"/><path d="M-5 12 C-5 4 5 4 5 12Z" fill="${p.gold}"/>${beadArc(0, 12, 5.5, 1, 6, 0.9, '#fffaf0', 0, 1)}</g>`).join('')}`;
  }

  function veilBack(p) {
    return `<path d="M-36 -12 C-40 -58 40 -58 36 -12 C46 40 62 220 92 470 L-92 470 C-62 220 -46 40 -36 -12Z" fill="${p.veil}" opacity="${p.veilOp || 0.78}"/>
      <path d="M-36 -12 C-40 -58 40 -58 36 -12 C46 40 62 220 92 470 L-92 470 C-62 220 -46 40 -36 -12Z" fill="url(#buttiSmall)" opacity="0.7"/>
      <path d="M-92 470 C-62 220 -46 40 -36 -12" stroke="${p.gold}" stroke-width="3" fill="none"/><path d="M92 470 C62 220 46 40 36 -12" stroke="${p.gold}" stroke-width="3" fill="none"/>`;
  }

  function brideFront(p) {
    let bangles = '';
    for (let i = 0; i < 9; i++) bangles += `<rect x="41" y="${186 + i * 4.2}" width="19" height="3.6" rx="1.6" fill="${i % 3 === 2 ? '#f3e7cf' : '#b5122c'}"/>`;
    let bangles2 = '';
    for (let i = 0; i < 9; i++) bangles2 += `<rect x="-11" y="${-4.5 + i * 4.2 - 20}" width="18" height="3.6" rx="1.6" fill="${i % 3 === 2 ? '#f3e7cf' : '#b5122c'}"/>`;
    const kaleere = `<g fill="${p.gold}">${[45, 50, 56].map((x, i) => `<path d="M${x} 226 L${x - 3} ${240 + i * 5} L${x + 3} ${240 + i * 5}Z"/><circle cx="${x}" cy="${242 + i * 5}" r="2.2"/>`).join('')}</g>`;
    let haar = '';
    for (let i = 0; i <= 20; i++) { const a = Math.PI * i / 20; haar += `<circle cx="${f(-15 * Math.cos(a))}" cy="${f(50 + 56 * Math.sin(a))}" r="1.9" fill="${i % 2 ? p.gold : '#fff6e2'}"/>`; }
    const lehenga = 'M-32 150 L32 150 C60 250 100 380 132 468 C60 480 -60 480 -132 468 C-100 380 -60 250 -32 150Z';
    const garland = p.garland ? garlandFront(0, 48, 28, 120) : '';
    return `<g>
      ${veilBack(p)}
      <path d="M-11 22 L-11 52 L11 52 L11 22Z" fill="${p.skinShade}"/>
      <path d="${lehenga}" fill="${p.lehenga}"/>
      <path d="${lehenga}" fill="url(#butti)" opacity="0.8"/>
      ${p.shade3d ? `<path d="${lehenga}" fill="url(#skirt3d)"/>` : `<path d="M0 150 C30 260 80 390 132 468 C60 480 20 480 0 478Z" fill="${p.lehengaShade}" opacity="0.45"/>`}
      <g stroke="${p.gold}" stroke-width="0.8" opacity="0.35">${[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => `<line x1="${i * 7}" y1="152" x2="${i * 29}" y2="472"/>`).join('')}</g>
      <path d="M-122 440 C-60 452 60 452 122 440 L132 468 C60 480 -60 480 -132 468Z" fill="${p.gold}" opacity="0.9"/>
      <path d="M-118 446 C-60 457 60 457 118 446 L124 462 C60 472 -60 472 -124 462Z" fill="url(#zari)"/>
      <path d="M-100 380 C-50 390 50 390 100 380 L104 392 C50 402 -50 402 -104 392Z" fill="${p.gold}" opacity="0.75"/>
      <path d="M-33 148 L33 148 L34 160 L-34 160Z" fill="${p.gold}"/><path d="M-33 151 L33 151 L33 157 L-33 157Z" fill="url(#zari)"/>
      <path d="M-30 136 L30 136 L32 150 L-32 150Z" fill="${p.skinShade}"/>
      <path d="M38 58 C50 64 56 110 58 160 L61 226 L41 228 L42 160Z" fill="${p.skin}"/>
      ${bangles}${kaleere}
      <ellipse cx="51" cy="236" rx="8.5" ry="11" fill="${p.skin}"/><path d="M47 232 q4 3 8 0 M47 238 q4 3 8 0" stroke="${p.mehndi || '#8a3b1a'}" stroke-width="0.7" fill="none"/>
      <path d="M-38 58 C-50 64 -56 110 -57 158 L-76 218 L-62 226 L-43 160Z" fill="${p.skin}"/>
      ${[0,1,2,3,4,5,6,7].map((i)=>`<rect x="-10" y="-1.8" width="20" height="3.6" rx="1.6" transform="translate(${f(-60-i*1.9)} ${f(186+i*4.1)}) rotate(18)" fill="${i % 3 === 2 ? '#f3e7cf' : '#b5122c'}"/>`).join('')}
      <path d="M-34 52 C-20 47 20 47 34 52 L40 72 L34 138 L-34 138 L-40 72Z" fill="${p.blouse}"/>
      <path d="M-34 52 C-20 47 20 47 34 52 L40 72 L34 138 L-34 138 L-40 72Z" fill="url(#zari)" opacity="0.4"/>
      <path d="M-14 52 C-10 66 -4 70 0 64 C4 70 10 66 14 52Z" fill="${p.skin}"/>
      <path d="M-34 52 L-44 60 L-46 82 L-36 80Z" fill="${p.blouse}"/><path d="M34 52 L44 60 L46 82 L36 80Z" fill="${p.blouse}"/>
      <path d="M-46 80 L-36 78" stroke="${p.gold}" stroke-width="2"/><path d="M46 80 L36 78" stroke="${p.gold}" stroke-width="2"/>
      <path d="M-36 132 L36 132 L35 139 L-35 139Z" fill="${p.gold}"/>
      <path d="M-14 47 C-8 56 8 56 14 47" stroke="${p.gold}" stroke-width="4" fill="none"/>${beadArc(0, 49, 13, 6, 10, 1.3, '#c8102e', 0.15, 0.85)}
      ${haar}<path d="M-5 104 L5 104 L0 116Z" fill="${p.gold}"/><circle cx="0" cy="108" r="2.6" fill="#0f7a4a"/>
      <path d="M32 56 C24 110 -6 150 -44 168 L-40 198 C4 176 36 130 44 66Z" fill="${p.veil}" opacity="0.6"/>
      <path d="M32 56 C24 110 -6 150 -44 168 M44 66 C36 130 4 176 -40 198" stroke="${p.gold}" stroke-width="2.4" fill="none"/>
      ${garland}
      <ellipse cx="-70" cy="228" rx="9" ry="9" fill="${p.skin}"/>
      <g>${brideHeadFront(p)}</g>
      <path d="M-35 -2 C-38 -54 38 -54 35 -2" stroke="${p.gold}" stroke-width="3.2" fill="none"/>
      <path d="M-34 -6 C-37 -52 37 -52 34 -6 L30 -10 C32 -46 -32 -46 -30 -10Z" fill="${p.veil}" opacity="0.85"/>
    </g>`;
  }

  // Thick marigold-and-rose varmala hanging from the neck
  function garlandFront(cx, cy, rx, depth) {
    let s = '';
    const n = 26;
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = Math.PI * t;
      const x = cx - rx * Math.cos(a) * (1 + 0.4 * Math.sin(a)), y = cy + depth * Math.sin(a);
      s += i % 4 === 2 ? `<circle cx="${f(x)}" cy="${f(y)}" r="6" fill="#c4153a"/><circle cx="${f(x)}" cy="${f(y)}" r="3" fill="#8e0b27"/>` : marigold(x, y, 6.4, i % 2 ? '#f6a21c' : '#fff3df', i % 2 ? '#ffd24a' : '#ffffff', false);
    }
    s += `<path d="M${cx - 5} ${cy + depth + 4} L${cx} ${cy + depth + 30} L${cx + 5} ${cy + depth + 4}Z" fill="#e9b84a"/><circle cx="${cx}" cy="${cy + depth + 32}" r="3" fill="#c4153a"/>`;
    return s;
  }

  // ---------- PROFILE FIGURES (miniature-painting convention; face right) ----------
  const HEAD_P = 'M4 -42 C14 -40 19 -30 19 -17 C19 -12 17 -9 19 -5 L27.5 5 C29 7.5 26 9.5 22 9.5 C23.5 11.5 23 13.5 20.5 14.5 C22 16 22 18 20 19 C21 21 21.5 24 18.5 26 C19 30 17 34 10 36 C2 38 -6 35 -10 30 C-20 28 -30 18 -32 0 C-34 -22 -20 -42 4 -42Z';

  function profileHead(p, who, mode) {
    const line = mode === 'line';
    const stroke = line ? `fill="none" stroke="${p.line}" stroke-width="${p.lw || 1.3}" stroke-linecap="round" stroke-linejoin="round"` : '';
    const eye = p.eyeClosed
      ? `<path d="M5 -9 Q11 -5 17 -9" ${line ? stroke : `stroke="${p.ink || '#1b0d06'}" stroke-width="1.5" fill="none" stroke-linecap="round"`}/>`
      : `<path d="M3 -10 Q10 -16 17.5 -10 Q10 -6.5 3 -10Z" fill="#fbf6ee" stroke="${p.ink || '#1b0d06'}" stroke-width="1.2"/><circle cx="12.5" cy="-10.3" r="2.3" fill="#1b0d06"/><path d="M17.5 -10 L22 -12" stroke="${p.ink || '#1b0d06'}" stroke-width="1.2"/>`;
    const brow = `<path d="M3 -16.5 Q11 -21 18 -16" ${line ? stroke : `stroke="${p.hair}" stroke-width="2" fill="none" stroke-linecap="round"`}/>`;
    if (who === 'groom') {
      const turbanFill = line ? stroke : `fill="${p.safa}"`;
      return `
        ${line ? '' : `<path d="M-30 -8 C-44 10 -48 40 -40 76 L-30 74 C-36 46 -32 18 -22 0Z" fill="${p.safaShade}"/>`}
        <path d="${HEAD_P}" ${line ? stroke : `fill="${p.skin}"`}/>
        ${line ? '' : `<path d="M-32 0 C-30 18 -20 28 -10 30 L-4 22 C-14 18 -20 10 -22 -2Z" fill="${p.hair}"/>`}
        ${p.beard && !line ? `<path d="M-6 6 C-4 18 2 26 10 30 C14 31 18 28 18.5 26 C21 24 20 21 20 19 L14 18 C10 22 6 16 2 8Z" fill="${p.hair}"/><path d="M14 13.5 C17 12 20 12.5 22.5 13.5 C20 15 17 15.4 14 15Z" fill="${p.hair}"/>` : ''}
        ${p.beard && line ? `<path d="M-6 8 C-2 20 6 28 14 30" ${stroke}/>` : ''}
        <ellipse cx="-8" cy="-2" rx="5" ry="8" ${line ? stroke : `fill="${p.skinShade}"`}/>
        ${eye}${brow}
        <path d="M-36 -8 C-42 -40 -12 -62 14 -50 C22 -46 25 -36 21 -27 L19 -21 C0 -27 -20 -22 -35 -4Z" ${turbanFill}/>
        ${line ? `<path d="M-30 -20 C-14 -34 4 -40 20 -34" ${stroke}/>` : `<g stroke="${p.safaShade}" stroke-width="2" fill="none" opacity="0.9"><path d="M-33 -14 C-16 -30 4 -36 21 -30"/><path d="M-34 -26 C-18 -42 2 -48 18 -42"/><path d="M-28 -38 C-14 -50 0 -53 10 -51"/></g><path d="M-36 -8 C-42 -40 -12 -62 14 -50 C22 -46 25 -36 21 -27 L19 -21 C0 -27 -20 -22 -35 -4Z" fill="url(#bandhani)" opacity="0.5"/>`}
        ${line ? '' : `<path d="M14 -46 C20 -64 16 -78 30 -92 C26 -74 30 -60 20 -44Z" fill="#fff8e6" stroke="${p.gold}" stroke-width="0.8"/>`}
        <circle cx="16" cy="-42" r="${line ? 3 : 4.5}" ${line ? stroke : `fill="${p.gold}"`}/>${line ? '' : `<circle cx="16" cy="-42" r="2" fill="#b3122e"/>${beadArc(16, -40, 6, 5, 5, 1, '#fffaf0', 0.1, 0.9)}`}
        ${p.sunglasses ? `<path d="M2 -14 L22 -14 C22 -6 16 -4 10 -5 C4 -6 2 -9 2 -14Z" fill="#1d1a19"/><path d="M4 -12 L14 -12" stroke="#7fa7b8" stroke-width="1.4" opacity="0.8"/><path d="M2 -13 L-8 -10" stroke="#1d1a19" stroke-width="1.6"/>` : ''}
        ${!line ? `<path d="M18.6 13.8 Q20.5 15 21 14.2" stroke="#7a2a20" stroke-width="1" fill="none"/>` : ''}`;
    }
    // bride
    return `
      ${line ? '' : `<circle cx="-30" cy="4" r="14" fill="${p.hair}"/>${beadArc(-30, 4, 14, 14, 12, 1.4, '#fff8e8', 0.55, 1.45)}`}
      ${line ? `<path d="M-36 -2 C-44 6 -40 20 -28 20" ${stroke}/>` : ''}
      <path d="${HEAD_P}" ${line ? stroke : `fill="${p.skin}"`}/>
      ${line ? `<path d="M4 -42 C-14 -42 -26 -30 -30 -12" ${stroke}/>` : `<path d="M4 -42 C-20 -42 -34 -24 -32 0 C-31 10 -26 18 -18 24 L-12 12 C-18 4 -16 -8 -10 -18 C-4 -26 4 -30 14 -32 C12 -38 8 -41 4 -42Z" fill="${p.hair}"/>`}
      ${eye}${brow}
      ${line ? '' : `<circle cx="14" cy="-24" r="1.8" fill="#c8102e"/><path d="M-2 -42 L10 -34" stroke="${p.gold}" stroke-width="1.2"/><circle cx="12" cy="-32" r="3.4" fill="${p.gold}"/><circle cx="12" cy="-32" r="1.6" fill="#b3122e"/>`}
      <circle cx="21" cy="11" r="${line ? 6 : 6.5}" fill="none" stroke="${line ? p.line : p.gold}" stroke-width="${line ? p.lw || 1.3 : 1.2}"/>${line ? '' : `<circle cx="27" cy="12" r="1" fill="#fffaf0"/><path d="M15 8 C6 4 -2 2 -6 -2" stroke="${p.gold}" stroke-width="0.7" fill="none"/>`}
      ${line ? '' : `<path d="M18.6 13.8 Q20.5 15 21 14.2" stroke="#9e1d2c" stroke-width="1.4" fill="none"/>`}
      ${line ? `<path d="M16 -38 C0 -58 -42 -52 -48 -10" ${stroke}/>` : `<g transform="translate(-8 4)"><circle r="2" fill="${p.gold}"/><path d="M-5 13 C-5 4 5 4 5 13Z" fill="${p.gold}"/></g>`}`;
  }

  // Standing miniature-style figure (facing right). Returns {back, front} so veils can sit behind.
  function groomProfileStanding(p) {
    let pearls = '';
    for (let i = 0; i <= 18; i++) { const t = i / 18; pearls += `<circle cx="${f(-10 + 26 * t + 4 * Math.sin(t * Math.PI))}" cy="${f(50 + 70 * Math.sin(t * Math.PI))}" r="1.8" fill="#fff6e2"/>`; }
    return `<g>
      <path d="M-24 132 C-40 170 -56 206 -66 236" stroke="#3b2a1a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-30 128 L-18 142" stroke="${p.gold}" stroke-width="5"/>
      <path d="M-14 330 L-12 392 L4 392 L2 330Z" fill="${p.pants}"/><path d="M6 330 L14 392 L28 392 L18 330Z" fill="${p.pants}"/>
      <path d="M10 390 C28 386 40 391 50 383 C48 397 32 401 8 399Z" fill="${p.shoe}"/><path d="M-12 390 C4 386 14 390 22 384 C20 397 6 400 -14 399Z" fill="${p.shoe}" opacity="0.85"/>
      <path d="M-8 26 L8 28 L10 54 L-12 54Z" fill="${p.skinShade}"/>
      <path d="M-22 128 C-50 200 -80 280 -78 332 C-20 344 50 344 74 332 C68 280 42 200 16 128Z" fill="${p.jama}" opacity="${p.jamaOp || 1}"/>
      <g stroke="${p.jamaShade}" stroke-width="1.4" fill="none" opacity="0.7">${[-50, -34, -18, -2, 14, 30, 46].map((x, i) => `<path d="M${-6 + i * 3} 134 C${x * 0.5} 220 ${x} 280 ${x * 1.2} 336"/>`).join('')}</g>
      <path d="M-78 322 C-20 334 50 334 74 322 L74 334 C50 346 -20 346 -78 334Z" fill="${p.gold}"/>
      <path d="M-22 52 C-6 48 10 50 20 56 C26 80 22 110 16 130 L-22 130 C-28 100 -28 70 -22 52Z" fill="${p.jama}"/>
      <path d="M18 58 C4 74 -8 96 -12 128" stroke="${p.gold}" stroke-width="2" fill="none"/>
      <path d="M-24 118 L18 118 L18 134 L-24 134Z" fill="${p.patka}"/><path d="M-24 118 L18 118 L18 134 L-24 134Z" fill="url(#zari)" opacity="0.8"/>
      <path d="M6 132 L18 300 L32 298 L18 132Z" fill="${p.patka}"/><path d="M6 132 L18 300 L32 298 L18 132Z" fill="url(#zari)" opacity="0.6"/><path d="M17 300 L33 298 L34 306 L18 308Z" fill="${p.gold}"/>
      ${pearls}
      <path d="M-2 60 C6 80 12 100 16 118 L28 116 C22 96 16 74 10 58Z" fill="${p.jama}"/>
      <path d="M16 118 C26 112 38 108 50 104 L52 114 C40 118 30 122 22 126Z" fill="${p.jama}"/>
      <rect x="46" y="102" width="6" height="13" fill="${p.gold}" transform="rotate(-18 49 108)"/>
      <ellipse cx="58" cy="106" rx="7" ry="5.5" fill="${p.skin}"/>
      ${p.hold === 'lotus' ? `<g transform="translate(66 96)"><path d="M0 0 C-6 -10 -2 -18 0 -22 C2 -18 6 -10 0 0Z" fill="#f2a3b4"/><path d="M0 0 C-12 -6 -14 -14 -12 -18 C-6 -14 -2 -8 0 0Z" fill="#e98aa0"/><path d="M0 0 C12 -6 14 -14 12 -18 C6 -14 2 -8 0 0Z" fill="#e98aa0"/><path d="M0 0 L-6 10" stroke="#5c7a2e" stroke-width="1.6"/></g>` : ''}
      <g>${profileHead(p, 'groom')}</g>
    </g>`;
  }

  function brideProfileStanding(p) {
    let bangles = '';
    for (let i = 0; i < 7; i++) bangles += `<rect x="${30 + i * 3}" y="${96 + i * -1.2}" width="3" height="12" rx="1.2" transform="rotate(-20 ${30 + i * 3} 102)" fill="${i % 3 === 2 ? '#f3e7cf' : '#b5122c'}"/>`;
    const odhni = 'M16 -38 C0 -58 -42 -52 -48 -10 C-56 60 -82 200 -112 398 L-60 398 C-40 250 -20 160 22 142 L22 62 C6 42 -8 22 -12 0 C-10 -22 2 -34 16 -38Z';
    return `<g>
      <path d="${odhni}" fill="${p.odhni}" opacity="0.9"/><path d="${odhni}" fill="url(#buttiSmall)"/>
      <path d="M-48 -10 C-56 60 -82 200 -112 398" stroke="${p.gold}" stroke-width="4" fill="none"/>
      <path d="M-8 26 L8 28 L10 54 L-12 54Z" fill="${p.skinShade}"/>
      <path d="M-18 140 C-60 230 -96 330 -100 394 C-30 406 60 406 96 394 C80 320 50 230 20 140Z" fill="${p.ghagra}"/>
      <path d="M-18 140 C-60 230 -96 330 -100 394 C-30 406 60 406 96 394 C80 320 50 230 20 140Z" fill="url(#butti)"/>
      <path d="M0 140 C30 240 70 330 96 394 C60 404 30 405 10 405Z" fill="${p.ghagraShade}" opacity="0.4"/>
      <path d="M-100 380 C-30 392 60 392 96 380 L96 394 C60 406 -30 406 -100 394Z" fill="${p.gold}"/><path d="M-98 383 C-30 395 60 395 95 383 L95 391 C60 403 -30 403 -98 391Z" fill="url(#zari)"/>
      <path d="M-84 330 C-30 340 50 340 82 330 L84 338 C50 348 -30 348 -86 338Z" fill="${p.gold}" opacity="0.8"/>
      <path d="M-18 56 C-6 50 10 52 18 60 C24 90 22 120 20 142 L-18 142 C-24 110 -24 80 -18 56Z" fill="${p.choli}"/>
      <path d="M-18 56 C-6 50 10 52 18 60 C24 90 22 120 20 142 L-18 142 C-24 110 -24 80 -18 56Z" fill="url(#zari)" opacity="0.4"/>
      <path d="M-2 52 C6 56 10 60 12 66" stroke="${p.gold}" stroke-width="3" fill="none"/>${beadArc(4, 52, 10, 20, 9, 1.5, p.gold, 0.25, 0.75)}
      <path d="M-4 62 C4 82 10 100 14 112 L26 110 C20 92 14 72 8 58Z" fill="${p.choli}"/>
      <path d="M14 112 C24 106 36 100 48 96 L50 106 C38 110 28 116 20 120Z" fill="${p.skin}"/>${bangles}
      <ellipse cx="54" cy="98" rx="6.5" ry="5" fill="${p.skin}"/><path d="M50 96 q3 2 6 0" stroke="#8a3b1a" stroke-width="0.6" fill="none"/>
      <path d="M22 62 C30 90 26 120 22 142 L18 142 C10 110 0 70 -8 40Z" fill="${p.odhni}" opacity="0.55"/>
      <path d="M22 142 C26 120 30 90 22 62" stroke="${p.gold}" stroke-width="2.4" fill="none"/>
      <g>${profileHead(p, 'bride')}</g>
      <path d="M16 -38 C0 -58 -42 -52 -48 -10" stroke="${p.gold}" stroke-width="3" fill="none"/>
      <path d="M16 -38 C0 -58 -42 -52 -48 -10 L-42 -10 C-38 -44 -2 -50 14 -34Z" fill="${p.odhni}"/>
    </g>`;
  }

  // Vintage scooter, side view facing right
  function scooter(c) {
    const wheel = (x) => `<g transform="translate(${x} 0)"><circle r="31" fill="#1f1b1a"/><circle r="22" fill="#3a3533"/><circle r="15" fill="${c.chrome}"/><circle r="15" fill="url(#chromeG)"/>${[0, 60, 120].map((a) => `<rect x="-1" y="-14" width="2" height="28" fill="#8d8a86" transform="rotate(${a})"/>`).join('')}<circle r="4" fill="#5a5552"/></g>`;
    return `<g>
      <ellipse cx="0" cy="34" rx="170" ry="9" fill="#000" opacity="0.22"/>
      ${wheel(-108)}${wheel(108)}
      <path d="M-160 -14 C-162 -78 -86 -104 -20 -76 L36 -40 L40 -6 L-152 -6Z" fill="${c.body}"/>
      <path d="M-160 -14 C-162 -78 -86 -104 -20 -76 L-10 -70 C-70 -92 -140 -74 -146 -16Z" fill="#fff" opacity="0.28"/>
      <path d="M-150 -44 C-120 -50 -80 -50 -40 -44" stroke="${c.chrome}" stroke-width="2.4" fill="none"/>
      <path d="M-140 -6 L-152 -6 C-152 -28 -138 -40 -110 -40 C-80 -40 -70 -24 -70 -6Z" fill="${c.bodyShade}"/>
      <path d="M-6 -20 L92 -20 L96 -6 L-8 -6Z" fill="#2b2522"/>
      <path d="M72 -10 C80 -70 98 -136 108 -164 L126 -158 C116 -122 104 -64 102 -10Z" fill="${c.body}"/>
      <path d="M78 -16 C84 -70 100 -130 110 -158 L114 -156 C104 -126 90 -70 86 -16Z" fill="#fff" opacity="0.3"/>
      <path d="M80 -2 C80 -36 136 -36 136 -2Z" fill="${c.body}"/>
      <path d="M108 -164 L112 -190" stroke="#4a4442" stroke-width="7"/>
      <path d="M86 -192 L128 -188" stroke="${c.chrome}" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="128" cy="-178" rx="14" ry="13" fill="${c.chrome}"/><ellipse cx="132" cy="-178" rx="9" ry="10" fill="#fff6c8"/>
      <circle cx="150" cy="-176" r="0" fill="none"/>
      <path d="M-112 -94 C-82 -106 -12 -102 10 -86 L6 -74 L-114 -80Z" fill="#5a3320"/><path d="M-110 -92 C-80 -102 -16 -98 6 -84" stroke="#8a5a3a" stroke-width="2" fill="none"/>
      <path d="M-170 -66 L-150 -70 L-148 -52 L-168 -50Z" fill="${c.chrome}"/>
    </g>`;
  }

  g.Art = { reseed, rnd, f, linear, radial, filters, patterns, marigold, strand, petal, petals, bokeh, leaf, paisley, beadArc,
    groomFront, brideFront, groomHeadFront, brideHeadFront, garlandFront, profileHead, groomProfileStanding, brideProfileStanding, scooter, HEAD_P };
})(typeof window !== 'undefined' ? window : globalThis);
