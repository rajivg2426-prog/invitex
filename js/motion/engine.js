/* InviteX Premium Motion Engine (window.IXMotion)
 *
 * One reusable engine for animated invitation designs. A design is a plain
 * "spec" object: name, occasions, palettes, fonts, artwork, an opening scene,
 * an ambient effect and a section reveal style. The engine
 *   - validates the spec (validate),
 *   - registers it as a normal InviteX theme, so the editor, the guest page,
 *     the share card and the WhatsApp preview all keep working (register),
 *   - draws the full-screen opening scene and plays it (openerHTML / play),
 *   - runs a light ambient layer on the guest page (ambient),
 *   - draws small looping live previews for the gallery (miniStage / animate).
 *
 * House designs (js/motion/designs.js) may give artwork as functions of the
 * palette. Marketplace designers will send JSON: artwork as SVG strings with
 * {{accent}}-style colour tokens. JSON artwork is sanitised (no scripts, no
 * event handlers, no external links or images) before it is ever shown, and
 * designer specs may only use the scenes, ambients and reveals listed below,
 * so a design can never run its own code on a guest's phone.
 *
 * Everything is CSS animation on a handful of elements (no canvas, no
 * libraries). It respects "reduce motion", the host's "Animation: none"
 * setting, print, and pauses ambient effects when the page is hidden.
 */
(function () {
  'use strict';

  const ENGINE_VERSION = '1.0.0';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------------- vocabulary ---------------- */
  const SCENES = {
    envelope: { name: 'Envelope & wax seal', family: 'letter', dur: 2600 },
    'palace-doors': { name: 'Palace doors', family: 'doors', dur: 2600 },
    scroll: { name: 'Royal scroll unrolls', family: 'letter', dur: 2600 },
    trifold: { name: 'Folded love letter', family: 'letter', dur: 2600 },
    'foil-frame': { name: 'Gold foil frame draws in', family: 'reveal', dur: 2800 },
    curtain: { name: 'Velvet stage curtains', family: 'doors', dur: 2600 },
    toran: { name: 'Marigold toran & doors', family: 'doors', dur: 2800 },
    lotus: { name: 'Diya & lotus bloom', family: 'light', dur: 3000 },
    giftbox: { name: 'Gift box pops open', family: 'party', dur: 2600 },
    mist: { name: 'Mountain mist parts', family: 'reveal', dur: 2800 },
    blinds: { name: 'Executive blinds', family: 'reveal', dur: 2200 },
    countdown: { name: '3-2-1 launch', family: 'party', dur: 3400 },
  };
  const FAMILIES = [['letter', 'Envelopes & letters'], ['doors', 'Doors & curtains'], ['light', 'Light & bloom'], ['party', 'Celebration pop'], ['reveal', 'Elegant reveal']];
  const AMBIENTS = {
    none: { name: 'None' },
    petals: { name: 'Falling rose petals', shape: 'petal', move: 'fall' },
    marigold: { name: 'Falling marigold petals', shape: 'petal', move: 'fall' },
    sparkles: { name: 'Gold dust', shape: 'star', move: 'twinkle' },
    fireflies: { name: 'Fireflies', shape: 'orb', move: 'drift' },
    hearts: { name: 'Floating hearts', shape: 'heart', move: 'rise' },
    shimmer: { name: 'Soft shimmer', shape: 'orb', move: 'twinkle' },
    stars: { name: 'Twinkling stars', shape: 'star', move: 'twinkle' },
    embers: { name: 'Rising diya embers', shape: 'orb', move: 'rise' },
    confetti: { name: 'Confetti', shape: 'rect', move: 'fall' },
    snow: { name: 'Snowfall', shape: 'dot', move: 'fall' },
    lines: { name: 'Light lines', shape: 'line', move: 'drift' },
    warp: { name: 'Star streaks', shape: 'line', move: 'rise' },
  };
  const REVEALS = { rise: 'Rise up', bloom: 'Bloom', slide: 'Slide in', zoom: 'Zoom', ink: 'Ink reveal', fade: 'Fade' };
  const HERO_PLACES = ['bottom', 'top', 'center', 'badge'];
  const PAL_KEYS = ['bg', 'bg2', 'surface', 'text', 'muted', 'accent', 'accent2', 'gold', 'onAccent'];
  const COLOUR = /^(#[0-9a-f]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(,\s*(0|1|0?\.\d+)\s*)?\))$/i;
  const ID = /^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/;
  const OCCASIONS = ['wedding', 'engagement', 'reception', 'birthday', 'anniversary', 'housewarming', 'religious', 'festival', 'family', 'corporate', 'conference', 'launch', 'school', 'farewell', 'community'];

  /* ---------------- SVG safety (for designer artwork) ---------------- */
  function sanitizeSVG(svg) {
    let s = String(svg || '');
    if (s.length > 60000) return '';
    s = s.replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<\?[\s\S]*?\?>/g, '')
      .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '')
      .replace(/<\s*(script|style|foreignObject|iframe|object)\b[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
      .replace(/<\s*(script|foreignObject|iframe|object|embed|image|img|audio|video|style|link|meta|a|animate|set|animateTransform|animateMotion|use)\b[\s\S]*?(<\/\s*\1\s*>|\/>|>)/gi, '')
      .replace(/<\s*\/\s*(script|foreignObject|iframe|object|embed|image|img|audio|video|style|link|meta|a|animate|set|animateTransform|animateMotion|use)\s*>/gi, '')
      .replace(/\s(on[a-z]+)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/\s(xlink:)?href\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/\sstyle\s*=\s*("[^"]*"|'[^']*')/gi, (m, v) => (/url\s*\(|expression|javascript:|@import/i.test(v) ? '' : m))
      .replace(/url\(\s*(?!#)[^)]*\)/gi, 'none')
      .replace(/javascript:/gi, '');
    const t = s.trim();
    return /^<svg[\s>]/i.test(t) && /<\/svg>$/i.test(t) ? t : '';
  }
  // {{accent}} → palette colour. Unknown tokens become transparent; values are re-checked.
  const tokens = (svg, p) => String(svg || '').replace(/\{\{\s*([a-zA-Z0-9]+)\s*\}\}/g, (m, k) => (PAL_KEYS.includes(k) && COLOUR.test(String(p[k] || p.accent || '')) ? (p[k] || p.accent) : 'transparent'));

  /* ---------------- validation ---------------- */
  function validate(spec, opts = {}) {
    const errors = [], warn = [];
    const designer = opts.source !== 'house';
    if (!spec || typeof spec !== 'object') return { ok: false, errors: ['Design is empty.'], warnings: [] };
    if (!ID.test(spec.id || '')) errors.push('id: 3–60 lowercase letters, numbers and hyphens.');
    if (!spec.name || String(spec.name).length > 60) errors.push('name: 1–60 characters.');
    if (!Array.isArray(spec.occasions) || !spec.occasions.length || spec.occasions.some((o) => !OCCASIONS.includes(o))) errors.push('occasions: pick from ' + OCCASIONS.join(', ') + '.');
    if (!Array.isArray(spec.palettes) || spec.palettes.length < 1 || spec.palettes.length > 4) errors.push('palettes: 1 to 4 colour sets.');
    else spec.palettes.forEach((p, i) => {
      if (!p || !p.name) errors.push(`palettes[${i}].name is missing.`);
      ['bg', 'bg2', 'text', 'muted', 'accent', 'accent2'].forEach((k) => { if (!COLOUR.test(String((p || {})[k] || ''))) errors.push(`palettes[${i}].${k} must be a colour like #aa3355.`); });
      ['surface', 'gold', 'onAccent'].forEach((k) => { if (p && p[k] != null && !COLOUR.test(String(p[k]))) errors.push(`palettes[${i}].${k} must be a colour.`); });
      if (p && COLOUR.test(p.bg || '') && COLOUR.test(p.text || '') && contrast(p.bg, p.text) < 4.5) warn.push(`palettes[${i}]: text on background is hard to read (contrast ${contrast(p.bg, p.text).toFixed(1)}:1, aim for 4.5).`);
    });
    const f = spec.fonts || {};
    ['script', 'head', 'body'].forEach((k) => { if (!f[k] || !/^[A-Za-z0-9 ]{2,40}$/.test(f[k])) errors.push(`fonts.${k}: a Google font name.`); });
    if (window.IXT && IXT.FONT_CHOICES) ['script', 'head', 'body'].forEach((k) => { const all = [].concat(IXT.FONT_CHOICES.script, IXT.FONT_CHOICES.head, IXT.FONT_CHOICES.body); if (f[k] && !all.includes(f[k])) warn.push(`fonts.${k} "${f[k]}" is not in the InviteX font list, so a fallback font is used.`); });
    const op = spec.opener || {};
    if (!SCENES[op.scene]) errors.push('opener.scene: one of ' + Object.keys(SCENES).join(', ') + '.');
    if (op.duration != null && !(op.duration >= 1200 && op.duration <= 4500)) errors.push('opener.duration: 1200–4500 ms (guests should not wait longer).');
    const am = spec.ambient || { kind: 'none' };
    if (!AMBIENTS[am.kind]) errors.push('ambient.kind: one of ' + Object.keys(AMBIENTS).join(', ') + '.');
    if (am.density != null && !(am.density >= 0 && am.density <= 30)) errors.push('ambient.density: 0–30 particles.');
    if (spec.reveal && !REVEALS[spec.reveal]) errors.push('reveal: one of ' + Object.keys(REVEALS).join(', ') + '.');
    if (spec.heroPlace && !HERO_PLACES.includes(spec.heroPlace)) errors.push('heroPlace: one of ' + HERO_PLACES.join(', ') + '.');
    const art = spec.art || {};
    if (!art.hero && !art.corner) errors.push('art: give at least a hero or a corner illustration.');
    if (designer && art.door) errors.push('art.door: only InviteX house designs draw their own doors; leave it out.');
    ['hero', 'corner', 'top', 'divider', 'scene'].forEach((k) => {
      const v = art[k];
      if (v == null || v === '') return;
      if (typeof v === 'function') { if (designer) errors.push(`art.${k}: designers send SVG text, not code.`); return; }
      if (typeof v !== 'string') { errors.push(`art.${k} must be SVG text.`); return; }
      if (!sanitizeSVG(v)) errors.push(`art.${k} is not a valid SVG (it must start with <svg and end with </svg>, under 60 KB).`);
      else if (sanitizeSVG(v).length < v.trim().length - 2) warn.push(`art.${k}: unsafe parts (scripts, links, images or event handlers) were removed.`);
    });
    if (spec.author && spec.author.type && !['house', 'designer'].includes(spec.author.type)) errors.push('author.type: house or designer.');
    if (designer && (!spec.author || spec.author.type !== 'designer' || !spec.author.name)) errors.push('author: designer specs need { type: "designer", id, name }.');
    // a designer can never replace a house design or a classic theme
    if (designer && spec.id && ((DESIGNS[spec.id] && DESIGNS[spec.id]._source === 'house') || (window.IXT && IXT.THEMES[spec.id] && !DESIGNS[spec.id]))) errors.push('id: "' + spec.id + '" is already used by an InviteX design. Use your own, e.g. d-yourname-' + spec.id + '.');
    return { ok: !errors.length, errors, warnings: warn };
  }
  function lum(h) {
    const m = /^#([0-9a-f]{6})/i.exec(h); if (!m) return 0.5;
    const n = parseInt(m[1], 16);
    return [n >> 16, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  }
  function contrast(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }

  /* ---------------- registry ---------------- */
  const DESIGNS = {};
  const order = [];
  function artFor(spec, p) {
    const a = spec.art || {}, house = spec._source === 'house';
    const one = (v) => (typeof v === 'function' ? (house ? v(p) : '') : v ? sanitizeSVG(tokens(v, p)) : '');
    const dividerFallback = `<svg viewBox="0 0 200 20" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M0 10 H80 M120 10 H200" stroke="${p.accent}" stroke-width="1"/><path d="M100 3 L107 10 L100 17 L93 10Z" fill="${p.accent}"/></svg>`;
    // house designs may also draw their own opening doors (left / right); designers get the standard doors
    const door = house && typeof a.door === 'function' ? (right) => a.door(p, right) : null;
    return { hero: one(a.hero), corner: one(a.corner), top: one(a.top), divider: one(a.divider) || dividerFallback, scene: one(a.scene), door };
  }
  function register(spec, opts = {}) {
    const source = opts.source || 'designer';
    const v = validate(spec, { source });
    if (!v.ok) { if (window.console) console.warn('IXMotion: design not registered', spec && spec.id, v.errors); return v; }
    const s = Object.assign({}, spec, { _source: source });
    s.opener = Object.assign({ duration: SCENES[spec.opener.scene].dur }, spec.opener);
    s.ambient = Object.assign({ kind: 'none', density: 14 }, spec.ambient || {});
    s.reveal = spec.reveal || 'rise';
    s.heroPlace = spec.heroPlace || 'bottom';
    s.author = spec.author || { type: source, name: source === 'house' ? 'InviteX Studio' : '' };
    DESIGNS[s.id] = s;
    if (!order.includes(s.id)) order.push(s.id);
    if (window.IXT) {
      const motifId = 'pm-' + s.id;
      IXT.registerMotif(motifId, (p) => artFor(s, p));
      IXT.registerDesign(s.id, {
        name: s.name, motif: motifId, opener: 'premium', premium: true, motion: true,
        fonts: Object.assign({}, s.fonts), palettes: s.palettes.map((p) => Object.assign({ surface: 'rgba(0,0,0,0.05)', onAccent: '#fff' }, p)),
        author: s.author, version: s.version || '1.0.0',
      });
    }
    return v;
  }
  // A designer's JSON text (or object) → validated, registered design.
  function fromJSON(json) {
    let spec;
    try { spec = typeof json === 'string' ? JSON.parse(json) : JSON.parse(JSON.stringify(json)); } catch (e) { return { ok: false, errors: ['Not valid JSON: ' + e.message], warnings: [] }; }
    return register(spec, { source: 'designer' });
  }
  const get = (id) => DESIGNS[id] || null;
  const list = () => order.map((id) => DESIGNS[id]);
  const isPremium = (themeId) => !!DESIGNS[themeId];
  // Gallery information for the design picker (occasions, style words, one-line description, animation family).
  function galleryMeta() {
    const meta = {}, style = {}, desc = {};
    list().forEach((s) => {
      meta[s.id] = { style: s.style || 'Premium animated', occ: s.occasions.slice(), tags: [s.tags || '', s.name, 'premium animated motion', SCENES[s.opener.scene].name, AMBIENTS[s.ambient.kind].name].join(' ').toLowerCase(), premium: true, family: SCENES[s.opener.scene].family };
      style[s.id] = (s.styles || []).slice();
      desc[s.id] = s.description || '';
    });
    return { meta, style, desc };
  }
  const sceneName = (themeId) => { const s = DESIGNS[themeId]; return s ? SCENES[s.opener.scene].name : ''; };
  const familyOf = (themeId) => { const s = DESIGNS[themeId]; return s ? SCENES[s.opener.scene].family : ''; };

  /* ---------------- scenes ----------------
   * Each scene is a few layered elements; css/motion.css animates them when the
   * opener gets the class "opening". Sizes use container query units (cqw/cqh),
   * so the same scene works full screen and inside a 160px gallery tile. */
  const B = (cls, inner = '', attr = '') => `<div class="${cls}"${attr}>${inner}</div>`;
  const SCENE_HTML = {
    envelope: (c) => B('pm-env', B('pm-env-back') + B('pm-env-letter', `<span class="pm-t">${esc(c.title)}</span>`) + B('pm-env-pocket') + B('pm-env-flap') + B('pm-wax', `<span>${esc(c.initial)}</span>`)),
    'palace-doors': (c) => B('pm-glow') + B('pm-door l', c.door ? c.door(0) : doorSVG(c.p, 0)) + B('pm-door r', c.door ? c.door(1) : doorSVG(c.p, 1)) + B('pm-arch', archSVG(c.p)),
    scroll: (c) => B('pm-scroll', B('pm-rod t') + B('pm-paper', `<span class="pm-t">${esc(c.title)}</span>`) + B('pm-rod b')),
    trifold: (c) => B('pm-tri', B('pm-tri-mid', `<span class="pm-t">${esc(c.title)}</span>`) + B('pm-tri-top') + B('pm-tri-bot') + B('pm-ribbon')),
    'foil-frame': (c) => B('pm-foil', `<svg viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden="true"><rect class="pm-foil-a" x="12" y="12" width="276" height="376" rx="6" pathLength="1"/><rect class="pm-foil-b" x="26" y="26" width="248" height="348" rx="3" pathLength="1"/></svg>` + B('pm-mono', `<span>${esc(c.initial)}</span>`) + B('pm-sheen')),
    curtain: (c) => B('pm-spot') + B('pm-cur l') + B('pm-cur r') + B('pm-valance'),
    toran: (c) => B('pm-wdoor l') + B('pm-wdoor r') + B('pm-garland', garlandSVG(c.p)),
    lotus: (c) => B('pm-halo') + B('pm-lotus', Array.from({ length: 8 }, (_, i) => `<i style="--i:${i}"></i>`).join('')) + B('pm-diya', B('pm-flame')),
    giftbox: (c) => B('pm-burst', Array.from({ length: 14 }, (_, i) => `<i style="--i:${i}"></i>`).join('')) + B('pm-box', B('pm-box-body') + B('pm-box-lid')),
    mist: (c) => B('pm-sun') + B('pm-mtn far') + B('pm-mtn near') + B('pm-cloud l') + B('pm-cloud r') + B('pm-cloud l2') + B('pm-cloud r2'),
    blinds: (c) => B('pm-blinds', Array.from({ length: 8 }, (_, i) => `<i style="--i:${i}"></i>`).join('')) + B('pm-sweep'),
    countdown: (c) => B('pm-streaks', Array.from({ length: 16 }, (_, i) => `<i style="--i:${i};left:${(i * 37) % 100}%"></i>`).join('')) + B('pm-count', '<b>3</b><b>2</b><b>1</b>') + B('pm-rocket', rocketSVG(c.p)) + B('pm-flash'),
  };
  function doorSVG(p, right) {
    const g = p.gold || p.accent;
    return `<svg viewBox="0 0 100 300" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="300" fill="${p.accent2}"/><rect x="8" y="40" width="84" height="250" rx="2" fill="none" stroke="${g}" stroke-width="2"/>
      ${[70, 150, 230].map((y) => `<rect x="18" y="${y - 22}" width="64" height="58" rx="3" fill="none" stroke="${g}" stroke-width="1.4"/><circle cx="50" cy="${y + 7}" r="12" fill="none" stroke="${g}" stroke-width="1"/><path d="M50 ${y - 5} l5 12 l-5 12 l-5 -12z" fill="${g}" opacity=".7"/>`).join('')}
      <circle cx="${right ? 14 : 86}" cy="165" r="5" fill="${g}"/><circle cx="${right ? 14 : 86}" cy="165" r="9" fill="none" stroke="${g}"/></svg>`;
  }
  function archSVG(p) {
    const g = p.gold || p.accent;
    return `<svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0 H200 V60 H190 Q100 -20 10 60 H0Z" fill="${p.bg2}"/><path d="M10 60 Q100 -20 190 60" fill="none" stroke="${g}" stroke-width="2"/>${Array.from({ length: 9 }, (_, i) => `<circle cx="${20 + i * 20}" cy="8" r="3" fill="${g}"/>`).join('')}</svg>`;
  }
  function garlandSVG(p) {
    const strands = [10, 30, 50, 70, 90].map((x, i) => {
      const n = i % 2 ? 7 : 9;
      return Array.from({ length: n }, (_, k) => `<circle cx="${x}" cy="${8 + k * 9}" r="${4.2 - k * 0.12}" fill="${k % 3 === 2 ? '#e8590c' : '#f59f00'}"/><circle cx="${x}" cy="${8 + k * 9}" r="1.6" fill="#c2410c"/>`).join('') + `<path d="M${x - 4} ${12 + n * 9} q4 8 8 0" fill="${p.accent2}"/>`;
    }).join('');
    return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMin meet" aria-hidden="true"><path d="M0 4 Q50 16 100 4" stroke="${p.accent2}" stroke-width="3" fill="none"/>${strands}</svg>`;
  }
  function rocketSVG(p) {
    return `<svg viewBox="0 0 60 140" aria-hidden="true"><path d="M30 4 C48 24 50 60 44 96 H16 C10 60 12 24 30 4Z" fill="${p.text}"/><circle cx="30" cy="48" r="8" fill="${p.accent}" stroke="${p.bg}" stroke-width="3"/><path d="M16 80 L4 106 L16 100Z M44 80 L56 106 L44 100Z" fill="${p.accent2}"/><path class="pm-exhaust" d="M20 98 Q30 140 40 98Z" fill="${p.gold || p.accent}"/></svg>`;
  }

  // Full-screen opening overlay. Keeps the ids the guest page and tests rely on (#opener, #openBtn).
  function openerHTML(themeId, o) {
    const s = DESIGNS[themeId]; if (!s) return '';
    const art = artFor(s, o.palette);
    const c = { p: o.palette, title: o.title || 'Invitation', initial: (o.title || 'I').trim().charAt(0) || 'I', door: art.door };
    return `<div class="ix-opener op-premium pm-opener pm-s-${s.opener.scene}" id="opener" data-design="${esc(s.id)}" style="--pm-dur:${s.opener.duration}ms">
      <div class="pm-stage" aria-hidden="true">
        <div class="pm-bg"></div>
        ${art.scene ? `<div class="pm-scene-art">${art.scene}</div>` : ''}
        ${SCENE_HTML[s.opener.scene](c)}
        ${o.ambient === false ? '' : ambientHTML(s, o.palette, Math.min(12, s.ambient.density))}
      </div>
      <div class="ix-op-center pm-cta">
        ${o.greet || ''}
        <p class="pm-kicker">${esc(o.kicker || '')}</p>
        ${o.facts || ''}
        <button type="button" class="ix-btn ix-btn-primary ix-op-btn" id="openBtn">${esc(o.openLabel || 'Open invitation')}</button>
        <p class="ix-op-hint">${esc(o.hint || '')}</p>
      </div></div>`;
  }
  // Plays the opening. Resolves when it has finished; reduced motion skips straight to the end.
  function play(el, opts = {}) {
    const s = DESIGNS[el && el.dataset.design];
    const reduced = opts.reduced || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (reduced) el.classList.add('pm-reduced');
    el.classList.add('opening');
    // Reduced motion: no scene to wait for, so show the card straight away (a short fade covers the swap).
    if (reduced) return new Promise((res) => setTimeout(res, 120));
    const dur = s ? s.opener.duration : 1300;
    return new Promise((res) => setTimeout(res, dur + 150));
  }

  /* ---------------- ambient particles ---------------- */
  // Deterministic pseudo-random numbers, so a design looks the same every time (and in screenshots).
  const rnd = (seed) => { let x = seed * 9301 + 49297; return () => { x = (x * 9301 + 49297) % 233280; return x / 233280; }; };
  function ambientHTML(s, p, n) {
    const a = AMBIENTS[s.ambient.kind];
    if (!a || !a.shape || !n) return '';
    const cols = (s.ambient.colors || ['accent', 'gold', 'accent2']).map((k) => (PAL_KEYS.includes(k) ? p[k] || p.accent : COLOUR.test(k) ? k : p.accent));
    const r = rnd(s.id.length * 31 + n);
    let out = '';
    for (let i = 0; i < n; i++) {
      const size = (a.shape === 'line' ? 22 : 6) + r() * (a.shape === 'line' ? 40 : 10);
      out += `<i class="pm-p pm-${a.shape}" style="--x:${(r() * 100).toFixed(1)}%;--y:${(r() * 100).toFixed(1)}%;--s:${size.toFixed(1)}px;--d:${(5 + r() * 7).toFixed(2)}s;--w:${(-r() * 12).toFixed(2)}s;--r:${Math.round(r() * 360)}deg;--c:${cols[i % cols.length]}"></i>`;
    }
    return `<div class="pm-amb pm-m-${a.move}" aria-hidden="true">${out}</div>`;
  }
  // The ambient layer on the guest page (fixed, behind the content, never catches taps).
  function ambient(container, themeId, palette, opts = {}) {
    const s = DESIGNS[themeId];
    const old = container.querySelector(':scope > .pm-amb-page'); if (old) old.remove();
    if (!s || s.ambient.kind === 'none' || opts.off) return () => {};
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
    const n = Math.round(Math.min(30, s.ambient.density) * (innerWidth < 600 ? 0.6 : 1));
    const wrap = document.createElement('div');
    wrap.className = 'pm-amb-page';
    wrap.innerHTML = ambientHTML(s, palette, n);
    container.prepend(wrap);
    const vis = () => wrap.classList.toggle('paused', document.hidden);
    document.addEventListener('visibilitychange', vis);
    return () => { document.removeEventListener('visibilitychange', vis); wrap.remove(); };
  }
  // Body classes for the guest page: section reveal style and where the hero artwork sits.
  const bodyClasses = (themeId) => { const s = DESIGNS[themeId]; return s ? ['pm-design', 'pm-reveal-' + s.reveal, 'pm-hero-' + s.heroPlace, 'pm-d-' + s.id] : []; };

  /* ---------------- live previews (gallery tiles, quick look) ---------------- */
  function miniStage(themeId, o) {
    const s = DESIGNS[themeId]; if (!s) return '';
    const p = o.palette, art = artFor(s, p);
    const c = { p, title: o.title || 'You are invited', initial: (o.title || 'Y').trim().charAt(0), door: art.door };
    return `<span class="pm-mini pm-opener pm-s-${s.opener.scene}" data-pm-mini="${esc(s.id)}" style="--pm-dur:${s.opener.duration}ms;--bg:${p.bg};--bg2:${p.bg2};--text:${p.text};--muted:${p.muted};--accent:${p.accent};--accent2:${p.accent2};--gold:${p.gold || p.accent};--on-accent:${p.onAccent || '#fff'};--f-script:'${esc(s.fonts.script)}',cursive;--f-head:'${esc(s.fonts.head)}',serif" aria-hidden="true">
      <span class="pm-face pm-hp-${s.heroPlace}">
        ${art.hero ? `<span class="pm-face-hero">${art.hero}</span>` : ''}
        ${art.corner ? `<span class="pm-face-c tl">${art.corner}</span><span class="pm-face-c tr">${art.corner}</span>` : ''}
        <span class="pm-face-txt"><small>${esc(o.kicker || 'You are invited')}</small><b>${esc(c.title)}</b><span class="pm-face-div">${art.divider}</span><small>${esc(o.date || 'Sat · 14 Feb')}</small></span>
      </span>
      <span class="pm-stage"><span class="pm-bg"></span>${art.scene ? `<span class="pm-scene-art">${art.scene}</span>` : ''}${SCENE_HTML[s.opener.scene](c)}</span>
      ${ambientHTML(s, p, 8)}
      <span class="pm-badge">✦ ${esc(SCENES[s.opener.scene].name)}</span>
    </span>`;
  }
  // Loops every mini preview while it is on screen: closed → opening → card → closed …
  // Off screen, hidden tabs and "reduce motion" show the finished card and stop.
  let io = null;
  function animate(root) {
    const els = [...(root || document).querySelectorAll('[data-pm-mini]')];
    const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    els.forEach((el) => {
      if (el.dataset.pmOn) return; el.dataset.pmOn = '1';
      if (reduced) { el.classList.add('opening', 'pm-done', 'pm-reduced'); return; }
    });
    if (reduced) return;
    if (!io && 'IntersectionObserver' in window) io = new IntersectionObserver((ents) => ents.forEach((en) => (en.isIntersecting ? loop(en.target) : stop(en.target))), { threshold: 0.35 });
    els.forEach((el) => (io ? io.observe(el) : loop(el)));
  }
  function loop(el) {
    if (el._pm) return;
    const s = DESIGNS[el.dataset.pmMini]; if (!s) return;
    const cycle = () => {
      if (!el.isConnected) return stop(el);
      if (document.hidden) { el._pm = setTimeout(cycle, 1500); return; }
      el.classList.remove('opening', 'pm-done');
      void el.offsetWidth; // restart the animations
      el._pm = setTimeout(() => {
        el.classList.add('opening');
        el._pm = setTimeout(() => { el.classList.add('pm-done'); el._pm = setTimeout(cycle, 2200); }, s.opener.duration);
      }, 900);
    };
    cycle();
  }
  function stop(el) { clearTimeout(el._pm); el._pm = null; el.classList.add('opening', 'pm-done'); }

  window.IXMotion = {
    VERSION: ENGINE_VERSION, SCENES, FAMILIES, AMBIENTS, REVEALS, HERO_PLACES, OCCASIONS,
    validate, register, fromJSON, sanitizeSVG, contrast, get, list, isPremium, galleryMeta, sceneName, familyOf,
    openerHTML, play, ambient, bodyClasses, miniStage, animate,
  };
})();
