/* InviteX 4.0 shared design system (window.IXDS)
 *
 * One place for the rules every invitation design follows, so the 16 templates do not each
 * solve them again:
 *   - Accessible colour: text-only accent shades that reach 4.5:1 against the card, and a
 *     button shade that reaches 4.5:1 with its label. Artwork keeps the original colours.
 *   - Calm motion: decorative loops stop after 8 seconds, or as soon as the guest scrolls past
 *     the opening screen (whichever comes first). Reduced motion gets no loops at all.
 *   - Artwork tokens for the v4 painted templates (js/motion/v4.js): layers, text-safe zones,
 *     typography and responsive WebP sources.
 * Pure functions apart from calm(); no network, no storage.
 */
(function () {
  'use strict';
  const MIN = 4.5;
  const hex = (c) => {
    let s = String(c || '').trim();
    const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(s);
    if (m) return [+m[1], +m[2], +m[3]];
    s = s.replace('#', '');
    if (s.length === 3) s = s.split('').map((x) => x + x).join('');
    if (!/^[0-9a-f]{6}/i.test(s)) return null;
    return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
  };
  const toHex = (rgb) => '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const lum = (rgb) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]); };
  function contrast(a, b) {
    const x = hex(a), y = hex(b); if (!x || !y) return 21;
    const l1 = lum(x), l2 = lum(y);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // Moves `colour` towards black (on light backgrounds) or white (on dark ones) in small steps
  // until it reaches `min`:1 against every background given. Keeps the hue as far as it can.
  function readable(colour, backgrounds, min = MIN) {
    const c = hex(colour); const bgs = (backgrounds || []).map(hex).filter(Boolean);
    if (!c || !bgs.length) return colour;
    const worst = (rgb) => Math.min(...bgs.map((b) => contrast(toHex(rgb), toHex(b))));
    if (worst(c) >= min) return toHex(c);
    const dark = bgs.reduce((a, b) => a + lum(b), 0) / bgs.length < 0.25;
    const target = dark ? [255, 255, 255] : [0, 0, 0];
    for (let t = 0.04; t <= 1.001; t += 0.04) { const n = mix(c, target, t); if (worst(n) >= min) return toHex(n); }
    return toHex(target);
  }
  // Palette → the accessible tokens the guest page uses for words (CSS custom properties).
  function tokens(p) {
    const bg = p.bg || '#ffffff', bg2 = p.bg2 || bg;
    // a little headroom over 4.5:1, because on the opening screen the words often sit over artwork
    const accentText = readable(p.accent, [bg, bg2], 5);
    const goldText = readable(p.gold || p.accent, [bg, bg2], 5);
    const mutedText = readable(p.muted || p.text, [bg, bg2], 5);
    const on = p.onAccent || '#ffffff';
    // the button keeps its label colour and moves its own fill until the label reads at 4.5:1
    let btn = hex(p.accent) ? toHex(hex(p.accent)) : '#333333';
    if (contrast(btn, on) < MIN) {
      const onDark = lum(hex(on) || [255, 255, 255]) > 0.5;
      const c = hex(btn), target = onDark ? [0, 0, 0] : [255, 255, 255];
      for (let t = 0.04; t <= 1.001; t += 0.04) { const n = toHex(mix(c, target, t)); if (contrast(n, on) >= MIN) { btn = n; break; } }
    }
    return { '--accent-text': accentText, '--gold-text': goldText, '--muted-text': mutedText, '--accent-btn': btn, '--on-accent-btn': on };
  }
  function report(p) {
    const t = tokens(p), bg = p.bg, bg2 = p.bg2 || p.bg;
    const r = (a) => Math.min(contrast(a, bg), contrast(a, bg2));
    return { accentBefore: +r(p.accent).toFixed(2), accentText: +r(t['--accent-text']).toFixed(2), body: +r(p.text).toFixed(2), button: +contrast(t['--accent-btn'], t['--on-accent-btn']).toFixed(2) };
  }

  /* Calm motion. Adds `ix-calm` to <body> 8 s after `start()`, or at once when the opening
   * screen (#sec-opening) leaves the screen. CSS (css/design-system.css) then fades the falling /
   * twinkling layer away and stops every looping decoration. A new start() (for example after the
   * guest taps Open) gives the opening scene its own 8 seconds again. */
  const CALM_MS = 8000;
  const calmState = { timer: 0, io: null };
  function calm(opts = {}) {
    const body = document.body;
    clearTimeout(calmState.timer);
    if (calmState.io) { calmState.io.disconnect(); calmState.io = null; }
    body.classList.remove('ix-calm');
    if (opts.off) return;
    const ms = opts.ms || CALM_MS;
    calmState.timer = setTimeout(() => body.classList.add('ix-calm'), ms);
    const hero = document.getElementById('sec-opening');
    if (hero && 'IntersectionObserver' in window) {
      calmState.io = new IntersectionObserver((ents) => ents.forEach((e) => { if (!e.isIntersecting && !document.getElementById('opener')) body.classList.add('ix-calm'); }), { threshold: 0 });
      calmState.io.observe(hero);
    }
  }

  window.IXDS = { VERSION: '4.0.0', MIN_CONTRAST: MIN, CALM_MS, contrast, readable, tokens, report, calm };
})();
