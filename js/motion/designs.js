/* The 12 InviteX premium animated designs ("house" designs) for the Motion Engine.
 * Every design has its own artwork (drawn here as SVG from the palette), its own
 * opening scene, ambient effect and section reveal. Ids match the earlier motion
 * collection so invitations already saved with these designs keep working.
 * Marketplace designers will use the same fields, sending SVG text with
 * {{accent}} colour tokens instead of functions (see docs/PREMIUM_ENGINE.md). */
(function () {
  'use strict';
  if (!window.IXMotion) return;
  const X = 'xmlns="http://www.w3.org/2000/svg" aria-hidden="true"';
  const svg = (vb, inner, par = '') => `<svg viewBox="${vb}" ${par ? `preserveAspectRatio="${par}" ` : ''}${X}>${inner}</svg>`;
  const g = (p) => p.gold || p.accent;
  const R = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const leaf = (x, y, len, rot, c, w = 0.32) => `<path transform="translate(${x} ${y}) rotate(${rot})" d="M0 0 Q ${len * 0.45} ${-len * w} ${len} 0 Q ${len * 0.45} ${len * w} 0 0Z" fill="${c}"/>`;
  const petalRose = (x, y, r, a, b) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="${a}"/>${R(6, (i) => `<ellipse rx="${r * 0.55}" ry="${r * 0.9}" fill="${b}" opacity=".5" transform="rotate(${i * 60}) translate(0 ${-r * 0.45})"/>`)}<path d="M${-r * 0.5} 0 a${r * 0.5} ${r * 0.5} 0 1 1 ${r} 0 a${r * 0.34} ${r * 0.34} 0 1 1 ${-r * 0.68} 0 a${r * 0.18} ${r * 0.18} 0 1 1 ${r * 0.36} 0" fill="none" stroke="${b}" stroke-width="${r * 0.11}"/></g>`;
  const star5 = (x, y, r, c) => { let d = ''; for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, a = (Math.PI / 5) * i - Math.PI / 2; d += (i ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(1) + ' ' + (y + rr * Math.sin(a)).toFixed(1); } return `<path d="${d}Z" fill="${c}"/>`; };
  const marigold = (x, y, r) => `<g transform="translate(${x} ${y})">${R(12, (i) => `<ellipse rx="${r * 0.35}" ry="${r * 0.7}" fill="${i % 2 ? '#f59f00' : '#fab005'}" transform="rotate(${i * 30}) translate(0 ${-r * 0.45})"/>`)}<circle r="${r * 0.4}" fill="#e8590c"/></g>`;
  const divLine = (c, mid) => svg('0 0 200 24', `<path d="M0 12 H74 M126 12 H200" stroke="${c}" stroke-width="1"/>${mid}`);

  const D = [];

  /* 1 ─ Vintage Rose Envelope */
  D.push({
    id: 'rose-envelope', name: 'Vintage Rose Envelope', style: 'Vintage romantic', styles: ['vintage', 'floral', 'luxury'],
    occasions: ['engagement', 'wedding', 'anniversary', 'reception'],
    tags: 'vintage rose roses envelope wax seal letter blush pink romantic lace cream engagement love',
    description: 'A rose-sealed envelope opens and the letter rises out, with rose petals falling.',
    fonts: { script: 'Parisienne', head: 'Cormorant Garamond', body: 'Lato' },
    palettes: [
      { name: 'Blush & Rose Gold', bg: '#fbefea', bg2: '#f2d6d0', text: '#5a2830', muted: '#8f6367', accent: '#a8505e', accent2: '#d9a3a0', gold: '#b88a5a', onAccent: '#fff' },
      { name: 'Antique Cream', bg: '#f7f0e1', bg2: '#eadcc0', text: '#4a3626', muted: '#7d6650', accent: '#8e3b46', accent2: '#c9a27a', gold: '#a88445', onAccent: '#fff' },
      { name: 'Midnight Rose', bg: '#2a1620', bg2: '#170b12', text: '#f8e6ea', muted: '#d2adb6', accent: '#e79aab', accent2: '#7a3446', gold: '#d9b779', onAccent: '#2a1620' },
    ],
    art: {
      hero: (p) => svg('0 0 400 220', `
        ${leaf(120, 170, 90, -160, '#6f7d4a')}${leaf(280, 170, 90, -20, '#6f7d4a')}${leaf(150, 150, 70, -120, '#55633a')}${leaf(250, 150, 70, -60, '#55633a')}
        ${leaf(200, 140, 60, -90, '#7d8c55')}${leaf(90, 190, 60, 170, '#55633a')}${leaf(310, 190, 60, 10, '#55633a')}
        ${petalRose(200, 160, 34, p.accent, '#fde8e6')}${petalRose(150, 180, 26, p.accent2, '#fff')}${petalRose(252, 182, 26, p.accent2, '#fff')}
        ${petalRose(110, 205, 18, p.accent, '#f6cfcc')}${petalRose(292, 206, 18, p.accent, '#f6cfcc')}
        <path d="M185 205 q-20 18 -46 14 M215 205 q20 18 46 14" stroke="${g(p)}" stroke-width="3" fill="none"/>
        ${R(9, (i) => `<circle cx="${60 + i * 35}" cy="${120 - (i % 2) * 14}" r="2.2" fill="${g(p)}" opacity=".7"/>`)}`, 'xMidYMax meet'),
      corner: (p) => svg('0 0 220 220', `
        <path d="M0 6 Q110 6 214 6 M6 0 Q6 110 6 214" stroke="${g(p)}" stroke-width="1.5" fill="none" stroke-dasharray="2 5"/>
        ${R(7, (i) => `<circle cx="${18 + i * 26}" cy="18" r="9" fill="none" stroke="${p.accent2}" stroke-width="1.2"/><circle cx="18" cy="${18 + i * 26}" r="9" fill="none" stroke="${p.accent2}" stroke-width="1.2"/>`)}
        ${leaf(40, 40, 60, 25, '#6f7d4a')}${leaf(40, 40, 50, 65, '#55633a')}${petalRose(44, 44, 20, p.accent, '#fde8e6')}${petalRose(84, 28, 12, p.accent2, '#fff')}${petalRose(28, 84, 12, p.accent2, '#fff')}`),
      divider: (p) => divLine(g(p), `<path d="M100 12 q-14 -12 -24 0 q10 12 24 0 q14 -12 24 0 q-10 12 -24 0" fill="${p.accent2}"/><circle cx="100" cy="12" r="3.2" fill="${p.accent}"/>`),
    },
    opener: { scene: 'envelope' }, ambient: { kind: 'petals', density: 14, colors: ['accent', 'accent2'] }, reveal: 'bloom', heroPlace: 'bottom',
  });

  /* 2 ─ Royal Palace Gold */
  D.push({
    id: 'palace-gold', name: 'Royal Palace Gold', style: 'Royal heritage', styles: ['royal', 'traditional', 'luxury'],
    occasions: ['wedding', 'reception', 'engagement', 'anniversary'],
    tags: 'royal palace rajasthani rajwada jharokha gold maroon domes regal grand heritage shaadi doors',
    description: 'Carved palace doors swing open in a burst of golden light over a palace skyline.',
    fonts: { script: 'Great Vibes', head: 'Cormorant Garamond', body: 'Cormorant Garamond' },
    palettes: [
      { name: 'Maroon & Gold', bg: '#3b0a16', bg2: '#22050c', text: '#f6e7cf', muted: '#d7b98f', accent: '#d4a557', accent2: '#6e1426', gold: '#e2b866', surface: 'rgba(255,240,220,0.06)', onAccent: '#2a0710' },
      { name: 'Royal Blue & Gold', bg: '#0f1d48', bg2: '#070f2a', text: '#f3ead6', muted: '#c4b796', accent: '#d8b25e', accent2: '#1d2f6e', gold: '#e6c06c', surface: 'rgba(255,240,220,0.06)', onAccent: '#0b1633' },
      { name: 'Ivory & Gold', bg: '#fbf4e6', bg2: '#efe0c2', text: '#4b1a1f', muted: '#86625a', accent: '#a5782f', accent2: '#7a1f2e', gold: '#b88a36', onAccent: '#fff' },
    ],
    art: {
      hero: (p) => { const c = g(p); const dome = (x, y, w) => `<path d="M${x - w} ${y} Q${x - w} ${y - w * 1.25} ${x} ${y - w * 1.6} Q${x + w} ${y - w * 1.25} ${x + w} ${y}Z" fill="${c}" opacity=".9"/><path d="M${x} ${y - w * 1.6} v-${w * 0.5}" stroke="${c}" stroke-width="2"/><circle cx="${x}" cy="${y - w * 2.15}" r="3" fill="${c}"/>`;
        return svg('0 0 400 240', `
        <rect x="40" y="150" width="320" height="90" fill="${c}" opacity=".22"/>
        ${dome(200, 112, 46)}<rect x="146" y="112" width="108" height="128" fill="${c}" opacity=".85"/>
        ${dome(96, 150, 24)}${dome(304, 150, 24)}${dome(40, 170, 16)}${dome(360, 170, 16)}
        <rect x="70" y="150" width="52" height="90" fill="${c}" opacity=".7"/><rect x="278" y="150" width="52" height="90" fill="${c}" opacity=".7"/>
        <rect x="26" y="170" width="28" height="70" fill="${c}" opacity=".55"/><rect x="346" y="170" width="28" height="70" fill="${c}" opacity=".55"/>
        ${R(3, (i) => `<path d="M${164 + i * 28} 240 V176 q12 -18 24 0 V240Z" fill="${p.bg}" opacity=".85"/>`)}
        ${R(2, (i) => `<path d="M${82 + i * 16} 240 V196 q6 -10 12 0 V240Z M${290 + i * 16} 240 V196 q6 -10 12 0 V240Z" fill="${p.bg}" opacity=".8"/>`)}
        ${R(9, (i) => `<path d="M${152 + i * 12} 140 q6 -8 12 0" stroke="${p.bg}" stroke-width="2" fill="none"/>`)}
        <path d="M200 46 v-22 l16 6 -16 6" fill="${p.accent2}" stroke="${c}"/>`, 'xMidYMax meet'); },
      corner: (p) => { const c = g(p); return svg('0 0 220 220', `
        <path d="M8 8 H140 Q100 30 96 70 Q60 74 40 100 Q30 60 8 140Z" fill="none" stroke="${c}" stroke-width="2"/>
        <path d="M20 20 H110 Q80 38 78 64 Q52 66 38 86 Q32 58 20 110Z" fill="${c}" opacity=".18"/>
        <path d="M60 30 c20 0 30 20 14 30 c-14 8 -24 -8 -12 -14" fill="none" stroke="${c}" stroke-width="1.6"/>
        <path d="M30 60 c0 20 20 30 30 14 c8 -14 -8 -24 -14 -12" fill="none" stroke="${c}" stroke-width="1.6"/>
        ${R(6, (i) => `<circle cx="${150 + i * 10}" cy="8" r="2.2" fill="${c}"/><circle cx="8" cy="${150 + i * 10}" r="2.2" fill="${c}"/>`)}`); },
      divider: (p) => divLine(g(p), `<path d="M100 2 L112 12 L100 22 L88 12Z" fill="none" stroke="${g(p)}" stroke-width="1.5"/><path d="M100 7 L105 12 L100 17 L95 12Z" fill="${g(p)}"/><circle cx="80" cy="12" r="2" fill="${g(p)}"/><circle cx="120" cy="12" r="2" fill="${g(p)}"/>`),
    },
    opener: { scene: 'palace-doors' }, ambient: { kind: 'sparkles', density: 16, colors: ['gold', 'accent'] }, reveal: 'rise', heroPlace: 'bottom',
  });

  /* 3 ─ Emerald Vows */
  D.push({
    id: 'emerald-vows', name: 'Emerald Vows', style: 'Peacock regal', styles: ['royal', 'traditional', 'luxury'],
    occasions: ['wedding', 'engagement', 'reception', 'festival'],
    tags: 'emerald green peacock feather royal scroll gold jade mehendi sangeet regal',
    description: 'A golden scroll unrolls under a dancing peacock, with fireflies glowing around.',
    fonts: { script: 'Allura', head: 'Playfair Display', body: 'Lora' },
    palettes: [
      { name: 'Emerald & Gold', bg: '#0e3a2f', bg2: '#06211a', text: '#f3ecd6', muted: '#c8bf98', accent: '#d8b464', accent2: '#1b6b58', gold: '#e3be6a', surface: 'rgba(255,240,220,0.06)', onAccent: '#0b2119' },
      { name: 'Jade & Blush', bg: '#eef5ef', bg2: '#d6e8dc', text: '#173a2f', muted: '#4f6b60', accent: '#13775f', accent2: '#d98b96', gold: '#b88a36', onAccent: '#fff' },
      { name: 'Peacock Night', bg: '#0b2236', bg2: '#04121f', text: '#eaf2f2', muted: '#a9c1c4', accent: '#3fbfa8', accent2: '#1f5d7a', gold: '#d8b464', surface: 'rgba(255,255,255,0.06)', onAccent: '#04121f' },
    ],
    art: {
      hero: (p) => { const c = g(p); const eye = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="10" ry="14" fill="${p.accent2}"/><ellipse rx="6.5" ry="9" fill="${c}"/><ellipse rx="3.4" ry="5" fill="#1b3f8f"/></g>`;
        return svg('0 0 300 220', `
        ${R(15, (i) => { const a = -150 + i * 8.5, r = Math.PI / 180 * a; const x = 150 + Math.cos(r) * 120, y = 200 + Math.sin(r) * 120; return `<path d="M150 200 L${x.toFixed(1)} ${y.toFixed(1)}" stroke="${p.accent2}" stroke-width="1.2" opacity=".8"/>${eye(x, y, 0.9)}`; })}
        ${R(11, (i) => { const a = -145 + i * 11, r = Math.PI / 180 * a; const x = 150 + Math.cos(r) * 78, y = 200 + Math.sin(r) * 78; return eye(x, y, 0.65); })}
        <path d="M150 200 q-14 -40 -2 -70 q6 -14 14 -10 q6 4 -2 12 q-8 30 4 68Z" fill="#1b4fa0"/>
        <path d="M158 122 l6 -12 l2 12 M162 120 l10 -6" stroke="${c}" stroke-width="1.6"/><circle cx="160" cy="126" r="1.6" fill="#fff"/>
        <path d="M156 130 l10 2 l-8 3Z" fill="${c}"/>`, 'xMidYMax meet'); },
      corner: (p) => { const c = g(p); return svg('0 0 220 220', `
        <path d="M10 10 Q90 60 170 170" stroke="${c}" stroke-width="2" fill="none"/>
        ${R(14, (i) => { const t = i / 14, x = 10 + t * 150, y = 10 + t * 150 + Math.sin(t * 3) * 6; return `<path d="M${x} ${y} l${-18 + i} ${8 + i * 0.6} M${x} ${y} l${8 + i * 0.6} ${-18 + i}" stroke="${p.accent2}" stroke-width="1.4"/>`; })}
        <ellipse cx="170" cy="170" rx="22" ry="30" transform="rotate(-45 170 170)" fill="${p.accent2}"/><ellipse cx="172" cy="172" rx="13" ry="18" transform="rotate(-45 172 172)" fill="${c}"/><ellipse cx="174" cy="174" rx="6" ry="9" transform="rotate(-45 174 174)" fill="#1b3f8f"/>`); },
      divider: (p) => divLine(g(p), `<ellipse cx="100" cy="12" rx="9" ry="6" fill="${p.accent2}"/><ellipse cx="100" cy="12" rx="5" ry="3.5" fill="${g(p)}"/><circle cx="100" cy="12" r="1.8" fill="#1b3f8f"/>`),
    },
    opener: { scene: 'scroll' }, ambient: { kind: 'fireflies', density: 14, colors: ['gold', 'accent'] }, reveal: 'slide', heroPlace: 'badge',
  });

  /* 4 ─ Lavender Love Letter */
  D.push({
    id: 'lavender-letter', name: 'Lavender Love Letter', style: 'Soft romantic', styles: ['floral', 'modern', 'vintage'],
    occasions: ['engagement', 'anniversary', 'wedding', 'birthday'],
    tags: 'lavender lilac purple love letter folded ribbon hearts soft pastel romantic modern sprigs',
    description: 'A ribbon slips off and a folded love letter opens, as little hearts float up.',
    fonts: { script: 'Dancing Script', head: 'Playfair Display', body: 'Lato' },
    palettes: [
      { name: 'Lavender', bg: '#f4f0fa', bg2: '#e1d7f1', text: '#3b2b5a', muted: '#75688e', accent: '#7c5cb5', accent2: '#c7b3e5', gold: '#c9a26b', onAccent: '#fff' },
      { name: 'Lilac Dusk', bg: '#2b2140', bg2: '#181127', text: '#f2eafc', muted: '#c4b6dd', accent: '#c6a8f0', accent2: '#5b4784', gold: '#e3c48c', onAccent: '#1d1530' },
      { name: 'Sage & Lilac', bg: '#f1f4ee', bg2: '#dee6d8', text: '#2f3a2c', muted: '#66725f', accent: '#7a5aa8', accent2: '#b9c9ad', gold: '#b9975b', onAccent: '#fff' },
    ],
    art: {
      hero: (p) => { const sprig = (x, rot, h) => `<g transform="translate(${x} 210) rotate(${rot})"><path d="M0 0 V-${h}" stroke="#6c7f58" stroke-width="2"/>${R(9, (i) => `<ellipse cx="${i % 2 ? 4 : -4}" cy="${-h + 8 + i * 9}" rx="4.2" ry="6.5" fill="${i % 3 ? p.accent : p.accent2}"/>`)}${leaf(0, -30, 26, -60, '#6c7f58', 0.22)}${leaf(0, -40, 26, -120, '#6c7f58', 0.22)}</g>`;
        return svg('0 0 300 230', `${sprig(130, -22, 150)}${sprig(150, -6, 170)}${sprig(168, 10, 160)}${sprig(186, 24, 140)}${sprig(116, -36, 120)}
        <path d="M120 196 Q150 186 190 196 L186 210 Q150 202 124 210Z" fill="${p.accent2}"/>
        <path d="M152 200 q-30 -20 -40 4 q20 10 40 -4 q30 -20 40 4 q-20 10 -40 -4" fill="${p.accent}"/><path d="M150 202 l-14 26 M154 202 l14 26" stroke="${p.accent}" stroke-width="4"/>`, 'xMidYMax meet'); },
      corner: (p) => svg('0 0 220 220', `<path d="M6 120 Q30 50 110 8" stroke="#6c7f58" stroke-width="2" fill="none"/>${R(10, (i) => { const t = i / 10, x = 6 + t * 100 + 10, y = 120 - t * 110; return `<ellipse cx="${x}" cy="${y}" rx="4" ry="6.5" transform="rotate(${50 - t * 30} ${x} ${y})" fill="${i % 3 ? p.accent : p.accent2}"/>`; })}
        <path d="M150 40 c-6 -10 -20 -4 -14 8 l14 14 l14 -14 c6 -12 -8 -18 -14 -8Z" fill="${p.accent2}"/><path d="M40 160 c-4 -7 -14 -3 -10 5 l10 10 l10 -10 c4 -8 -6 -12 -10 -5Z" fill="${p.accent}" opacity=".7"/>`),
      divider: (p) => divLine(p.accent, `<path d="M100 20 l-9 -9 c-4 -5 1 -11 6 -8 l3 3 l3 -3 c5 -3 10 3 6 8Z" fill="${p.accent}"/>`),
    },
    opener: { scene: 'trifold' }, ambient: { kind: 'hearts', density: 12, colors: ['accent', 'accent2'] }, reveal: 'fade', heroPlace: 'bottom',
  });

  /* 5 ─ Ivory Heirloom */
  D.push({
    id: 'ivory-heirloom', name: 'Ivory Heirloom', style: 'Timeless luxury', styles: ['luxury', 'minimal', 'vintage', 'calligraphy'],
    occasions: ['wedding', 'anniversary', 'reception', 'farewell', 'engagement'],
    tags: 'ivory cream gold foil filigree frame monogram heirloom classic timeless elegant minimal luxury champagne',
    description: 'A gold-foil frame draws itself around your monogram, then a soft shine passes over.',
    fonts: { script: 'Great Vibes', head: 'Cormorant Garamond', body: 'Lora' },
    palettes: [
      { name: 'Ivory & Gold', bg: '#fbf7ee', bg2: '#f0e5cc', text: '#3d3120', muted: '#7d6c4f', accent: '#a9852f', accent2: '#e4d4ad', gold: '#b38c35', onAccent: '#fff' },
      { name: 'Champagne', bg: '#f6ede2', bg2: '#e8d6c0', text: '#3e2c22', muted: '#806a5a', accent: '#9a6f3f', accent2: '#dcc3a3', gold: '#b28b52', onAccent: '#fff' },
      { name: 'Black & Gold', bg: '#141310', bg2: '#060605', text: '#f3ead3', muted: '#bdb196', accent: '#d4b35f', accent2: '#3a342a', gold: '#dcbc6a', surface: 'rgba(255,240,200,0.06)', onAccent: '#141310' },
    ],
    art: {
      hero: (p) => { const c = g(p); return svg('-150 -150 300 300', `
        <circle r="120" fill="none" stroke="${c}" stroke-width="1.2"/><circle r="108" fill="none" stroke="${c}" stroke-width=".8" stroke-dasharray="3 4"/>
        ${R(16, (i) => `<g transform="rotate(${i * 22.5})"><path d="M0 -120 c10 -14 26 -14 30 -2 c-10 -4 -18 2 -18 10" fill="none" stroke="${c}" stroke-width="1.3"/><path d="M0 -120 c-10 -14 -26 -14 -30 -2 c10 -4 18 2 18 10" fill="none" stroke="${c}" stroke-width="1.3"/><circle cy="-134" r="2.4" fill="${c}"/></g>`)}
        ${R(8, (i) => `<path transform="rotate(${i * 45})" d="M0 -60 Q14 -80 0 -100 Q-14 -80 0 -60Z" fill="${c}" opacity=".35"/>`)}`); },
      corner: (p) => { const c = g(p); return svg('0 0 220 220', `
        <path d="M10 10 H120 M10 10 V120" stroke="${c}" stroke-width="1.4"/><path d="M18 18 H90 M18 18 V90" stroke="${c}" stroke-width=".8"/>
        <path d="M10 10 c40 0 50 30 30 40 c-14 6 -22 -8 -12 -14 c8 -4 12 4 8 8" fill="none" stroke="${c}" stroke-width="1.5"/>
        <path d="M10 10 c0 40 30 50 40 30 c6 -14 -8 -22 -14 -12 c-4 8 4 12 8 8" fill="none" stroke="${c}" stroke-width="1.5"/>
        <path d="M120 10 c10 0 16 6 16 12 M10 120 c0 10 6 16 12 16" stroke="${c}" stroke-width="1.2" fill="none"/><circle cx="46" cy="46" r="3" fill="${c}"/>`); },
      divider: (p) => divLine(g(p), `<path d="M78 12 c10 -10 18 -10 22 0 c4 -10 12 -10 22 0 c-10 10 -18 10 -22 0 c-4 10 -12 10 -22 0Z" fill="none" stroke="${g(p)}" stroke-width="1.2"/><circle cx="100" cy="12" r="2.4" fill="${g(p)}"/>`),
    },
    opener: { scene: 'foil-frame' }, ambient: { kind: 'shimmer', density: 10, colors: ['gold'] }, reveal: 'ink', heroPlace: 'center',
  });

  /* 6 ─ Midnight Gala */
  D.push({
    id: 'midnight-gala', name: 'Midnight Gala', style: 'Glamorous night', styles: ['luxury', 'modern'],
    occasions: ['reception', 'anniversary', 'corporate', 'launch', 'school', 'farewell'],
    tags: 'midnight night gala black tie navy plum gold chandelier art deco stage curtain spotlight glamour party cocktail',
    description: 'Velvet stage curtains part under a spotlight, beneath a crystal chandelier and stars.',
    fonts: { script: 'Allura', head: 'Playfair Display', body: 'Lato' },
    palettes: [
      { name: 'Midnight & Gold', bg: '#0e1028', bg2: '#05060f', text: '#f4ecd8', muted: '#b9b29c', accent: '#d9b45f', accent2: '#5a1023', gold: '#e3c06e', surface: 'rgba(255,240,200,0.06)', onAccent: '#0e1028' },
      { name: 'Plum Noir', bg: '#25122b', bg2: '#110713', text: '#f6e9f3', muted: '#c6a9bd', accent: '#e6b8d9', accent2: '#4a1a4e', gold: '#d9b779', surface: 'rgba(255,230,240,0.06)', onAccent: '#25122b' },
      { name: 'Emerald Noir', bg: '#0b1f1b', bg2: '#030c0a', text: '#eef3ea', muted: '#a8b8a8', accent: '#cfb062', accent2: '#0f4a3c', gold: '#d8b464', surface: 'rgba(255,255,255,0.05)', onAccent: '#0b1f1b' },
    ],
    art: {
      hero: (p) => { const c = g(p); return svg('0 0 300 200', `
        <path d="M150 0 V40" stroke="${c}" stroke-width="2"/>
        <path d="M70 70 Q150 110 230 70" stroke="${c}" stroke-width="2.4" fill="none"/><path d="M95 100 Q150 128 205 100" stroke="${c}" stroke-width="2" fill="none"/>
        <ellipse cx="150" cy="46" rx="22" ry="8" fill="${c}"/><path d="M128 46 L150 70 L172 46" fill="none" stroke="${c}" stroke-width="1.4"/>
        ${R(9, (i) => { const x = 70 + i * 20, y = 70 + Math.sin(i / 8 * Math.PI) * 20; return `<path d="M${x} ${y} v${14 + (i % 3) * 8}" stroke="${c}" stroke-width=".8"/><path d="M${x} ${y + 16 + (i % 3) * 8} l4 6 l-4 7 l-4 -7z" fill="${p.text}" opacity=".85"/>`; })}
        ${R(6, (i) => { const x = 98 + i * 21, y = 100 + Math.sin(i / 5 * Math.PI) * 14; return `<path d="M${x} ${y} v12" stroke="${c}" stroke-width=".8"/><circle cx="${x}" cy="${y + 15}" r="3" fill="${p.text}" opacity=".85"/>`; })}
        ${R(5, (i) => `<path d="M${110 + i * 20} 70 v-14" stroke="${c}" stroke-width="1"/><path d="M${110 + i * 20} 52 q-3 -6 0 -10 q3 4 0 10" fill="#ffd166"/>`)}
        <path d="M150 128 l5 10 l-5 12 l-5 -12z" fill="${p.text}"/>`, 'xMidYMin meet'); },
      corner: (p) => { const c = g(p); return svg('0 0 220 220', `${R(7, (i) => `<path d="M0 0 L${Math.cos(i * Math.PI / 12) * 150} ${Math.sin(i * Math.PI / 12) * 150}" stroke="${c}" stroke-width="1" opacity=".7"/>`)}
        <path d="M0 60 A60 60 0 0 0 60 0" stroke="${c}" stroke-width="2" fill="none"/><path d="M0 100 A100 100 0 0 0 100 0" stroke="${c}" stroke-width="1.2" fill="none"/><path d="M0 150 A150 150 0 0 0 150 0" stroke="${c}" stroke-width=".8" fill="none"/>
        ${star5(170, 40, 6, c)}${star5(40, 175, 5, c)}${star5(120, 120, 3.5, p.text)}`); },
      divider: (p) => divLine(g(p), `${star5(100, 12, 8, g(p))}<circle cx="82" cy="12" r="1.6" fill="${g(p)}"/><circle cx="118" cy="12" r="1.6" fill="${g(p)}"/>`),
    },
    opener: { scene: 'curtain' }, ambient: { kind: 'stars', density: 18, colors: ['gold', 'text'] }, reveal: 'zoom', heroPlace: 'top',
  });

  /* 7 ─ Marigold Welcome */
  D.push({
    id: 'marigold-welcome', name: 'Marigold Welcome', style: 'Festive traditional', styles: ['traditional', 'floral'],
    occasions: ['housewarming', 'religious', 'festival', 'wedding', 'family'],
    tags: 'marigold genda toran mango leaves kalash rangoli griha pravesh haldi festive doorway yellow orange welcome',
    description: 'A marigold toran sways and carved wooden doors slide open, as marigold petals fall.',
    fonts: { script: 'Kaushan Script', head: 'Playfair Display', body: 'Mukta' },
    palettes: [
      { name: 'Marigold & Leaf', bg: '#fff7e6', bg2: '#ffe3b3', text: '#4b2a06', muted: '#86643a', accent: '#d9480f', accent2: '#2f7d3b', gold: '#f59f00', onAccent: '#fff' },
      { name: 'Haldi Yellow', bg: '#fffbe0', bg2: '#fff0a6', text: '#4a3500', muted: '#7d6a2c', accent: '#c25e00', accent2: '#2b8a3e', gold: '#e8a400', onAccent: '#fff' },
      { name: 'Peacock & Marigold', bg: '#e6f4f1', bg2: '#c6e6df', text: '#0b3b40', muted: '#46706f', accent: '#00796b', accent2: '#e8590c', gold: '#f59f00', onAccent: '#fff' },
    ],
    art: {
      top: (p) => svg('0 0 400 70', `<path d="M0 6 L400 6" stroke="${p.accent2}" stroke-width="3"/>${R(20, (i) => { const x = 10 + i * 20; return i % 2 ? leaf(x, 8, 34, 90, p.accent2, 0.3) : `${marigold(x, 16, 9)}<path d="M${x} 25 v8" stroke="#c2410c" stroke-width="1.4"/>${marigold(x, 42, 8)}`; })}`, 'xMidYMin slice'),
      hero: (p) => svg('0 0 240 200', `
        <ellipse cx="120" cy="186" rx="100" ry="12" fill="${p.accent}" opacity=".18"/>
        ${R(16, (i) => `<circle cx="${120 + Math.cos(i * Math.PI / 8) * 84}" cy="${186 + Math.sin(i * Math.PI / 8) * 10}" r="4" fill="${i % 2 ? g(p) : p.accent}"/>`)}
        <path d="M82 120 Q78 182 120 184 Q162 182 158 120Z" fill="${p.accent}"/><rect x="88" y="106" width="64" height="16" rx="5" fill="${g(p)}"/>
        <path d="M86 140 Q120 152 154 140" stroke="${g(p)}" stroke-width="4" fill="none"/>${R(5, (i) => `<circle cx="${96 + i * 12}" cy="${158 + (i % 2) * 4}" r="3" fill="${g(p)}"/>`)}
        ${leaf(120, 106, 46, -150, p.accent2)}${leaf(120, 106, 46, -30, p.accent2)}${leaf(120, 106, 40, -115, p.accent2)}${leaf(120, 106, 40, -65, p.accent2)}
        <ellipse cx="120" cy="80" rx="20" ry="24" fill="#8d5524"/><path d="M106 70 q14 -10 28 0" stroke="#6b3e18" stroke-width="2" fill="none"/>${marigold(120, 104, 9)}`),
      corner: (p) => svg('0 0 220 220', `${R(3, (k) => R(8 + k * 4, (i) => { const a = (i / (7 + k * 4)) * Math.PI / 2, r = 40 + k * 34; return `<circle cx="${Math.cos(a) * r}" cy="${Math.sin(a) * r}" r="${6 - k}" fill="${[p.accent, g(p), p.accent2][k]}"/>`; }))}${marigold(14, 14, 16)}`),
      divider: (p) => divLine(p.accent, `${marigold(100, 12, 9)}${leaf(82, 12, 14, 180, p.accent2)}${leaf(118, 12, 14, 0, p.accent2)}`),
    },
    opener: { scene: 'toran' }, ambient: { kind: 'marigold', density: 14, colors: ['gold', 'accent'] }, reveal: 'rise', heroPlace: 'badge',
  });

  /* 8 ─ Sacred Light */
  D.push({
    id: 'sacred-light', name: 'Sacred Light', style: 'Spiritual glow', styles: ['traditional', 'royal'],
    occasions: ['religious', 'festival', 'housewarming', 'family'],
    tags: 'puja pooja diya diwali lotus temple bells spiritual devotional saffron glow light navratri ganesh satyanarayan',
    description: 'A diya lights up and a lotus blooms in warm light, with embers rising gently.',
    fonts: { script: 'Yatra One', head: 'Tiro Devanagari Hindi', body: 'Mukta' },
    palettes: [
      { name: 'Saffron Glow', bg: '#fff3e0', bg2: '#ffd8a8', text: '#5a1d00', muted: '#8a5a33', accent: '#d9480f', accent2: '#b7791f', gold: '#e8a400', onAccent: '#fff' },
      { name: 'Temple Night', bg: '#3a0b0b', bg2: '#1c0404', text: '#ffe9c7', muted: '#e5c193', accent: '#f2b33d', accent2: '#a61e4d', gold: '#f2b33d', surface: 'rgba(255,220,160,0.07)', onAccent: '#3a0505' },
      { name: 'Lotus Pink', bg: '#fff0f3', bg2: '#ffd6e0', text: '#5c1530', muted: '#8f5a6c', accent: '#c2255c', accent2: '#e8a400', gold: '#d9a400', onAccent: '#fff' },
    ],
    art: {
      hero: (p) => { const c = g(p); const diya = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-16 0 Q0 14 16 0Z" fill="${c}"/><path d="M0 -2 q-5 -8 0 -16 q5 8 0 16" fill="#ffa94d"/><path d="M0 -4 q-2 -5 0 -9 q2 4 0 9" fill="#fff3bf"/></g>`;
        return svg('0 0 400 220', `
        <circle cx="200" cy="120" r="90" fill="${c}" opacity=".12"/><circle cx="200" cy="120" r="60" fill="${c}" opacity=".14"/>
        ${R(9, (i) => `<path transform="translate(200 150) rotate(${-80 + i * 20})" d="M0 0 Q18 -40 0 -78 Q-18 -40 0 0Z" fill="${p.accent}" opacity="${0.55 + (i % 2) * 0.3}"/>`)}
        ${R(7, (i) => `<path transform="translate(200 150) rotate(${-60 + i * 20})" d="M0 0 Q12 -26 0 -50 Q-12 -26 0 0Z" fill="${p.bg}" opacity=".7"/>`)}
        <ellipse cx="200" cy="152" rx="60" ry="10" fill="${p.accent2}"/>
        <path d="M0 190 Q100 178 200 190 T400 190 V220 H0Z" fill="${p.accent2}" opacity=".35"/>
        ${R(7, (i) => diya(40 + i * 53, 196, 1))}`, 'xMidYMax meet'); },
      corner: (p) => { const c = g(p); const bell = (x, l) => `<path d="M${x} 0 V${l}" stroke="${c}" stroke-width="1.4"/><path d="M${x - 11} ${l + 22} Q${x - 11} ${l} ${x} ${l} Q${x + 11} ${l} ${x + 11} ${l + 22}Z" fill="${c}"/><circle cx="${x}" cy="${l + 25}" r="3" fill="${p.accent}"/>`;
        return svg('0 0 220 220', `<path d="M0 8 Q60 30 140 8" stroke="${p.accent}" stroke-width="2" fill="none"/>${bell(30, 30)}${bell(70, 60)}${bell(110, 24)}${R(8, (i) => `<circle cx="${12 + i * 17}" cy="${10 + Math.sin(i / 7 * Math.PI) * 14}" r="3" fill="${i % 2 ? p.accent : c}"/>`)}`); },
      divider: (p) => divLine(g(p), `<path d="M88 12 Q100 24 112 12Z" fill="${g(p)}"/><path d="M100 10 q-4 -6 0 -10 q4 4 0 10" fill="#ffa94d"/>`),
    },
    opener: { scene: 'lotus' }, ambient: { kind: 'embers', density: 14, colors: ['gold', 'accent'] }, reveal: 'bloom', heroPlace: 'bottom',
  });

  /* 9 ─ Candy Celebration */
  D.push({
    id: 'candy-celebration', name: 'Candy Celebration', style: 'Playful party', styles: ['modern'],
    occasions: ['birthday', 'school', 'family', 'community'],
    tags: 'birthday kids children party cake candles balloons candy lollipop confetti gift bunting fun bright colourful colorful',
    description: 'A gift box wobbles, the lid pops off and confetti bursts out over a birthday cake.',
    fonts: { script: 'Satisfy', head: 'Poppins', body: 'Nunito' }, // 4.0: names in bold Poppins on the 3D set
    palettes: [
      { name: 'Candy Pop', bg: '#fff5fa', bg2: '#ffe0ef', text: '#3a2350', muted: '#7a6690', accent: '#e64980', accent2: '#15aabf', gold: '#fab005', onAccent: '#fff' },
      { name: 'Mint Sorbet', bg: '#ecfbf6', bg2: '#d3f4e8', text: '#123d34', muted: '#4e7a6f', accent: '#0ca678', accent2: '#f76707', gold: '#fcc419', onAccent: '#fff' },
      { name: 'Galaxy Party', bg: '#1b1035', bg2: '#0e0820', text: '#f7f1ff', muted: '#b9a9da', accent: '#ff4fa3', accent2: '#35e0c8', gold: '#ffd166', surface: 'rgba(255,255,255,0.06)', onAccent: '#1b1035' },
    ],
    art: {
      top: (p) => svg('0 0 400 60', `<path d="M0 6 Q100 30 200 6 T400 6" stroke="${p.muted}" stroke-width="1.5" fill="none"/>${R(16, (i) => { const x = 12 + i * 25, y = 6 + Math.sin((x % 200) / 200 * Math.PI) * 12; return `<path d="M${x - 9} ${y} L${x + 9} ${y} L${x} ${y + 24}Z" fill="${[p.accent, p.accent2, g(p)][i % 3]}"/>`; })}`, 'xMidYMin slice'),
      hero: (p) => svg('0 0 240 200', `
        <ellipse cx="120" cy="190" rx="90" ry="8" fill="${p.text}" opacity=".12"/>
        <rect x="50" y="130" width="140" height="58" rx="10" fill="${p.accent}"/><path d="M50 146 q12 12 23 0 q12 12 23 0 q12 12 23 0 q12 12 23 0 q12 12 23 0 q12 12 25 0" fill="${p.bg}" opacity=".9"/>
        <rect x="74" y="92" width="92" height="42" rx="8" fill="${p.accent2}"/><path d="M74 104 q11 10 23 0 q11 10 23 0 q11 10 23 0 q11 10 23 0" fill="${p.bg}" opacity=".9"/>
        ${R(5, (i) => `<rect x="${86 + i * 17}" y="66" width="5" height="28" rx="2" fill="${i % 2 ? g(p) : p.bg}" stroke="${p.text}" stroke-opacity=".2"/><path d="M${88.5 + i * 17} 52 q6 8 0 13 q-6 -5 0 -13" fill="#ffa94d"/>`)}
        ${R(7, (i) => `<circle cx="${62 + i * 20}" cy="${170 + (i % 2) * 6}" r="3.5" fill="${[g(p), p.accent2, p.bg][i % 3]}"/>`)}
        <ellipse cx="26" cy="60" rx="16" ry="20" fill="${g(p)}"/><path d="M26 80 q-6 30 4 60" stroke="${p.muted}" fill="none"/><ellipse cx="214" cy="48" rx="16" ry="20" fill="${p.accent2}"/><path d="M214 68 q6 30 -4 60" stroke="${p.muted}" fill="none"/>`),
      corner: (p) => svg('0 0 220 220', `<circle cx="50" cy="50" r="28" fill="${p.accent}"/>${R(4, (i) => `<circle cx="50" cy="50" r="${22 - i * 6}" fill="none" stroke="${p.bg}" stroke-width="3" opacity=".8"/>`)}<path d="M70 70 L130 130" stroke="${p.muted}" stroke-width="5" stroke-linecap="round"/>
        <rect x="120" y="20" width="10" height="5" fill="${p.accent2}" transform="rotate(30 125 22)"/><rect x="20" y="120" width="10" height="5" fill="${g(p)}" transform="rotate(-20 25 122)"/><circle cx="150" cy="60" r="5" fill="${g(p)}"/><circle cx="70" cy="150" r="4" fill="${p.accent2}"/>`),
      divider: (p) => divLine(p.accent, `${R(5, (i) => `<circle cx="${84 + i * 8}" cy="12" r="3.4" fill="${[p.accent, p.accent2, g(p)][i % 3]}"/>`)}`),
    },
    opener: { scene: 'giftbox' }, ambient: { kind: 'confetti', density: 18, colors: ['accent', 'accent2', 'gold'] }, reveal: 'zoom', heroPlace: 'badge',
  });

  /* 10 ─ Alpine Celebration */
  D.push({
    id: 'alpine-celebration', name: 'Alpine Celebration', style: 'Mountain heritage', styles: ['traditional', 'vintage'],
    occasions: ['festival', 'family', 'community', 'wedding', 'religious'],
    tags: 'mountain mountains himachal pahadi hills deodar pine snow river temple dham mist valley nature uttarakhand kashmir',
    description: 'Mountain mist parts to show snowy peaks, deodars and a pahadi temple, with gentle snowfall.',
    fonts: { script: 'Yatra One', head: 'Playfair Display', body: 'Lora' },
    palettes: [
      { name: 'Deodar Morning', bg: '#eef3ea', bg2: '#d5e3cd', text: '#233a22', muted: '#566a50', accent: '#36592f', accent2: '#8a2c3c', gold: '#b8903c', onAccent: '#fff' },
      { name: 'Snow Peak', bg: '#eef2f7', bg2: '#d9e2ee', text: '#22314a', muted: '#5d6b80', accent: '#2f4b7a', accent2: '#7a1f2e', gold: '#c49a45', onAccent: '#fff' },
      { name: 'Apple Blossom', bg: '#fbf0f0', bg2: '#f0dada', text: '#4a1f26', muted: '#7d5a5c', accent: '#7a1f2e', accent2: '#4d6b52', gold: '#c49a45', onAccent: '#fff' },
    ],
    art: {
      hero: (p) => { const c = g(p); const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -46 L14 -18 L7 -18 L18 0 L-18 0 L-7 -18 L-14 -18Z" fill="${p.accent}"/><rect x="-2" y="0" width="4" height="8" fill="#4a3020"/></g>`;
        return svg('0 0 400 240', `
        <circle cx="300" cy="70" r="26" fill="${c}" opacity=".5"/>
        <path d="M-10 170 L60 80 L110 130 L170 50 L240 140 L300 72 L360 120 L410 90 V240 H-10Z" fill="${p.accent2}" opacity=".25"/>
        <path d="M170 50 L186 72 L176 68 L170 78 L162 68 L154 72Z M60 80 L72 96 L64 93 L58 100 L50 92Z M300 72 L314 90 L306 86 L298 94 L290 86Z" fill="#fff"/>
        <path d="M-10 200 L50 140 L100 180 L160 120 L230 190 L290 130 L350 180 L410 150 V240 H-10Z" fill="${p.accent}" opacity=".45"/>
        <path d="M-10 215 Q90 190 200 212 T410 205 V240 H-10Z" fill="${p.accent}" opacity=".75"/>
        <path d="M120 240 Q170 214 190 212 Q205 214 230 240Z" fill="#9fc5e8" opacity=".7"/>
        ${tree(30, 222, 1)}${tree(58, 228, 0.8)}${tree(340, 222, 1)}${tree(366, 230, 0.8)}${tree(312, 230, 0.7)}
        <g transform="translate(250 210)"><rect x="-18" y="-6" width="36" height="22" fill="#efe3d3" stroke="${p.accent2}"/><rect x="-5" y="2" width="10" height="14" fill="${p.accent2}"/>
        <path d="M-26 -6 L0 -20 L26 -6Z M-20 -18 L0 -31 L20 -18Z M-13 -28 L0 -40 L13 -28Z" fill="${p.accent2}"/><path d="M0 -40 v-8" stroke="${c}" stroke-width="2"/><circle cx="0" cy="-49" r="2.4" fill="${c}"/></g>`, 'xMidYMax meet'); },
      corner: (p) => svg('0 0 220 220', `<path d="M0 20 Q80 30 150 90" stroke="#5a3e2b" stroke-width="3" fill="none"/>${R(18, (i) => { const t = i / 18, x = t * 150, y = 20 + t * t * 70; return `<path d="M${x} ${y} l${-6 + i % 3} ${14} M${x} ${y} l${10} ${8}" stroke="${p.accent}" stroke-width="2"/>`; })}<ellipse cx="120" cy="100" rx="7" ry="11" fill="#8d6748"/><ellipse cx="80" cy="64" rx="6" ry="9" fill="#8d6748"/>`),
      divider: (p) => divLine(p.accent, `<path d="M84 18 L94 6 L100 12 L106 4 L116 18Z" fill="${p.accent}"/><path d="M106 4 l3 4 h-6Z" fill="#fff"/>`),
    },
    opener: { scene: 'mist' }, ambient: { kind: 'snow', density: 20, colors: ['bg'] }, reveal: 'rise', heroPlace: 'bottom',
  });

  /* 11 ─ Executive Reveal */
  D.push({
    id: 'executive-reveal', name: 'Executive Reveal', style: 'Clean corporate', styles: ['modern', 'minimal', 'luxury'],
    occasions: ['corporate', 'conference', 'launch', 'farewell', 'school'],
    tags: 'corporate business office meeting board offsite professional navy gold skyline city clean modern minimal formal agm',
    description: 'A line of light sweeps across, then sleek blinds turn open over a city skyline.',
    fonts: { script: 'Montserrat', head: 'Montserrat', body: 'Inter' },
    palettes: [
      { name: 'Navy & Gold', bg: '#0f1b33', bg2: '#08101f', text: '#eef2f8', muted: '#a8b3c7', accent: '#d4af5f', accent2: '#1c2c4f', gold: '#d4af5f', surface: 'rgba(255,255,255,0.05)', onAccent: '#0f1b33' },
      { name: 'Graphite & Teal', bg: '#1d2127', bg2: '#111418', text: '#eef1f5', muted: '#a3acb9', accent: '#2ec4b6', accent2: '#2b313a', gold: '#2ec4b6', surface: 'rgba(255,255,255,0.05)', onAccent: '#111418' },
      { name: 'Clean White & Blue', bg: '#ffffff', bg2: '#eef2f8', text: '#14213d', muted: '#5a6680', accent: '#2f5bea', accent2: '#dbe3f4', gold: '#2f5bea', onAccent: '#fff' },
    ],
    art: {
      hero: (p) => { const b = [[20, 90], [44, 130], [64, 70], [92, 160], [118, 110], [140, 190], [170, 120], [196, 150], [222, 90], [248, 170], [276, 120], [300, 80], [326, 140], [352, 100], [376, 60]];
        return svg('0 0 400 220', `${R(8, (i) => `<path d="M0 ${220 - i * 26} H400" stroke="${p.accent}" stroke-opacity=".08"/>`)}
        ${b.map(([x, h], i) => `<rect x="${x}" y="${220 - h}" width="${22 - (i % 3) * 3}" height="${h}" fill="${i % 2 ? p.accent2 : p.text}" opacity="${i % 2 ? 0.9 : 0.14}"/>${R(Math.floor(h / 22), (k) => `<rect x="${x + 4}" y="${226 - h + k * 20}" width="3" height="6" fill="${p.accent}" opacity="${(k + i) % 3 ? 0.25 : 0.8}"/>`)}`).join('')}
        <path d="M0 219 H400" stroke="${p.accent}" stroke-width="2"/>`, 'xMidYMax meet'); },
      corner: (p) => svg('0 0 220 220', `<path d="M0 0 H180 L0 180Z" fill="${p.accent}" opacity=".07"/><path d="M0 40 H40 V0" stroke="${p.accent}" stroke-width="2" fill="none"/><path d="M0 120 L120 0 M0 160 L160 0" stroke="${p.accent}" stroke-width="1" opacity=".5"/><rect x="56" y="56" width="8" height="8" fill="${p.accent}"/>`),
      divider: (p) => svg('0 0 120 8', `<rect width="44" height="3" y="2.5" fill="${p.accent}"/><rect x="50" width="8" height="8" fill="${p.accent}" transform="rotate(45 54 4)"/><rect x="64" width="44" height="3" y="2.5" fill="${p.accent}" opacity=".5"/>`),
    },
    opener: { scene: 'blinds' }, ambient: { kind: 'lines', density: 8, colors: ['accent'] }, reveal: 'slide', heroPlace: 'bottom',
  });

  /* 12 ─ Stellar Launch */
  D.push({
    id: 'stellar-launch', name: 'Stellar Launch', style: 'Bold & futuristic', styles: ['modern'],
    occasions: ['launch', 'conference', 'school', 'birthday', 'corporate'],
    tags: 'launch product rocket space planet orbit stars startup tech technology hackathon summit futuristic galaxy science countdown',
    description: 'A 3-2-1 countdown, a rocket lift-off and a flash of light, then stars streak past.',
    fonts: { script: 'Bebas Neue', head: 'Space Grotesk', body: 'Inter' },
    palettes: [
      { name: 'Deep Space', bg: '#0a1230', bg2: '#030716', text: '#eaf1ff', muted: '#9fb1d6', accent: '#4cc9f0', accent2: '#7b61ff', gold: '#ffd166', surface: 'rgba(120,170,255,0.07)', onAccent: '#071025' },
      { name: 'Nebula Pink', bg: '#1c0b2e', bg2: '#0c0416', text: '#fbefff', muted: '#c9a9dc', accent: '#ff4fa3', accent2: '#4361ee', gold: '#ffd166', surface: 'rgba(255,255,255,0.06)', onAccent: '#1c0b2e' },
      { name: 'Daylight Orbit', bg: '#f4f8ff', bg2: '#dfe9ff', text: '#0d1f4a', muted: '#53628a', accent: '#3a5cff', accent2: '#00b3a4', gold: '#ff8800', onAccent: '#fff' },
    ],
    art: {
      hero: (p) => svg('-160 -120 320 240', `
        <ellipse rx="150" ry="40" fill="none" stroke="${p.accent}" stroke-opacity=".5" transform="rotate(-12)"/><ellipse rx="115" ry="28" fill="none" stroke="${p.accent2}" stroke-opacity=".6" transform="rotate(-12)"/>
        <circle r="56" fill="${p.accent2}"/><path d="M-56 0 A56 56 0 0 0 56 0 A56 20 0 0 1 -56 0Z" fill="${p.accent}" opacity=".35"/><circle cx="-18" cy="-20" r="10" fill="#fff" opacity=".18"/><circle cx="20" cy="14" r="6" fill="#000" opacity=".15"/>
        <path d="M-150 32 A150 40 0 0 0 150 -32" fill="none" stroke="${p.accent}" stroke-width="2" transform="rotate(-12)"/>
        <circle cx="128" cy="-60" r="7" fill="${g(p)}"/><circle cx="-130" cy="52" r="4" fill="${p.accent}"/>`),
      corner: (p) => { const pts = [[20, 30], [60, 18], [96, 46], [70, 84], [30, 96], [130, 22]]; return svg('0 0 220 220', `${[[0, 1], [1, 2], [2, 3], [3, 4], [2, 5]].map(([a, b]) => `<line x1="${pts[a][0]}" y1="${pts[a][1]}" x2="${pts[b][0]}" y2="${pts[b][1]}" stroke="${p.accent}" stroke-opacity=".55"/>`).join('')}${pts.map(([x, y], i) => star5(x, y, i % 2 ? 4 : 6, i % 2 ? p.accent : g(p))).join('')}`); },
      divider: (p) => svg('0 0 200 24', `<path d="M0 12 H80 M120 12 H200" stroke="${p.accent}" stroke-width="1" stroke-dasharray="4 4"/><circle cx="100" cy="12" r="7" fill="none" stroke="${p.accent}"/><circle cx="100" cy="12" r="3" fill="${g(p)}"/>`),
    },
    opener: { scene: 'countdown' }, ambient: { kind: 'warp', density: 10, colors: ['accent', 'text'] }, reveal: 'zoom', heroPlace: 'center',
  });

  D.forEach((d) => IXMotion.register(Object.assign({ version: '1.0.0', author: { type: 'house', id: 'invitex', name: 'InviteX Studio' } }, d), { source: 'house' }));
})();
