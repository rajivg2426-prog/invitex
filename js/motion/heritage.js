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
 * Pilot: "Royal Rajasthan Heritage" (pa-royal-rajasthan). Artwork (revision 3): a painted
 * palace background and a see-through couple layer, made with OpenAI image generation
 * (tools/premium-art/ai/, text-free) and saved as WebP in img/premium/royal-rajasthan-painted/.
 * It is used everywhere: gallery tile, editor preview, guest page, share card, print.
 * The earlier vector artwork (revision 2, drawn in code in tools/premium-art/) stays in
 * img/premium/royal-rajasthan/ and shows only in the host preview with &art=vector, for comparison.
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
      description: 'A painted Rajput bride and groom exchanging garlands on a marble palace terrace by a lake at dusk, seen through a carved gold jharokha.',
      tags: 'premium artistic illustrated royal rajasthan rajasthani heritage rajput miniature painting palace jharokha arch dusk lake jaipur udaipur haveli lanterns maroon gold emerald ivory bride groom safa lehenga ghagra odhni wedding shubh vivah',
      line: { en: '॥ Shubh Vivah ॥', hi: '॥ शुभ विवाह ॥', pa: '॥ ਸ਼ੁਭ ਵਿਆਹ ॥' },
      fonts: { script: 'Great Vibes', head: 'Cormorant Garamond', body: 'Lora' },
      palettes: [
        { name: 'Maroon & Gold', bg: '#3e0a16', bg2: '#561226', text: '#f7e7c1', muted: '#e3c98f', accent: '#d9ae4e', accent2: '#6e1424', gold: '#d9ae4e', onAccent: '#3e0a16' },
        { name: 'Emerald Durbar', bg: '#0d2e27', bg2: '#13433a', text: '#f6ead0', muted: '#dccb9e', accent: '#d6ad55', accent2: '#0b4a3c', gold: '#d6ad55', onAccent: '#0d2e27' },
        { name: 'Ivory Haveli', bg: '#f6eddc', bg2: '#ead9b8', text: '#4a0d1a', muted: '#6e3f2a', accent: '#8e1b2b', accent2: '#7a1424', gold: '#b8892e', onAccent: '#fff' },
      ],
      layers: ['sky', 'palace', 'terrace', 'couple'],
      alt: 'Painting: a bride and groom in Rajasthani wedding dress exchange marigold garlands on a marble palace terrace by a lake at dusk, seen through a carved gold arch.',
      opener: { scene: 'palace-doors', duration: 2800 },
      ambient: { kind: 'petals', density: 8, colors: ['gold', 'accent2'] },
      music: 'shehnai-welcome',
      // painted artwork (the default): one painted background (palace, lake, terrace) + a see-through couple
      painted: { dir: 'royal-rajasthan-painted', layers: ['scene', 'couple'], shimmerY: [272, 280, 288, 296] },
      // Revision 4: complete painted cards in the owner's two reference formats (text-free; the words
      // are laid on top as live text). Zones are % of the painting (2:3): [top, bottom, left, right]; the words zone grows downwards, so a long message makes the card taller without moving the names out of their plaque.
      cards: {
        floral: {
          name: 'Floral portrait', file: 'royal-rajasthan-cards/floral.webp', ink: '#6e1424', gold: '#9a6a22', base: '#f5d8b5',
          alt: 'Painting: a smiling bride and groom in Indian wedding dress under flowering palace arches with lanterns, a domed pavilion and a peacock; below them an empty cream plaque and a parchment panel framed with roses.',
          names: [49.5, 64.5, 18, 82], words: [66, 20, 80],
          lamps: [[19.5, 13.7, 1], [89, 13.7, 1], [7, 70, 0.8], [92.4, 71, 0.8]],
        },
        arch: {
          name: 'Maroon arch', file: 'royal-rajasthan-cards/arch.webp', ink: '#5a1018', gold: '#9a6a22', base: '#671b13',
          alt: 'Painting: a carved gold arch with hanging lanterns on a maroon card with peonies; a groom stands at the lower left and a bride at the lower right, both in profile, with paisleys and diyas along the bottom.',
          names: [15, 41, 28, 72], words: [42, 24, 72],
          lamps: [[23, 33.5, 1], [76.8, 33.5, 1], [26, 97, 0.6], [50, 97, 0.6], [73, 97, 0.6]],
        },
      },
    },
    /* Royal collection (8 Dec 2026): five more designs, each one complete painted card in the format of
     * the Royal Rajasthan floral card (couple above, a blank plaque for the names, a blank area for the
     * message, date and venue) and its own painted opening doors. All words stay live text. */
    'cinematic-3d': collection('cinematic-3d', 'Cinematic 3D Wedding', ['luxury', 'modern', 'traditional'],
      'A 3D film-style bride and groom under a fairy-light mandap at night, with marigolds, diyas and golden bokeh.',
      'cinematic 3d film movie night mandap fairy lights bokeh marigold diya teal navy pink sherwani lehenga glow premiere',
      { en: 'Two families present', hi: 'दो परिवार प्रस्तुत करते हैं', pa: 'ਦੋ ਪਰਿਵਾਰ ਪੇਸ਼ ਕਰਦੇ ਹਨ' },
      { script: 'Great Vibes', head: 'Cormorant Garamond', body: 'Lora' },
      [{ name: 'Midnight Teal', bg: '#0b2a2e', bg2: '#11393e', text: '#f6e7c4', muted: '#d9c08b', accent: '#e2b85c', accent2: '#123f45', gold: '#e2b85c', onAccent: '#0b2a2e' },
        { name: 'Rose Premiere', bg: '#2a0f1f', bg2: '#3c1730', text: '#f9e4e6', muted: '#e5b9c2', accent: '#e8a0b4', accent2: '#5a1e3c', gold: '#e2b85c', onAccent: '#2a0f1f' }],
      { file: 'cinematic-3d.webp', ink: '#fbe9bf', gold: '#e9c06a', base: '#0d2f33', dark: true,
        alt: 'Painting in a 3D film style: a smiling bride and groom hold hands under a mandap of fairy lights and marigolds at night; below them an empty dark plaque and a night area with diyas and bokeh.',
        names: [55.5, 68.5, 10, 90], words: [70.5, 14, 86], lamps: [[4, 46, 0.8], [96, 46, 0.8], [7, 92, 0.7], [46, 95, 0.6], [92, 90, 0.7]] },
      { scene: 'palace-doors', duration: 2600 }, { kind: 'sparkles', density: 8, colors: ['gold', 'accent'] }),
    'watercolour-garden': collection('watercolour-garden', 'Watercolour Garden Romance', ['floral', 'minimal', 'modern'],
      'A soft watercolour bride and groom in a wreath of blush roses, peonies and eucalyptus.',
      'watercolour watercolor garden romance floral flowers rose roses peony eucalyptus pastel blush sage painted botanical wreath',
      { en: 'Together with their families', hi: 'अपने परिवारों के साथ', pa: 'ਆਪਣੇ ਪਰਿਵਾਰਾਂ ਨਾਲ' },
      { script: 'Allura', head: 'Cormorant Garamond', body: 'Lora' },
      [{ name: 'Blush & Sage', bg: '#fbf6f1', bg2: '#f3e6df', text: '#4b3a3a', muted: '#7d6a66', accent: '#7f9c86', accent2: '#e9c6c6', gold: '#b48a5a', onAccent: '#fff' },
        { name: 'Peach Garden', bg: '#fdf4ec', bg2: '#f7e2d2', text: '#523a2e', muted: '#866b5d', accent: '#c98667', accent2: '#e7cdb9', gold: '#b48a5a', onAccent: '#fff' }],
      { file: 'watercolour-garden.webp', ink: '#5b3a3c', gold: '#9c7448', base: '#fbf8f4',
        alt: 'Watercolour painting: a smiling bride and groom hold hands inside a wreath of pink roses, peonies and eucalyptus; below them an empty ribbon banner and white paper with roses at the corners.',
        names: [50.5, 65, 12, 88], words: [67, 16, 84], lamps: [] },
      { scene: 'palace-doors', duration: 2600 }, { kind: 'petals', density: 6, colors: ['accent2', 'accent'] }),
    'vintage-scooter': collection('vintage-scooter', 'Vintage Scooter Love Story', ['vintage', 'fun', 'modern'],
      'A retro film-poster painting of the bride and groom riding a vintage scooter into a sunburst sunset.',
      'vintage scooter retro bollywood poster sunburst sunset ride love story road trip halftone mustard orange teal punjabi pagg marigold fun',
      { en: 'Chalo, ek lambi sawaari pe…', hi: 'चलो, एक लंबी सवारी पे…', pa: 'ਵਿਆਹ ਦਾ ਸੱਦਾ' },
      { script: 'Kaushan Script', head: 'Baloo 2', body: 'Lora' },
      [{ name: 'Sunset Poster', bg: '#f6e7c8', bg2: '#efd6a6', text: '#4a2412', muted: '#7a4a2a', accent: '#d9532a', accent2: '#3f8f86', gold: '#c98a1e', onAccent: '#fff' },
        { name: 'Teal Road', bg: '#16393a', bg2: '#1f4a4a', text: '#fbe9c8', muted: '#e1c79a', accent: '#f08a3c', accent2: '#3f8f86', gold: '#e8b34a', onAccent: '#16393a' }],
      { file: 'vintage-scooter.webp', ink: '#5a2410', gold: '#b5521f', base: '#f6e3b9',
        alt: 'Retro poster painting: the groom in a red turban and sunglasses rides a mint vintage scooter with the bride waving behind him, a big orange sunset and hills behind; below them an empty ticket-shaped plaque and cream paper with marigold strings.',
        names: [56, 69, 10, 90], words: [71, 15, 85], lamps: [] },
      { scene: 'palace-doors', duration: 2400 }, { kind: 'confetti', density: 6, colors: ['accent', 'gold'] }),
    'grand-varmala': collection('grand-varmala', 'Grand Varmala Celebration', ['royal', 'traditional', 'luxury'],
      'A richly painted varmala moment on a grand stage of marigold strands, fuchsia drapes and falling rose petals.',
      'grand varmala jaimala jaymala garland stage marigold fuchsia magenta drapes spotlight petals bride groom red lehenga celebration shaadi',
      { en: '॥ Jaimala ॥', hi: '॥ जयमाला ॥', pa: '॥ ਜੈਮਾਲਾ ॥' },
      { script: 'Great Vibes', head: 'Playfair Display', body: 'Lora' },
      [{ name: 'Fuchsia Stage', bg: '#3d0a24', bg2: '#56102f', text: '#fbe6cf', muted: '#ecc79a', accent: '#f2a531', accent2: '#8a1442', gold: '#e9b44c', onAccent: '#3d0a24' },
        { name: 'Marigold Night', bg: '#2a1206', bg2: '#3d1c0b', text: '#fde9c7', muted: '#eac28d', accent: '#f39a1e', accent2: '#a3123c', gold: '#e9b44c', onAccent: '#2a1206' }],
      { file: 'grand-varmala.webp', ink: '#6e1430', gold: '#9a6a22', base: '#8a1442', wink: '#fff1d6', wgold: '#f4c35c',
        alt: 'Painting: on a stage hung with marigold strands and fuchsia drapes, the bride places a marigold and rose garland on the smiling groom as rose petals fall; below them an empty gold-edged plaque and a fuchsia drape with diyas.',
        names: [52.5, 68, 12, 88], words: [71, 14, 86], lamps: [[5, 96, 0.7], [47, 95, 0.7], [94, 96, 0.7]] },
      { scene: 'palace-doors', duration: 2600 }, { kind: 'petals', density: 9, colors: ['accent2', 'accent'] }),
    'minimalist-luxury': collection('minimalist-luxury', 'Contemporary Minimalist Luxury', ['minimal', 'modern', 'luxury'],
      'An embossed gold-foil line portrait of the bride and groom on warm ivory cotton paper, with calm white space.',
      'minimalist minimal contemporary modern luxury gold foil line art embossed ivory cotton paper elegant simple clean profile portrait',
      { en: 'The wedding of', hi: 'शुभ विवाह', pa: 'ਸ਼ੁਭ ਵਿਆਹ' },
      { script: 'Great Vibes', head: 'Cormorant Garamond', body: 'Inter' },
      [{ name: 'Ivory & Gold', bg: '#f5efe4', bg2: '#ece3d3', text: '#2b2620', muted: '#6b6255', accent: '#1f1c18', accent2: '#d8c7a4', gold: '#b08d4c', onAccent: '#f5efe4' },
        { name: 'Black Tie', bg: '#17150f', bg2: '#24211a', text: '#f3ead8', muted: '#c9bd9f', accent: '#c9a45c', accent2: '#3a342a', gold: '#c9a45c', onAccent: '#17150f' }],
      { file: 'minimalist-luxury.webp', ink: '#3a2e1c', gold: '#9a7a3c', base: '#efe6d6',
        alt: 'Gold-foil line drawing on ivory paper: the bride and groom in profile, foreheads almost touching, inside a thin gold circle; below them an empty embossed panel and plain paper.',
        names: [55.5, 68.5, 8, 92], words: [71, 12, 88], lamps: [] },
      { scene: 'palace-doors', duration: 2400 }, { kind: 'sparkles', density: 4, colors: ['gold'] }),
  };
  function collection(key, name, styles, description, tags, line, fonts, palettes, card, opener, ambient) {
    return {
      id: 'pa-' + key, key, name, style: 'Premium artistic', styles, occasions: ['wedding', 'engagement', 'reception', 'anniversary'],
      description, tags: 'premium artistic painted royal collection ' + tags, line, fonts, palettes,
      alt: card.alt, opener, ambient, music: 'shehnai-welcome',
      cards: { painted: Object.assign({ name: 'Painted card' }, card, { file: 'royal-collection/' + card.file }) },
      cardStyles: ['painted'],
      gate: { left: 'img/premium/royal-collection/' + key + '-gate-left.webp', right: 'img/premium/royal-collection/' + key + '-gate-right.webp' },
    };
  }
  const BY_ID = {};
  Object.values(TEMPLATES).forEach((t) => { BY_ID[t.id] = t; });
  const templateOf = (themeId) => BY_ID[themeId] || null;
  const is = (themeId) => !!BY_ID[themeId];
  const layerURL = (t, name, painted) => BASE + (painted && t.painted ? t.painted.dir : t.key) + '/' + name + '.webp';
  // The old vector artwork only shows in the host preview with &art=vector in the address (for comparison).
  // Card formats: the host's choice (inv.design.card) or, in the host preview only, &card=floral|arch.
  const CARD_PREVIEW = (() => { try { const q = new URLSearchParams(location.search); return q.get('preview') === '1' ? (q.get('card') || '') : ''; } catch (e) { return ''; } })();
  const VECTOR_PREVIEW = (() => { try { const q = new URLSearchParams(location.search); return q.get('preview') === '1' && q.get('art') === 'vector'; } catch (e) { return false; } })();
  const TH = () => window.IXHeritageThumbs || {};
  // painted-card designs of the Royal collection have no separate scene: their small picture is the card
  const thumbURL = (t) => TH()[t.key] || (t.cardStyles ? TH()[t.key + ':' + t.cardStyles[0]] || BASE + t.cards[t.cardStyles[0]].file : layerURL(t, 'thumb', true));

  /* The artwork as one responsive SVG.
   * mode 'live'  (guest page): separate WebP layers + animated SVG pieces.
   * mode 'thumb' (gallery tiles, share card, print, opening backdrop): one small embedded picture.
   * photo: the host's own picture inside the arch instead of the illustrated scene. */
  function artSVG(t, p, o = {}) {
    // the frame is gold; a host who picks their own accent colour gets a frame in that colour
    const base = t.palettes.find((x) => x.name === p.name);
    const g = base && p.accent !== base.accent ? p.accent : (p.gold || p.accent), uid = (o.uid || 'rr');
    const arch = archPath(46, 344, 230, 74, 522);
    const live = o.mode === 'live', pv = live && o.painted !== false && t.painted ? t.painted : null;
    const img = (name, cls) => `<g class="rr-l rr-${name}${cls ? ' ' + cls : ''}"><image href="${esc(layerURL(t, name, !!pv))}" x="40" y="60" width="310" height="470" preserveAspectRatio="none"${name === 'couple' ? '' : ' aria-hidden="true"'}/></g>`;
    let scene;
    if (o.photo) scene = `<image class="rr-photo" href="${esc(o.photo)}" x="40" y="60" width="310" height="470" preserveAspectRatio="xMidYMid slice"/>`;
    else if (!live) scene = `<image href="${esc(thumbURL(t))}" x="40" y="60" width="310" height="470" preserveAspectRatio="none"/>`;
    else {
      const stars = [[92, 104], [140, 92], [214, 98], [268, 122], [306, 104], [118, 140], [176, 128], [238, 150], [292, 160], [158, 170]]
        .map(([x, y], i) => `<circle class="rr-star" style="--i:${i}" cx="${x}" cy="${y}" r="${i % 3 ? 0.9 : 1.4}" fill="#fff"/>`).join('');
      const shimmer = (pv ? pv.shimmerY : [340, 350, 362, 374]).map((y, i) => `<line x1="${150 + i * 12}" y1="${y}" x2="${300 - i * 14}" y2="${y}"/>`).join('');
      const lantern = (x, side) => `<g class="rr-lantern rr-lantern-${side}" style="transform-origin:${x}px 110px"><line x1="${x}" y1="110" x2="${x}" y2="200" stroke="${g}" stroke-width="0.8"/>
        <circle class="rr-glow" cx="${x}" cy="210" r="20" fill="url(#${uid}-lamp)"/><path d="M${x - 7} 200 L${x + 7} 200 L${x + 5} 216 L${x - 5} 216Z" fill="${g}"/><ellipse class="rr-flame" cx="${x}" cy="210" rx="5" ry="6" fill="#ffd98a"/></g>`;
      const shim = `<g class="rr-shimmer" stroke="#ffe2a8" stroke-width="1" opacity="0.55" aria-hidden="true">${shimmer}</g>`;
      const lanterns = `<g aria-hidden="true">${lantern(96, 'l')}${lantern(294, 'r')}</g>`;
      scene = pv
        ? `${img('scene')}<g class="rr-stars" aria-hidden="true">${stars}</g>${shim}${img('couple')}${lanterns}`
        : `${img('sky')}<g class="rr-stars" aria-hidden="true">${stars}</g>${img('palace')}
        ${shim}
        ${img('terrace')}${img('couple')}${lanterns}`;
    }
    const fa = shade(g, 0.45), fb = shade(g, -0.18), fd = shade(g, -0.45), gem = p.accent2 || '#6e1424';
    // gold vine scroll for the spandrels (left side; mirrored for the right)
    const vine = `<g fill="none" stroke="url(#${uid}-fr)" stroke-width="1.3" stroke-linecap="round">
        <path d="M24 214 C24 170 40 132 70 104 C92 84 120 70 150 62"/>
        <path d="M44 160 C30 150 30 132 44 128 C54 126 58 138 50 142"/><path d="M66 112 C56 96 64 82 78 86 C88 90 84 102 76 100"/>
        <path d="M104 78 C100 64 112 56 122 62 C130 68 122 78 116 74"/><path d="M34 196 C22 186 26 172 36 172"/></g>
      <g fill="url(#${uid}-fr)">${[[44, 160, -30], [66, 112, -50], [104, 78, -70], [138, 64, -80], [30, 190, -10]].map(([x, y, r]) => `<path transform="translate(${x} ${y}) rotate(${r})" d="M0 0 C3 -6 9 -7 12 -4 C9 -1 4 1 0 0Z"/>`).join('')}
        ${[[50, 142], [76, 100], [116, 74], [36, 172]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6"/><circle cx="${x}" cy="${y}" r="1.1" fill="${gem}"/>`).join('')}</g>`;
    const pillar = (x) => `<g><rect x="${x}" y="232" width="22" height="292" fill="url(#${uid}-frv)"/>
        <rect x="${x + 3}" y="250" width="16" height="256" fill="url(#${uid}-chev)" opacity="0.9"/>
        <rect x="${x + 3}" y="250" width="16" height="256" fill="none" stroke="${fd}" stroke-width="0.6"/>
        <path d="M${x - 6} 232 H${x + 28} L${x + 24} 224 C${x + 20} 214 ${x + 2} 214 ${x - 2} 224Z" fill="url(#${uid}-fr)"/>
        <path d="M${x - 2} 224 C${x + 2} 216 ${x + 20} 216 ${x + 24} 224" fill="none" stroke="${fd}" stroke-width="0.7"/>
        ${[0, 1, 2, 3, 4].map((i) => `<path d="M${x + 1 + i * 5} 224 q2.5 -6 5 0" fill="none" stroke="${fd}" stroke-width="0.5"/>`).join('')}
        <rect x="${x - 6}" y="230" width="34" height="4" fill="${fa}"/>
        <ellipse cx="${x + 11}" cy="241" rx="4" ry="5.4" fill="${gem}" stroke="${fa}" stroke-width="1"/>
        <path d="M${x - 6} 524 H${x + 28} L${x + 30} 536 H${x - 8}Z" fill="url(#${uid}-fr)"/><rect x="${x - 4}" y="518" width="30" height="6" fill="${fb}"/>
        <ellipse cx="${x + 11}" cy="512" rx="3.4" ry="4.4" fill="${gem}" stroke="${fa}" stroke-width="0.8"/></g>`;
    let beads = '';
    { const bz = (t, a, b, c, d) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;
      const x0 = 40, x1 = 350, ys = 232, yt = 66, cx = 195, w = x1 - x0;
      for (let side = 0; side < 2; side++) for (let i = 0; i <= 34; i++) {
        const t = i / 34, xs = side ? [x1, x1, cx + w * 0.18, cx] : [x0, x0, cx - w * 0.18, cx], yv = [ys, ys - (ys - yt) * 0.62, yt + 18, yt];
        beads += `<circle cx="${f1(bz(t, ...xs))}" cy="${f1(bz(t, ...yv))}" r="${i % 2 ? 0.9 : 1.5}" fill="${i % 2 ? '#fff6e0' : fa}"/>`;
      } }
    return `<svg class="rr-art" viewBox="0 30 390 520" preserveAspectRatio="xMidYMid meet" ${X} role="img" aria-label="${esc(o.photo ? 'Your photo in a carved gold arch' : t.alt)}">
      <defs>
        <linearGradient id="${uid}-fr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${fa}"/><stop offset=".35" stop-color="${g}"/><stop offset=".55" stop-color="${fb}"/><stop offset=".8" stop-color="${shade(g, 0.35)}"/><stop offset="1" stop-color="${fb}"/></linearGradient>
        <linearGradient id="${uid}-frv" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${fd}"/><stop offset=".3" stop-color="${fa}"/><stop offset=".55" stop-color="${g}"/><stop offset="1" stop-color="${fd}"/></linearGradient>
        <pattern id="${uid}-chev" width="16" height="10" patternUnits="userSpaceOnUse"><path d="M0 8 L8 2 L16 8" fill="none" stroke="${fd}" stroke-width="1"/><circle cx="8" cy="7" r="1" fill="${shade(g, 0.55)}"/></pattern>
        <pattern id="${uid}-jl" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M8 0 L16 8 L8 16 L0 8Z" fill="none" stroke="${g}" stroke-width="0.6" opacity="0.35"/><circle cx="8" cy="8" r="1.3" fill="${g}" opacity="0.3"/></pattern>
        <radialGradient id="${uid}-lamp"><stop offset="0" stop-color="#fff1c0" stop-opacity=".95"/><stop offset=".35" stop-color="#ffcf6e" stop-opacity=".5"/><stop offset="1" stop-color="#ff9b3a" stop-opacity="0"/></radialGradient>
        <radialGradient id="${uid}-vg" cx=".5" cy=".55" r=".62"><stop offset=".72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient>
        <clipPath id="${uid}-cl"><path d="${arch}"/></clipPath>
      </defs>
      ${live ? '' : `<rect x="0" y="30" width="390" height="520" fill="${p.bg}"/><rect x="0" y="30" width="390" height="520" fill="url(#${uid}-jl)"/>`}
      <rect x="10" y="38" width="370" height="504" fill="none" stroke="${g}" stroke-width="1.4"/><rect x="15" y="43" width="360" height="494" fill="none" stroke="${g}" stroke-width="0.6" opacity="0.8"/>
      ${vine}<g transform="translate(390 0) scale(-1 1)">${vine}</g>
      <g clip-path="url(#${uid}-cl)"><rect x="40" y="60" width="310" height="470" fill="#2a1c3e"/>${scene}<rect x="40" y="60" width="310" height="470" fill="url(#${uid}-vg)"/></g>
      <path d="${archPath(40, 350, 232, 66, 524)}" fill="none" stroke="url(#${uid}-fr)" stroke-width="12"/>
      ${beads}
      <path d="${arch}" fill="none" stroke="url(#${uid}-fr)" stroke-width="4"/>
      ${cusps(46, 344, 230, 74, 5, p.bg, 17)}
      <path d="${arch}" fill="none" stroke="${fa}" stroke-width="1"/>
      <path d="${archPath(31, 359, 234, 54, 530)}" fill="none" stroke="${g}" stroke-width="1.4"/>
      ${pillar(24)}${pillar(344)}
      <g transform="translate(195 46)"><path d="M0 -14 C7 -5 7 5 0 12 C-7 5 -7 -5 0 -14Z" fill="url(#${uid}-fr)"/><circle cy="-18" r="3" fill="${g}"/><ellipse cy="0" rx="2.4" ry="3.6" fill="${gem}"/>
        <g fill="${g}">${paisley(-24, 0, 0.6, g)}<g transform="scale(-1 1)">${paisley(-24, 0, 0.6, g)}</g></g>
        <path d="M-60 14 C-40 4 -20 10 -8 14 M60 14 C40 4 20 10 8 14" stroke="${g}" stroke-width="1" fill="none"/></g>
    </svg>`;
  }

  /* Still picture of one style, for gallery tiles, the share card, print and link previews:
   * a painted card ('floral' | 'arch') on the colourway's background, or the arch scene ('' / 'scene'). */
  const CARD_STYLES = ['floral', 'arch', 'scene'];
  // the painting styles a host can pick for one design (Royal Rajasthan: three; the Royal collection: one)
  const stylesOf = (t) => (t && t.cardStyles) || CARD_STYLES;
  function heroFor(t, p, card, uid, o) {
    if (t.cardStyles && !(t.cards && t.cards[card])) card = t.cardStyles[0];
    const c = t.cards && t.cards[card];
    if (!c) return artSVG(t, p, { mode: 'thumb', uid: uid || 'rrt' });
    const src = (window.IXHeritageThumbs && IXHeritageThumbs[t.key + ':' + card]) || BASE + c.file;
    const g = p.gold || p.accent;
    return `<svg class="rr-art" viewBox="0 30 390 520" preserveAspectRatio="xMidYMid meet" ${X} role="img" aria-label="${esc(c.alt)}">
      <rect x="0" y="30" width="390" height="520" fill="${p.bg}"/>
      <rect x="10" y="38" width="370" height="504" fill="none" stroke="${g}" stroke-width="1.4"/>
      <image href="${esc(src)}" x="31" y="40" width="333" height="500" preserveAspectRatio="xMidYMid slice"/>
      <rect x="31" y="40" width="333" height="500" fill="none" stroke="${g}" stroke-width="1"/>
      <text x="${f1(31 + 333 * (c.names[2] + c.names[3]) / 200)}" y="${f1(40 + 500 * (c.names[0] + c.names[1]) / 200)}" text-anchor="middle" dominant-baseline="middle" font-family="'IX Great Vibes','Great Vibes',cursive" font-size="${card === 'arch' ? 27 : 34}" fill="${c.ink}">${esc(o && o.words || "You're invited")}</text>
    </svg>`;
  }

  // Section divider and corner ornaments in the template's colours
  const dividerSVG = (p) => { const g = p.gold || p.accent; return `<svg viewBox="0 0 200 26" ${X} aria-hidden="true"><path d="M0 13 H70 M130 13 H200" stroke="${g}" stroke-width="0.8"/><g transform="translate(100 13)" fill="${g}">${paisley(-18, -6, 0.5, g)}<g transform="scale(-1 1)">${paisley(-18, -6, 0.5, g)}</g><circle r="2.6"/></g></svg>`; };
  const cornerSVG = (p) => { const g = p.gold || p.accent; return `<svg viewBox="0 0 60 60" ${X} aria-hidden="true"><g fill="none" stroke="${g}" stroke-width="1.2"><path d="M4 56 V4 H56"/><path d="M10 50 V10 H50"/></g><path d="M10 10 C24 14 30 26 26 38 C20 30 16 22 10 10Z" fill="${g}" opacity="0.8"/><circle cx="18" cy="18" r="2.4" fill="${g}"/></svg>`; };


  // Carved haveli doors for the opening: lacquered wood in the template colour, brass studs,
  // cusped arch panels, a jaali panel and a ring knocker on the inner edge.
  // Revision 4b: AI-painted palace gate (maroon and gilded doors with elephants, peacocks, mirror work
  // and a marigold toran), split down the centre. Each door keeps its seam edge and the top of the arch;
  // a narrow phone crops the outer pillars. The drawn doors below stay as the fallback for other templates.
  const GATE = { left: BASE + 'royal-rajasthan-gate/left.webp', right: BASE + 'royal-rajasthan-gate/right.webp' };
  const gateOf = (t) => (t && t.gate) || GATE;
  function gateSVG(p, right, t) {
    const gt = gateOf(t);
    return `<svg viewBox="0 0 512 1536" preserveAspectRatio="${right ? 'xMinYMin' : 'xMaxYMin'} slice" ${X} aria-hidden="true">
      <rect width="512" height="1536" fill="${p.accent2 || '#5a1018'}"/>
      <image href="${esc(right ? gt.right : gt.left)}" x="0" y="0" width="512" height="1536" preserveAspectRatio="none"/>
      <rect x="${right ? 0 : 506}" y="0" width="6" height="1536" fill="#000" opacity=".28"/>
    </svg>`;
  }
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
  // Decode the four big layers while the guest still sees the closed doors, so the scene is
  // ready the moment the doors open (WebKit otherwise decodes them all at that moment).
  const warmed = {};
  function warm(t, painted) {
    const k = t.key + (painted ? ':painted' : '');
    if (warmed[k] || typeof Image === 'undefined') return; warmed[k] = true;
    (painted ? t.painted.layers : t.layers).forEach((n) => { const im = new Image(); im.src = layerURL(t, n, painted); if (im.decode) im.decode().catch(() => {}); });
  }
  function cardHTML(t, key, o) {
    const c = t.cards[key];
    const line = o.line || t.line[o.lang] || t.line.en;
    const z = c.names, w = c.words;
    const n = String(o.title || '').length, fit = n > 30 ? ' rr-xlong' : n > 18 ? ' rr-long' : '';
    const lamps = c.lamps.map(([x, y, s], i) => `<span class="rr-lamp" style="left:${x}%;top:${y}%;--s:${s};--i:${i}"></span>`).join('');
    const wv = (c.wink ? `--ink:${c.wink};` : '') + (c.wgold ? `--cgold:${c.wgold};` : '');
    return `<section class="ix-hero rr-hero rr-cardhero rr-card-${key} rr-k-${t.key}${c.dark ? ' rr-card-dark' : ''}${c.wink ? ' rr-words-dark' : ''}" id="sec-opening" aria-label="${esc(o.title)}">
      <div class="rr-card" style="--ink:${c.ink};--cgold:${c.gold};--base:${c.base}"><div class="rr-card-in">
        <img class="rr-card-art" src="${esc(BASE + c.file)}" alt="${esc(c.alt)}" decoding="async" fetchpriority="high">
        <div class="rr-lamps" aria-hidden="true">${lamps}</div>
        <div class="rr-cz-names" style="top:${f1(z[0] * 1.5)}cqw;height:${f1((z[1] - z[0]) * 1.5)}cqw;left:${z[2]}%;right:${100 - z[3]}%">
          ${o.greet || ''}
          <p class="rr-line"${o.edLine || ''}>${esc(line)}</p>
          <h1 class="ix-title rr-title${fit}"${o.edTitle || ''}>${esc(o.title).replace(/&amp;/g, '<span class="rr-amp">&amp;</span>')}</h1>
        </div>
        <div class="rr-cz-words" style="${wv}--top:${w[0]};margin-left:${w[1]}%;margin-right:${100 - w[2]}%">
          ${o.sub || o.edSub ? `<p class="rr-sub"${o.edSub || ''}>${esc(o.sub)}</p>` : ''}
          <div class="rr-details">${o.details || ''}</div>
        </div>
      </div></div>
      ${o.scroll || ''}
    </section>`;
  }
  const cardOf = (t, o) => {
    const k = o.card !== undefined ? o.card : CARD_PREVIEW;
    if (o.photo || !t.cards) return '';
    return t.cards[k] ? k : t.cardStyles ? t.cardStyles[0] : '';
  };

  function heroHTML(o) {
    const t = templateOf(o.themeId); if (!t) return '';
    const ck = cardOf(t, o);
    if (ck) return cardHTML(t, ck, o);
    const painted = !o.photo && !!t.painted && (o.painted !== undefined ? !!o.painted : !VECTOR_PREVIEW);
    if (!o.photo) setTimeout(() => warm(t, painted), 0);
    const p = o.palette;
    const line = o.line || t.line[o.lang] || t.line.en;
    return `<section class="ix-hero rr-hero rr-k-${t.key}${o.photo ? ' rr-has-photo' : ''}${painted ? ' rr-painted' : ''}" id="sec-opening" aria-label="${esc(o.title)}">
      <div class="rr-stage">${artSVG(t, p, { mode: 'live', photo: o.photo, uid: 'rrh', painted })}</div>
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
          // gallery tiles and the default share picture show the first style (the floral card)
          hero: (p) => heroFor(t, p, t.cards ? stylesOf(t)[0] : '', 'rrt'),
          scene: (p) => `<svg viewBox="40 60 310 470" preserveAspectRatio="xMidYMid slice" ${X} aria-hidden="true"><rect x="40" y="60" width="310" height="470" fill="${p.bg}"/><image href="${esc(thumbURL(t))}" x="40" y="60" width="310" height="470" preserveAspectRatio="none" opacity="0.92"/></svg>`,
          divider: dividerSVG, corner: cornerSVG, door: (p, right) => gateSVG(p, right, t),
        },
        opener: t.opener, ambient: t.ambient, reveal: 'rise', heroPlace: 'center',
      }, { source: 'house' });
    });
  }

  window.IXHeritage = { TEMPLATES, is, templateOf, artSVG, heroHTML, layerURL, shade, VECTOR_PREVIEW, CARD_PREVIEW, CARD_STYLES, stylesOf, heroFor, GATE, gateOf };
  // fetch the gate early: it is the first thing a guest sees
  if (typeof Image !== 'undefined' && typeof location !== 'undefined' && /invite/.test(location.pathname)) [GATE.left, GATE.right].forEach((u) => { const im = new Image(); im.src = u; });
})();
