/* InviteX 3.2 Premium Artistic templates (window.IXHeritage)
 *
 * Layered, illustrated wedding invitations. Each template is built from separate layers:
 *   1. illustrated background layers (sky, palace, terrace) as optimised WebP pictures,
 *   2. a see-through bride-and-groom layer (WebP),
 *   3. small animated foreground pieces drawn in SVG (lanterns, stars, lake shimmer),
 *   4. a frame drawn in SVG in the chosen colours, and
 *   5. all words as ordinary, editable text on top (never baked into a picture).
 * The host's own photo can take the place of layers 1–2 inside the frame.
 *
 * Templates register with the Motion Engine like every premium design, so the gallery,
 * search, filters, live previews, the editor, the opening animation, the share card,
 * WhatsApp previews and print keep working without knowing about layers.
 *
 * Pilot: "Royal Rajasthan Heritage" (pa-royal-rajasthan). Artwork is original InviteX
 * artwork, drawn in code (tools/premium-art/) and rendered to WebP. No AI was used.
 */
(function () {
  'use strict';
  const X = 'xmlns="http://www.w3.org/2000/svg"';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const f1 = (n) => Math.round(n * 10) / 10;

  // colour helpers: mix a #rrggbb colour with white (t > 0) or black (t < 0)
  function shade(hex, t) {
    const m = /^#([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return hex;
    const n = parseInt(m[1], 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(t > 0 ? v + (255 - v) * t : v * (1 + t)));
    return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
  }

  /* ---------------- geometry of the jharokha (carved window) ---------------- */
  // Pointed Mughal arch. The scene box is x 40..350, y 60..530 (310 x 470).
  const archPath = (x0, x1, ys, ytop, yb) => {
    const cx = (x0 + x1) / 2, w = x1 - x0;
    return `M${x0} ${yb} L${x0} ${ys} C${x0} ${ys - (ys - ytop) * 0.62} ${cx - w * 0.18} ${ytop + 18} ${cx} ${ytop} C${cx + w * 0.18} ${ytop + 18} ${x1} ${ys - (ys - ytop) * 0.62} ${x1} ${ys} L${x1} ${yb}Z`;
  };
  function cusps(x0, x1, ys, ytop, r, fill, n) {
    const cx = (x0 + x1) / 2, w = x1 - x0;
    const bz = (t, a, b, c, d) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;
    let s = '';
    for (let side = 0; side < 2; side++) for (let i = 1; i < n; i++) {
      const t = i / n;
      const xs = side ? [x1, x1, cx + w * 0.18, cx] : [x0, x0, cx - w * 0.18, cx];
      const yv = [ys, ys - (ys - ytop) * 0.62, ytop + 18, ytop];
      s += `<circle cx="${f1(bz(t, ...xs))}" cy="${f1(bz(t, ...yv))}" r="${r}" fill="${fill}"/>`;
    }
    return s;
  }
  const paisley = (x, y, s, fill) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 10 C-10 10 -12 -4 -4 -10 C4 -16 16 -12 14 0 C13 8 6 14 -2 22 C2 16 4 10 0 10Z" fill="${fill}"/>`;

  /* ---------------- templates ---------------- */
  const BASE = 'img/premium/';
  const TEMPLATES = {
    'royal-rajasthan': {
      id: 'pa-royal-rajasthan', key: 'royal-rajasthan', name: 'Royal Rajasthan Heritage',
      style: 'Premium artistic', styles: ['royal', 'traditional', 'luxury'],
      occasions: ['wedding', 'engagement', 'reception', 'anniversary'],
      description: 'A bride and groom in Rajput miniature style on a palace terrace at dusk, seen through a carved gold jharokha.',
      tags: 'premium artistic illustrated royal rajasthan rajasthani heritage rajput miniature painting palace jharokha arch dusk lake jaipur udaipur haveli lanterns maroon gold emerald ivory bride groom safa lehenga ghagra odhni wedding shubh vivah',
      line: { en: '॥ Shubh Vivah ॥', hi: '॥ शुभ विवाह ॥', pa: '॥ ਸ਼ੁਭ ਵਿਆਹ ॥' },
      fonts: { script: 'Great Vibes', head: 'Cormorant Garamond', body: 'Lora' },
      palettes: [
        { name: 'Maroon & Gold', bg: '#3e0a16', bg2: '#561226', text: '#f7e7c1', muted: '#e3c98f', accent: '#d9ae4e', accent2: '#6e1424', gold: '#d9ae4e', onAccent: '#3e0a16' },
        { name: 'Emerald Durbar', bg: '#0d2e27', bg2: '#13433a', text: '#f6ead0', muted: '#dccb9e', accent: '#d6ad55', accent2: '#0b4a3c', gold: '#d6ad55', onAccent: '#0d2e27' },
        { name: 'Ivory Haveli', bg: '#f6eddc', bg2: '#ead9b8', text: '#4a0d1a', muted: '#6e3f2a', accent: '#8e1b2b', accent2: '#7a1424', gold: '#b8892e', onAccent: '#fff' },
      ],
      layers: ['sky', 'palace', 'terrace', 'couple'],
      alt: 'Illustration: a bride and groom in Rajasthani wedding dress face each other on a palace terrace at dusk, seen through a carved gold arch.',
      opener: { scene: 'palace-doors', duration: 2800 },
      ambient: { kind: 'petals', density: 8, colors: ['gold', 'accent2'] },
      music: 'shehnai-welcome',
    },
  };
  const BY_ID = {};
  Object.values(TEMPLATES).forEach((t) => { BY_ID[t.id] = t; });
  const templateOf = (themeId) => BY_ID[themeId] || null;
  const is = (themeId) => !!BY_ID[themeId];
  const layerURL = (t, name) => BASE + t.key + '/' + name + '.webp';
  const thumbURL = (t) => (window.IXHeritageThumbs && IXHeritageThumbs[t.key]) || layerURL(t, 'thumb');

  /* The artwork as one responsive SVG.
   * mode 'live'  (guest page): separate WebP layers + animated SVG pieces.
   * mode 'thumb' (gallery tiles, share card, print, opening backdrop): one small embedded picture.
   * photo: the host's own picture inside the arch instead of the illustrated scene. */
  function artSVG(t, p, o = {}) {
    // the frame is gold; a host who picks their own accent colour gets a frame in that colour
    const base = t.palettes.find((x) => x.name === p.name);
    const g = base && p.accent !== base.accent ? p.accent : (p.gold || p.accent), uid = (o.uid || 'rr');
    const arch = archPath(46, 344, 230, 74, 522);
    const live = o.mode === 'live';
    const img = (name, cls) => `<g class="rr-l rr-${name}${cls ? ' ' + cls : ''}"><image href="${esc(layerURL(t, name))}" x="40" y="60" width="310" height="470" preserveAspectRatio="none"${name === 'couple' ? '' : ' aria-hidden="true"'}/></g>`;
    let scene;
    if (o.photo) scene = `<image class="rr-photo" href="${esc(o.photo)}" x="40" y="60" width="310" height="470" preserveAspectRatio="xMidYMid slice"/>`;
    else if (!live) scene = `<image href="${esc(thumbURL(t))}" x="40" y="60" width="310" height="470" preserveAspectRatio="none"/>`;
    else {
      const stars = [[92, 104], [140, 92], [214, 98], [268, 122], [306, 104], [118, 140], [176, 128], [238, 150], [292, 160], [158, 170]]
        .map(([x, y], i) => `<circle class="rr-star" style="--i:${i}" cx="${x}" cy="${y}" r="${i % 3 ? 0.9 : 1.4}" fill="#fff"/>`).join('');
      const shimmer = [340, 350, 362, 374].map((y, i) => `<line x1="${150 + i * 12}" y1="${y}" x2="${300 - i * 14}" y2="${y}"/>`).join('');
      const lantern = (x, side) => `<g class="rr-lantern rr-lantern-${side}" style="transform-origin:${x}px 110px"><line x1="${x}" y1="110" x2="${x}" y2="200" stroke="${g}" stroke-width="0.8"/>
        <circle class="rr-glow" cx="${x}" cy="210" r="18" fill="#ffd27a" opacity="0.22"/><path d="M${x - 7} 200 L${x + 7} 200 L${x + 5} 216 L${x - 5} 216Z" fill="${g}"/><ellipse class="rr-flame" cx="${x}" cy="210" rx="5" ry="6" fill="#ffd98a"/></g>`;
      scene = `${img('sky')}<g class="rr-stars" aria-hidden="true">${stars}</g>${img('palace')}
        <g class="rr-shimmer" stroke="#ffe2a8" stroke-width="1" opacity="0.55" aria-hidden="true">${shimmer}</g>
        ${img('terrace')}${img('couple')}<g aria-hidden="true">${lantern(96, 'l')}${lantern(294, 'r')}</g>`;
    }
    const fa = shade(g, 0.45), fb = shade(g, -0.18);
    return `<svg class="rr-art" viewBox="0 30 390 520" preserveAspectRatio="xMidYMid meet" ${X} role="img" aria-label="${esc(o.photo ? 'Your photo in a carved gold arch' : t.alt)}">
      <defs>
        <linearGradient id="${uid}-fr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${fa}"/><stop offset=".5" stop-color="${fb}"/><stop offset="1" stop-color="${shade(g, 0.3)}"/></linearGradient>
        <pattern id="${uid}-jl" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M8 0 L16 8 L8 16 L0 8Z" fill="none" stroke="${g}" stroke-width="0.6" opacity="0.35"/><circle cx="8" cy="8" r="1.3" fill="${g}" opacity="0.3"/></pattern>
        <clipPath id="${uid}-cl"><path d="${arch}"/></clipPath>
      </defs>
      <rect x="0" y="30" width="390" height="520" fill="${p.bg}"/><rect x="0" y="30" width="390" height="520" fill="url(#${uid}-jl)"/>
      <g clip-path="url(#${uid}-cl)"><rect x="40" y="60" width="310" height="470" fill="#2a1c3e"/>${scene}</g>
      <path d="${arch}" fill="none" stroke="url(#${uid}-fr)" stroke-width="10"/>
      ${cusps(46, 344, 230, 74, 6, p.bg, 15)}
      <path d="${arch}" fill="none" stroke="${fa}" stroke-width="1.2"/>
      <path d="${archPath(34, 356, 232, 58, 530)}" fill="none" stroke="${g}" stroke-width="1.4"/>
      <g fill="url(#${uid}-fr)"><rect x="26" y="230" width="22" height="300"/><rect x="342" y="230" width="22" height="300"/>
        <rect x="20" y="222" width="34" height="10" rx="2"/><rect x="336" y="222" width="34" height="10" rx="2"/><rect x="20" y="524" width="34" height="12" rx="2"/><rect x="336" y="524" width="34" height="12" rx="2"/></g>
      <g fill="${p.bg}" opacity="0.55">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="31" y="${246 + i * 40}" width="12" height="26" rx="6"/><rect x="347" y="${246 + i * 40}" width="12" height="26" rx="6"/>`).join('')}</g>
      <g transform="translate(195 50)" fill="${g}"><path d="M0 -12 C6 -4 6 4 0 10 C-6 4 -6 -4 0 -12Z"/><circle cy="-16" r="3"/>${paisley(-24, 0, 0.6, g)}<g transform="scale(-1 1)">${paisley(-24, 0, 0.6, g)}</g></g>
    </svg>`;
  }

  // Section divider and corner ornaments in the template's colours
  const dividerSVG = (p) => { const g = p.gold || p.accent; return `<svg viewBox="0 0 200 26" ${X} aria-hidden="true"><path d="M0 13 H70 M130 13 H200" stroke="${g}" stroke-width="0.8"/><g transform="translate(100 13)" fill="${g}">${paisley(-18, -6, 0.5, g)}<g transform="scale(-1 1)">${paisley(-18, -6, 0.5, g)}</g><circle r="2.6"/></g></svg>`; };
  const cornerSVG = (p) => { const g = p.gold || p.accent; return `<svg viewBox="0 0 60 60" ${X} aria-hidden="true"><g fill="none" stroke="${g}" stroke-width="1.2"><path d="M4 56 V4 H56"/><path d="M10 50 V10 H50"/></g><path d="M10 10 C24 14 30 26 26 38 C20 30 16 22 10 10Z" fill="${g}" opacity="0.8"/><circle cx="18" cy="18" r="2.4" fill="${g}"/></svg>`; };


  // Carved haveli doors for the opening: lacquered wood in the template colour, brass studs,
  // cusped arch panels, a jaali panel and a ring knocker on the inner edge.
  function doorSVG(p, right) {
    const g = p.gold || p.accent, w = p.accent2, k = right ? 10 : 70, uid = 'rrd' + (right ? 'r' : 'l');
    const studs = (y0, y1) => { let s = ''; for (let y = y0; y <= y1; y += 14) s += `<circle cx="10" cy="${y}" r="1.6" fill="${g}"/><circle cx="70" cy="${y}" r="1.6" fill="${g}"/>`; return s; };
    const panel = (y, h) => `<path d="M16 ${y + h} V${y + 16} C16 ${y + 6} 30 ${y} 40 ${y - 4} C50 ${y} 64 ${y + 6} 64 ${y + 16} V${y + h}Z" fill="${shade(w, -0.25)}" stroke="${g}" stroke-width="1.2"/>
      <path d="M21 ${y + h - 5} V${y + 18} C21 ${y + 10} 32 ${y + 5} 40 ${y + 2} C48 ${y + 5} 59 ${y + 10} 59 ${y + 18} V${y + h - 5}Z" fill="none" stroke="${g}" stroke-width="0.6" opacity="0.7"/>
      <circle cx="40" cy="${y + h / 2 + 6}" r="7" fill="none" stroke="${g}" stroke-width="0.9"/><path d="M40 ${y + h / 2 - 2} l4 8 l-4 8 l-4 -8z" fill="${g}" opacity="0.8"/>`;
    return `<svg viewBox="0 0 80 340" preserveAspectRatio="xMidYMid slice" ${X} aria-hidden="true">
      <defs><linearGradient id="${uid}-w" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${shade(w, right ? -0.35 : 0.08)}"/><stop offset="1" stop-color="${shade(w, right ? 0.08 : -0.35)}"/></linearGradient>
      <pattern id="${uid}-j" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M4 0 L8 4 L4 8 L0 4Z" fill="none" stroke="${g}" stroke-width="0.6"/></pattern></defs>
      <rect width="80" height="340" fill="url(#${uid}-w)"/>
      <rect x="3" y="3" width="74" height="334" fill="none" stroke="${g}" stroke-width="2"/><rect x="6.5" y="6.5" width="67" height="327" fill="none" stroke="${g}" stroke-width="0.6"/>
      ${studs(16, 324)}
      ${panel(24, 70)}${panel(222, 92)}
      <rect x="16" y="110" width="48" height="96" fill="${shade(w, -0.3)}" stroke="${g}" stroke-width="1.2"/><rect x="19" y="113" width="42" height="90" fill="url(#${uid}-j)" opacity="0.75"/>
      <g transform="translate(${k} 168)"><circle r="7" fill="none" stroke="${g}" stroke-width="2"/><circle cy="-8" r="2.6" fill="${g}"/><circle r="2" fill="${shade(g, 0.4)}"/></g>
    </svg>`;
  }

  /* The opening section of the guest page. `o` comes from invite.js (same shape as the
   * Cartoon Couple hero): words are HTML text, so they stay editable and translatable. */
  function heroHTML(o) {
    const t = templateOf(o.themeId); if (!t) return '';
    const p = o.palette;
    const line = o.line || t.line[o.lang] || t.line.en;
    return `<section class="ix-hero rr-hero rr-k-${t.key}${o.photo ? ' rr-has-photo' : ''}" id="sec-opening" aria-label="${esc(o.title)}">
      <div class="rr-stage">${artSVG(t, p, { mode: 'live', photo: o.photo, uid: 'rrh' })}</div>
      <div class="rr-words">
        ${o.greet || ''}
        <p class="rr-line"${o.edLine || ''}>${esc(line)}</p>
        <h1 class="ix-title rr-title"${o.edTitle || ''}>${esc(o.title).replace(/&amp;/g, '<span class="rr-amp">&amp;</span>')}</h1>
        ${o.sub || o.edSub ? `<p class="rr-sub"${o.edSub || ''}>${esc(o.sub)}</p>` : ''}
        <div class="rr-details">${o.details || ''}</div>
      </div>
      ${o.scroll || ''}
    </section>`;
  }

  /* ---------------- register with the Motion Engine ---------------- */
  if (window.IXMotion) {
    Object.values(TEMPLATES).forEach((t) => {
      IXMotion.register({
        id: t.id, name: t.name, version: '1.0.0', author: { type: 'house', name: 'InviteX Studio' },
        style: t.style, styles: t.styles, occasions: t.occasions, tags: t.tags, description: t.description,
        fonts: t.fonts, palettes: t.palettes,
        art: {
          hero: (p) => artSVG(t, p, { mode: 'thumb', uid: 'rrt' }),
          scene: (p) => `<svg viewBox="40 60 310 470" preserveAspectRatio="xMidYMid slice" ${X} aria-hidden="true"><rect x="40" y="60" width="310" height="470" fill="${p.bg}"/><image href="${esc(thumbURL(t))}" x="40" y="60" width="310" height="470" preserveAspectRatio="none" opacity="0.92"/></svg>`,
          divider: dividerSVG, corner: cornerSVG, door: doorSVG,
        },
        opener: t.opener, ambient: t.ambient, reveal: 'rise', heroPlace: 'center',
      }, { source: 'house' });
    });
  }

  window.IXHeritage = { TEMPLATES, is, templateOf, artSVG, heroHTML, layerURL, shade };
})();
