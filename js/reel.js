/* InviteX Reel video (window.IXReel)
 *
 * Turns an invitation into a 15, 20 or 30 second vertical video (1080×1920, 30 fps) for Instagram
 * Reels and WhatsApp Status. Everything happens in the host's own browser: the frames are drawn on a
 * canvas and saved as an MP4 (H.264 video, AAC sound) with Mediabunny (js/vendor/mediabunny), which is
 * loaded only when a host presses "Make reel video". No server, no cost per video, and the photos never
 * leave the device.
 *
 * Browsers without WebCodecs H.264 fall back to recording the canvas in real time with MediaRecorder
 * (MP4 where the browser can, otherwise WebM, which the host is told about).
 *
 * The reel, scene by scene (lengths scale with the chosen duration):
 *   1. names: the painted design (InviteX 4.0 artwork, or the design's colours and motif) slowly zooms,
 *      and the family line, the names and the main date rise in on a paper panel,
 *   2. photos: a slideshow (slow zoom and pan, captions) or a collage of up to three photos at a time,
 *      or, with no photos, the welcome line,
 *   3. events: date, time and venue for each event (or the main event and "and N more"),
 *   4. end card: "You're invited", the names, "Tap the link to RSVP" and the invitation link.
 * Gold sparkles drift over the whole reel. All words are in the language picked on the Share page.
 *
 * API:
 *   IXReel.prepare(inv, { lang, link, style, seconds, resolve }) -> plan (loads fonts and pictures)
 *   IXReel.draw(ctx, plan, t)            draws the frame at t seconds (ctx sized 1080×1920 or scaled)
 *   IXReel.preview(canvas, plan)         plays the reel silently on a canvas; returns stop()
 *   IXReel.make(plan, { music, onProgress, signal }) -> { blob, type, ext, seconds, audio, encoder }
 *   IXReel.photosOf(inv)                 the photo refs a reel can use
 */
(function () {
  'use strict';
  const W = 1080, H = 1920, FPS = 30, FADE = 0.6;
  const SECONDS = [15, 20, 30];
  const MAIN = /wedding|ceremony|vivah|shaadi|nikah|anand karaj|phere|विवाह|शादी|ਵਿਆਹ|ਅਨੰਦ ਕਾਰਜ/i;
  const STYLES = { slideshow: 'Photo slideshow', collage: 'Photo collage', design: 'Design only' };

  const WORDS = {
    en: { invited: "You're invited", rsvp: 'Tap the link to RSVP', save: 'Save the date', caption: 'Link in the caption', more: (n) => `and ${n} more ${n === 1 ? 'celebration' : 'celebrations'}` },
    hi: { invited: 'आप सादर आमंत्रित हैं', rsvp: 'जवाब देने के लिए लिंक खोलें', save: 'तारीख़ याद रखें', caption: 'लिंक कैप्शन में है', more: (n) => `और ${n} अन्य कार्यक्रम` },
    pa: { invited: 'ਤੁਹਾਨੂੰ ਨਿੱਘਾ ਸੱਦਾ ਹੈ', rsvp: 'ਜਵਾਬ ਦੇਣ ਲਈ ਲਿੰਕ ਖੋਲ੍ਹੋ', save: 'ਤਾਰੀਖ਼ ਯਾਦ ਰੱਖੋ', caption: 'ਲਿੰਕ ਕੈਪਸ਼ਨ ਵਿੱਚ ਹੈ', more: (n) => `ਅਤੇ ${n} ਹੋਰ ਸਮਾਗਮ` },
  };

  /* ---------- small helpers ---------- */
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (v) => 1 - Math.pow(1 - clamp(v), 3);
  const INDIC = '"Noto Sans Devanagari", "Noto Sans Gurmukhi"';
  const font = (weight, size, fam, fallback = 'serif') => `${weight} ${Math.round(size)}px "${fam}", ${INDIC}, ${fallback}`;
  const rand = (i) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };

  function hexRgb(c) {
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c || '').trim()); if (!m) return [0, 0, 0];
    let h = m[1]; if (h.length === 3) h = h.split('').map((x) => x + x).join('');
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  }
  const rgba = (c, a) => { const [r, g, b] = hexRgb(c); return `rgba(${r},${g},${b},${a})`; };
  const lum = (c) => { const [r, g, b] = hexRgb(c).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

  // Words for a line of a given width: shrinks the font until the text fits on at most maxLines lines.
  function fitLines(ctx, text, maxW, size, mk, maxLines = 2, min = 30) {
    text = String(text || '').trim();
    for (let s = size; s >= min; s -= 4) {
      ctx.font = mk(s);
      const lines = wrap(ctx, text, maxW);
      if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxW)) return { lines, size: s };
    }
    ctx.font = mk(min);
    const lines = wrap(ctx, text, maxW).slice(0, maxLines);
    return { lines, size: min };
  }
  function wrap(ctx, text, maxW) {
    const words = String(text).split(/\s+/).filter(Boolean), out = [];
    let cur = '';
    for (const w of words) {
      const t = cur ? cur + ' ' + w : w;
      if (ctx.measureText(t).width <= maxW || !cur) cur = t; else { out.push(cur); cur = w; }
    }
    if (cur) out.push(cur);
    return out.length ? out : [''];
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  // draws an image to fill (cover) a box, zoomed by z and nudged by (px, py) in -1..1
  function cover(ctx, im, x, y, w, h, z = 1, px = 0, py = 0) {
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    const s = Math.max(w / iw, h / ih) * z, dw = iw * s, dh = ih * s;
    ctx.drawImage(im, x + (w - dw) / 2 + px * (dw - w) / 2, y + (h - dh) / 2 + py * (dh - h) / 2, dw, dh);
  }
  // a canvas that a photo from another site has drawn on can't be turned into video: keep only safe photos
  function exportable(im) {
    try { const c = document.createElement('canvas'); c.width = c.height = 2; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 2, 2); x.getImageData(0, 0, 1, 1); return true; } catch (e) { return false; }
  }
  const loadImg = (src) => (window.IX && IX.loadImage ? IX.loadImage(src) : new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }));

  /* ---------- what goes in the reel ---------- */
  function photosOf(inv) {
    const m = inv.media || {};
    const list = [];
    if (m.cover) list.push({ ref: m.cover, caption: '' });
    (m.gallery || []).forEach((g) => g && g.ref && list.push({ ref: g.ref, caption: g.caption || '' }));
    (inv.hostsList || []).forEach((h) => h && h.ref && list.push({ ref: h.ref, caption: [h.name, h.role].filter(Boolean).join(' · ') }));
    const seen = new Set();
    return list.filter((p) => !seen.has(p.ref) && seen.add(p.ref)).slice(0, 8);
  }

  async function prepare(inv, o = {}) {
    const M = IX.model, L = o.lang || inv.defaultLang || 'en';
    const words = WORDS[L] || WORDS.en;
    const seconds = SECONDS.includes(+o.seconds) ? +o.seconds : 20;
    const p = M.palette(inv);
    const f = Object.assign({ script: 'Great Vibes', head: 'Cormorant Garamond' }, (inv.design && inv.design.fonts) || {});
    if (window.IXT && IXT.FONT_URL && !document.getElementById('ixThemeFonts')) {
      const l = document.createElement('link'); l.id = 'ixThemeFonts'; l.rel = 'stylesheet'; l.href = IXT.FONT_URL; document.head.appendChild(l);
    }
    try { await Promise.all([`80px "${f.script}"`, `40px "${f.head}"`, `600 40px "${f.head}"`, '40px "Noto Sans Devanagari"', '40px "Noto Sans Gurmukhi"'].map((x) => document.fonts.load(x))); } catch (e) { /* fonts optional */ }

    // background: the InviteX 4.0 painting where the design has one, otherwise the design's motif
    const plan = { inv, lang: L, words, seconds, palette: p, fonts: f, link: o.link || '', bg: null, fg: null, fgPos: '', motif: null, photos: [] };
    const v4 = window.IXV4 && IXV4.active && IXV4.active(inv) ? IXV4.TEMPLATES[inv.theme] : null;
    if (v4) {
      try { plan.bg = await loadImg(IXV4.url(v4, 'scene-1024.webp')); } catch (e) { /* fall back to the motif */ }
      if (plan.bg && v4.fg && v4.fg.shows === 'always' && v4.fg.pos === 'bottom') {
        try { plan.fg = await loadImg(IXV4.url(v4, 'fg.webp')); plan.fgPos = 'bottom'; plan.fgSpec = v4.fg; } catch (e) { /* no foreground */ }
      }
    }
    if (!plan.bg && window.IXT && IXT.THEMES[inv.theme]) {
      try {
        const motif = IXT.motif(IXT.THEMES[inv.theme].motif, p);
        if (motif.hero) plan.motif = await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(motif.hero.replace('<svg ', '<svg width="1080" height="1080" preserveAspectRatio="xMidYMax slice" ')));
      } catch (e) { /* plain colours */ }
    }
    // photos (only ones that can go into a video)
    const style = o.style in STYLES ? o.style : 'slideshow';
    if (style !== 'design') {
      const resolve = o.resolve || ((r) => r);
      for (const ph of photosOf(inv)) {
        try {
          const url = await resolve(ph.ref); if (!url) continue;
          const im = await loadImg(url);
          if (exportable(im)) plan.photos.push({ im, caption: ph.caption });
        } catch (e) { /* skip a photo that won't load */ }
      }
    }
    plan.style = plan.photos.length ? style : 'design';
    // the words: ink that reads on the paper panel (the panel takes the design's background colour)
    plan.paper = p.bg;
    plan.ink = contrast(p.text, p.bg) >= 4.5 ? p.text : (lum(p.bg) > 0.4 ? '#2a2018' : '#fff8ec');
    plan.accent = contrast(p.accent, p.bg) >= 3 ? p.accent : plan.ink;
    plan.text = {
      family: M.txt(inv, L, 'familyName'), title: M.txt(inv, L, 'title') || 'You are invited', subtitle: M.txt(inv, L, 'subtitle'),
      welcome: String(M.txt(inv, L, 'welcome') || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
    };
    plan.events = (inv.events || []).filter((e) => e.date || e.name);
    // the main event (the wedding itself rather than the mehendi) for the opening date and short reels
    const dated = plan.events.filter((e) => e.date);
    plan.main = dated.find((e) => MAIN.test(e.name || '')) || dated[0] || plan.events[0] || null;
    plan.scenes = timeline(plan);
    plan.duration = seconds;
    return plan;
  }

  // Splits the chosen length into scenes. Scenes overlap by FADE seconds (cross-fades).
  function timeline(plan) {
    const S = plan.seconds, out = [];
    const intro = S <= 15 ? 3.6 : S <= 20 ? 4.2 : 5;
    const outro = S <= 15 ? 3.6 : S <= 20 ? 4 : 5;
    const evs = plan.events.filter((e) => e.date);
    const evScenes = S >= 20 ? Math.min(evs.length, S >= 30 ? 3 : 2) || (plan.events.length ? 1 : 0) : (plan.events.length ? 1 : 0);
    const evDur = evScenes ? (S <= 15 ? 3.4 : 3.6) : 0;
    const middle = S - intro - outro - evScenes * evDur;
    let t = 0;
    const push = (kind, dur, extra) => { out.push(Object.assign({ kind, start: t, dur }, extra || {})); t += dur; };
    push('intro', intro);
    if (plan.style === 'design' || !plan.photos.length) {
      if (middle > 0.5) push('welcome', middle);
    } else if (plan.style === 'collage') {
      const groups = [];
      for (let i = 0; i < plan.photos.length; i += 3) groups.push(plan.photos.slice(i, i + 3));
      const n = clamp(Math.floor(middle / 3), 1, groups.length);
      for (let i = 0; i < n; i++) push('collage', middle / n, { photos: groups[i], i });
    } else {
      const n = clamp(Math.floor(middle / 2.2), 1, plan.photos.length);
      for (let i = 0; i < n; i++) push('photo', middle / n, { photo: plan.photos[i], i });
    }
    if (evScenes) {
      if (evScenes === 1) push('event', evDur, { ev: plan.main, more: Math.max(0, plan.events.length - 1) });
      else {
        // the first events in order, making sure the main one (the wedding itself) is among them
        let pick = evs.slice(0, evScenes);
        if (plan.main && !pick.includes(plan.main)) pick = evs.filter((e) => e === plan.main || evs.indexOf(e) < evScenes - 1).slice(0, evScenes);
        pick.forEach((ev, i) => push('event', evDur, { ev, more: i === pick.length - 1 ? Math.max(0, plan.events.length - pick.length) : 0 }));
      }
    }
    push('outro', S - t);
    return out;
  }

  /* ---------- drawing ---------- */
  function drawBackground(ctx, plan, t) {
    const p = plan.palette, z = 1 + 0.12 * (t / plan.duration);
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, p.bg); g.addColorStop(1, p.bg2 || p.bg);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (plan.bg) cover(ctx, plan.bg, 0, 0, W, H, z, 0, -0.2 + 0.4 * (t / plan.duration));
    else if (plan.motif) { ctx.globalAlpha = 0.85; ctx.drawImage(plan.motif, -40 * z, H - 1080 * z, 1080 + 80 * z, 1080 * z); ctx.globalAlpha = 1; }
    if (plan.fg) {
      // the painted couple / figure stands at the bottom of the frame, rising in gently
      const fs = plan.fgSpec || {}, rise = ease(t / 1.6);
      const h = H * ((fs.height || 50) / 100) * 0.92, w = h * (plan.fg.naturalWidth / plan.fg.naturalHeight);
      const mw = W * Math.min(1, (fs.width || 100) / 100 * 1.2), sw = Math.min(w, mw), sh = sw * (plan.fg.naturalHeight / plan.fg.naturalWidth);
      ctx.globalAlpha = rise; ctx.drawImage(plan.fg, (W - sw) / 2, H - sh + 60 * (1 - rise), sw, sh); ctx.globalAlpha = 1;
    }
  }
  function sparkles(ctx, plan, t) {
    const c = plan.accent;
    for (let i = 0; i < 46; i++) {
      const sp = 40 + rand(i) * 70, x = (rand(i + 99) * W + Math.sin(t * 0.7 + i) * 30) % W;
      const y = H - ((rand(i + 7) * H + t * sp) % (H + 80)) + 40;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (1.2 + rand(i + 3)) + i)), r = 2 + rand(i + 5) * 5;
      ctx.fillStyle = rgba(c, 0.5 * tw); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = rgba('#ffffff', 0.55 * tw); ctx.beginPath(); ctx.arc(x, y, r * 0.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // the paper panel words sit on
  function panel(ctx, plan, x, y, w, h, a) {
    ctx.save(); ctx.globalAlpha *= a;
    ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 12;
    roundRect(ctx, x, y, w, h, 36); ctx.fillStyle = rgba(plan.paper, 0.93); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = rgba(plan.accent, 0.9); ctx.lineWidth = 3; roundRect(ctx, x + 18, y + 18, w - 36, h - 36, 24); ctx.stroke();
    ctx.lineWidth = 1.2; roundRect(ctx, x + 28, y + 28, w - 56, h - 56, 18); ctx.stroke();
    ctx.restore();
  }
  // a line of words that rises and fades in `delay` seconds into the scene
  function rise(ctx, local, delay, fn) {
    const e = ease((local - delay) / 0.7); if (e <= 0) return;
    ctx.save(); ctx.globalAlpha *= e; ctx.translate(0, 36 * (1 - e)); fn(); ctx.restore();
  }
  function divider(ctx, plan, y, w) {
    ctx.strokeStyle = plan.accent; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(W / 2 - w / 2, y); ctx.lineTo(W / 2 - 16, y); ctx.moveTo(W / 2 + 16, y); ctx.lineTo(W / 2 + w / 2, y); ctx.stroke();
    ctx.fillStyle = plan.accent; ctx.save(); ctx.translate(W / 2, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-7, -7, 14, 14); ctx.restore();
  }
  const isEn = (plan) => plan.lang === 'en';
  const nameFont = (plan) => (s) => (isEn(plan) ? font(400, s, plan.fonts.script, 'cursive') : font(700, s, plan.fonts.head));
  // with a painted figure standing at the bottom, the words go above it; otherwise in the middle
  const panelY = (plan, h) => (plan.fg ? 110 : (H - h) / 2 - 60);

  function sceneIntro(ctx, plan, s, local) {
    const T = plan.text, ev = plan.main && plan.main.date ? plan.main : null, inv = plan.inv;
    const pw = W - 160, x = 80;
    const nf = nameFont(plan), r = fitLines(ctx, T.title, pw - 140, isEn(plan) ? 150 : 104, nf, 2, 56);
    const lh = r.size * 1.05, block = lh * r.lines.length;
    // the panel grows with the words: one or two lines of names, a subtitle and a date or not
    const h = 150 + 70 + block + 60 + (T.subtitle ? 110 : 0) + 80 + (ev ? 90 : 0), y = panelY(plan, h);
    panel(ctx, plan, x, y, pw, h, ease(local / 0.6));
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    let cy = y + 150;
    if (T.family) rise(ctx, local, 0.3, () => { ctx.fillStyle = plan.ink; const r = fitLines(ctx, isEn(plan) ? T.family.toUpperCase() : T.family, pw - 160, 34, (s2) => font(600, s2, plan.fonts.head), 1, 24); ctx.font = font(600, r.size, plan.fonts.head); ctx.fillText(r.lines[0], W / 2, cy); });
    cy += 70;
    rise(ctx, local, 0.6, () => { ctx.fillStyle = plan.accent; ctx.font = nf(r.size); r.lines.forEach((ln, i) => ctx.fillText(ln, W / 2, cy + r.size * 0.8 + i * lh)); });
    cy += block + 60;
    if (T.subtitle) {
      rise(ctx, local, 1.0, () => { ctx.fillStyle = plan.ink; const q = fitLines(ctx, T.subtitle, pw - 180, 40, (s2) => font(500, s2, plan.fonts.head), 2, 28); ctx.font = font(500, q.size, plan.fonts.head); q.lines.forEach((ln, i) => ctx.fillText(ln, W / 2, cy + i * q.size * 1.25)); });
      cy += 110;
    }
    rise(ctx, local, 1.3, () => divider(ctx, plan, cy, 360));
    cy += 80;
    if (ev) rise(ctx, local, 1.5, () => {
      ctx.fillStyle = plan.accent; const d = IX.fmtDate(ev.date, inv.timezone, plan.lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: inv.timezone });
      const q = fitLines(ctx, d, pw - 160, 46, (s2) => font(700, s2, plan.fonts.head), 1, 28); ctx.font = font(700, q.size, plan.fonts.head); ctx.fillText(q.lines[0], W / 2, cy);
    });
  }

  function scenePhoto(ctx, plan, s, local) {
    const ph = s.photo, k = local / (s.dur + FADE), dir = s.i % 2 ? -1 : 1;
    ctx.save();
    // the photo fills the frame, with a slow zoom and a gentle pan that alternates direction
    cover(ctx, ph.im, 0, 0, W, H, 1.18 - 0.12 * k, dir * (0.5 - k), 0);
    const g = ctx.createLinearGradient(0, H * 0.6, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)');
    ctx.fillStyle = g; ctx.fillRect(0, H * 0.6, W, H * 0.4);
    ctx.strokeStyle = rgba('#ffffff', 0.75); ctx.lineWidth = 3; ctx.strokeRect(44, 44, W - 88, H - 88);
    ctx.textAlign = 'center';
    const cap = ph.caption || (s.i === 0 ? plan.text.title : '');
    if (cap) rise(ctx, local, 0.4, () => {
      ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 16;
      const script = !ph.caption && isEn(plan);
      const mk = script ? (z) => font(400, z, plan.fonts.script, 'cursive') : (z) => font(600, z, plan.fonts.head);
      const q = fitLines(ctx, cap, W - 220, script ? 110 : 56, mk, 2, 30); ctx.font = mk(q.size);
      q.lines.forEach((ln, i) => ctx.fillText(ln, W / 2, H - 200 - (q.lines.length - 1 - i) * q.size * 1.15));
    });
    ctx.restore();
  }

  function sceneCollage(ctx, plan, s, local) {
    const ph = s.photos, n = ph.length;
    const boxes = n === 1 ? [[110, 300, 860, 1200, -2]]
      : n === 2 ? [[90, 210, 720, 860, -3], [270, 960, 720, 760, 3]]
        : [[90, 180, 900, 760, -2], [80, 1000, 450, 620, 3], [550, 1040, 450, 620, -3]];
    boxes.forEach((b, i) => {
      const e = ease((local - 0.25 * i) / 0.8); if (e <= 0) return;
      const [x, y, w, h, rot] = b;
      ctx.save(); ctx.globalAlpha *= e;
      ctx.translate(x + w / 2, y + h / 2 + 80 * (1 - e)); ctx.rotate(((rot) * Math.PI) / 180);
      ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 14;
      ctx.fillStyle = '#fff'; roundRect(ctx, -w / 2, -h / 2, w, h, 22); ctx.fill(); ctx.shadowColor = 'transparent';
      ctx.save(); roundRect(ctx, -w / 2 + 16, -h / 2 + 16, w - 32, h - 32, 14); ctx.clip();
      cover(ctx, ph[i].im, -w / 2 + 16, -h / 2 + 16, w - 32, h - 32, 1.08 - 0.06 * clamp(local / s.dur));
      ctx.restore(); ctx.restore();
    });
    // the names along the bottom (or top when the collage leaves room there)
    rise(ctx, local, 0.9, () => {
      ctx.textAlign = 'center'; const nf = nameFont(plan); const q = fitLines(ctx, plan.text.title, W - 200, isEn(plan) ? 100 : 72, nf, 1, 40);
      const y = n === 3 ? 1780 : n === 2 ? 1840 : 1640;
      ctx.font = nf(q.size);
      const tw = Math.min(W - 120, ctx.measureText(q.lines[0]).width + 120);
      ctx.fillStyle = rgba(plan.paper, 0.9); roundRect(ctx, (W - tw) / 2, y - q.size * 0.95, tw, q.size * 1.35, q.size * 0.6); ctx.fill();   // a paper ribbon, so the names read over any painting
      ctx.fillStyle = plan.accent; ctx.fillText(q.lines[0], W / 2, y);
    });
  }

  function sceneWelcome(ctx, plan, s, local) {
    const T = plan.text, inv = plan.inv;
    const msg = T.welcome || T.subtitle || '';
    const pw = W - 160, h = 760, y = panelY(plan, h);
    panel(ctx, plan, 80, y, pw, h, ease(local / 0.6));
    ctx.textAlign = 'center';
    rise(ctx, local, 0.3, () => { const nf = nameFont(plan); const q = fitLines(ctx, T.title, pw - 160, isEn(plan) ? 110 : 80, nf, 1, 44); ctx.font = nf(q.size); ctx.fillStyle = plan.accent; ctx.fillText(q.lines[0], W / 2, y + 190); });
    rise(ctx, local, 0.6, () => divider(ctx, plan, y + 270, 300));
    if (msg) rise(ctx, local, 0.8, () => {
      ctx.fillStyle = plan.ink; const q = fitLines(ctx, msg, pw - 180, 46, (z) => font(500, z, plan.fonts.head), 6, 30); ctx.font = font(500, q.size, plan.fonts.head);
      q.lines.forEach((ln, i) => ctx.fillText(ln, W / 2, y + 370 + i * q.size * 1.35));
    });
    const hn = IX.model.txt(inv, plan.lang, 'hostName');
    if (hn) rise(ctx, local, 1.2, () => { ctx.fillStyle = plan.accent; ctx.font = font(600, 36, plan.fonts.head); ctx.fillText('— ' + hn, W / 2, y + h - 80); });
  }

  function sceneEvent(ctx, plan, s, local) {
    const ev = s.ev || {}, inv = plan.inv, L = plan.lang;
    const pw = W - 160, h = s.more ? 830 : 760, y = panelY(plan, h);
    panel(ctx, plan, 80, y, pw, h, ease(local / 0.5));
    ctx.textAlign = 'center';
    let cy = y + 130;
    rise(ctx, local, 0.2, () => { ctx.fillStyle = plan.ink; ctx.font = font(600, 30, plan.fonts.head); ctx.fillText(isEn(plan) ? plan.words.save.toUpperCase() : plan.words.save, W / 2, cy); });
    cy += 100;
    if (ev.name) rise(ctx, local, 0.35, () => { ctx.fillStyle = plan.accent; const q = fitLines(ctx, ev.name, pw - 160, 76, (z) => font(700, z, plan.fonts.head), 1, 40); ctx.font = font(700, q.size, plan.fonts.head); ctx.fillText(q.lines[0], W / 2, cy); });
    cy += 110;
    if (ev.date) {
      rise(ctx, local, 0.55, () => {
        ctx.fillStyle = plan.ink; const d = IX.fmtDate(ev.date, inv.timezone, L, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: inv.timezone });
        const q = fitLines(ctx, d, pw - 160, 52, (z) => font(600, z, plan.fonts.head), 1, 30); ctx.font = font(600, q.size, plan.fonts.head); ctx.fillText(q.lines[0], W / 2, cy);
      });
      cy += 76;
      const tm = ev.start ? IX.fmtTime(ev.date, ev.start, inv.timezone, L) : '';
      if (tm) rise(ctx, local, 0.7, () => { ctx.fillStyle = plan.ink; ctx.font = font(500, 44, plan.fonts.head); ctx.fillText(tm, W / 2, cy); });
      cy += 60;
    }
    rise(ctx, local, 0.85, () => divider(ctx, plan, cy, 300));
    cy += 90;
    if (ev.venue) rise(ctx, local, 1.0, () => { ctx.fillStyle = plan.accent; const q = fitLines(ctx, isEn(plan) ? ev.venue.toUpperCase() : ev.venue, pw - 160, 46, (z) => font(700, z, plan.fonts.head), 2, 28); ctx.font = font(700, q.size, plan.fonts.head); q.lines.forEach((ln, i) => ctx.fillText(ln, W / 2, cy + i * q.size * 1.2)); });
    cy += 120;
    if (ev.city) rise(ctx, local, 1.1, () => { ctx.fillStyle = plan.ink; ctx.font = font(500, 38, plan.fonts.head); ctx.fillText(ev.city, W / 2, cy - 30); });
    if (s.more) rise(ctx, local, 1.3, () => { ctx.fillStyle = plan.ink; ctx.font = font(500, 32, plan.fonts.head); ctx.fillText(plan.words.more(s.more), W / 2, y + h - 64); });
  }

  function sceneOutro(ctx, plan, s, local) {
    const pw = W - 160, nf = nameFont(plan), q = fitLines(ctx, plan.text.title, pw - 140, isEn(plan) ? 130 : 92, nf, 2, 50);
    const h = 230 + q.size * 1.05 * q.lines.length + 40 + 400, y = panelY(plan, h);   // tall enough for one or two lines of names
    panel(ctx, plan, 80, y, pw, h, ease(local / 0.5));
    ctx.textAlign = 'center';
    rise(ctx, local, 0.2, () => { ctx.fillStyle = plan.ink; const r = fitLines(ctx, plan.words.invited, pw - 160, 56, (z) => font(600, z, plan.fonts.head), 1, 30); ctx.font = font(600, r.size, plan.fonts.head); ctx.fillText(r.lines[0], W / 2, y + 150); });
    rise(ctx, local, 0.45, () => { ctx.fillStyle = plan.accent; ctx.font = nf(q.size); q.lines.forEach((ln, i) => ctx.fillText(ln, W / 2, y + 200 + q.size * 0.85 + i * q.size * 1.05)); });
    const cy = y + 230 + q.size * 1.05 * q.lines.length + 40;
    rise(ctx, local, 0.8, () => divider(ctx, plan, cy, 360));
    // the RSVP call and the link, on a pill that pulses gently
    rise(ctx, local, 1.0, () => {
      const pulse = 1 + 0.025 * Math.sin(local * 4);
      ctx.save(); ctx.translate(W / 2, cy + 130); ctx.scale(pulse, pulse);
      ctx.fillStyle = plan.accent; roundRect(ctx, -330, -58, 660, 116, 58); ctx.fill();
      const on = contrast('#ffffff', plan.accent) >= contrast('#1a1a1a', plan.accent) ? '#ffffff' : '#1a1a1a';
      ctx.fillStyle = on; const r = fitLines(ctx, plan.words.rsvp, 580, 44, (z) => font(700, z, plan.fonts.head), 1, 26); ctx.font = font(700, r.size, plan.fonts.head); ctx.textBaseline = 'middle'; ctx.fillText(r.lines[0], 0, 2);
      ctx.restore();
    });
    if (plan.link) rise(ctx, local, 1.3, () => {
      const short = plan.link.replace(/^https?:\/\//, '').replace(/[?&]c=[^&]*/, '');
      ctx.fillStyle = plan.ink; const r = fitLines(ctx, short, pw - 140, 34, (z) => font(600, z, 'Noto Sans', 'sans-serif'), 1, 20);
      ctx.font = font(600, r.size, 'Noto Sans', 'sans-serif'); ctx.fillText(r.lines[0], W / 2, cy + 260);
      ctx.font = font(500, 28, plan.fonts.head); ctx.fillText(plan.words.caption, W / 2, cy + 310);
    });
  }

  const SCENE = { intro: sceneIntro, photo: scenePhoto, collage: sceneCollage, welcome: sceneWelcome, event: sceneEvent, outro: sceneOutro };

  function draw(ctx, plan, t) {
    t = clamp(t, 0, plan.duration - 1 / FPS);
    ctx.save();
    drawBackground(ctx, plan, t);
    plan.scenes.forEach((s, i) => {
      const local = t - s.start, last = i === plan.scenes.length - 1;
      if (local < 0 || local > s.dur + (last ? 0 : FADE)) return;
      const a = i === 0 ? 1 : ease(local / FADE);
      ctx.save(); ctx.globalAlpha = a; SCENE[s.kind](ctx, plan, s, local); ctx.restore();
    });
    sparkles(ctx, plan, t);
    // the very end fades to the design's colour so a looping reel restarts softly
    const end = clamp((t - (plan.duration - 0.5)) / 0.5);
    if (end > 0) { ctx.fillStyle = rgba(plan.palette.bg, end * 0.6); ctx.fillRect(0, 0, W, H); }
    ctx.restore();
  }

  // Plays the reel on a (smaller) canvas, looping, without sound. Returns stop().
  function preview(canvas, plan, onTime) {
    const ctx = canvas.getContext('2d'), sc = canvas.width / W;
    let raf = 0, t0 = performance.now(), stopped = false;
    const frame = (now) => {
      if (stopped) return;
      const t = ((now - t0) / 1000) % plan.duration;
      ctx.setTransform(sc, 0, 0, sc, 0, 0); draw(ctx, plan, t);
      if (onTime) onTime(t);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { stopped = true; cancelAnimationFrame(raf); };
  }
  function still(canvas, plan, t) {
    const ctx = canvas.getContext('2d'), sc = canvas.width / W;
    ctx.setTransform(sc, 0, 0, sc, 0, 0); draw(ctx, plan, t);
  }

  /* ---------- sound ---------- */
  async function loadMusic(url, seconds) {
    if (!url) return null;
    const AC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!AC) return null;
    const buf = await (await fetch(url)).arrayBuffer();
    const rate = 48000;
    const dec = await new AC(2, rate, rate).decodeAudioData(buf);
    const ctx = new AC(2, Math.round(seconds * rate), rate);
    const src = ctx.createBufferSource(); src.buffer = dec; src.loop = dec.duration < seconds;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(0.9, 0.6);
    g.gain.setValueAtTime(0.9, Math.max(0.7, seconds - 1.8)); g.gain.linearRampToValueAtTime(0, seconds);
    src.connect(g); g.connect(ctx.destination); src.start(0);
    return ctx.startRendering();
  }

  /* ---------- encoding ---------- */
  const loaded = {};
  function script(src) {
    if (!loaded[src]) loaded[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => { delete loaded[src]; rej(new Error('Could not load ' + src)); }; document.head.appendChild(s); });
    return loaded[src];
  }
  async function mediabunny() {
    if (!window.IXMediabunny) await script('js/vendor/mediabunny/mediabunny.min.js');
    return window.IXMediabunny;
  }
  // H.264 + AAC in MP4 is what Instagram and WhatsApp accept everywhere.
  async function webcodecsReady() {
    if (typeof VideoEncoder === 'undefined') return null;
    try {
      const MB = await mediabunny();
      return (await MB.canEncodeVideo('avc', { width: W, height: H, bitrate: 4e6 })) ? MB : null;
    } catch (e) { return null; }
  }

  async function make(plan, o = {}) {
    const onProgress = o.onProgress || (() => {}), signal = o.signal;
    onProgress(0, 'Getting the music ready…');
    let audio = null;
    try { audio = await loadMusic(o.music, plan.duration); } catch (e) { console.warn('Reel: music could not be added', e); }
    const MB = await webcodecsReady();
    if (MB) return encodeMp4(MB, plan, audio, onProgress, signal);
    return record(plan, audio, onProgress, signal);
  }

  async function encodeMp4(MB, plan, audio, onProgress, signal) {
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const output = new MB.Output({ format: new MB.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new MB.BufferTarget() });
    const video = new MB.CanvasSource(canvas, { codec: 'avc', bitrate: 4e6, keyFrameInterval: 2 });
    output.addVideoTrack(video, { frameRate: FPS });
    let sound = null;
    if (audio) {
      let aacOk = false;
      try { aacOk = await MB.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000, bitrate: 128e3 }); } catch (e) { /* */ }
      if (!aacOk) {
        // this browser has no AAC encoder of its own: load the small WebAssembly one
        try { onProgress(0, 'Getting the sound encoder…'); await script('js/vendor/mediabunny/mediabunny-aac.min.js'); window.IXMediabunnyAac.registerAacEncoder(); aacOk = true; } catch (e) { console.warn('Reel: no AAC encoder, making the reel without sound', e); }
      }
      if (aacOk) { sound = new MB.AudioBufferSource({ codec: 'aac', bitrate: 128e3 }); output.addAudioTrack(sound); }
    }
    await output.start();
    if (sound) { await sound.add(audio); sound.close(); }
    const frames = Math.round(plan.duration * FPS);
    for (let i = 0; i < frames; i++) {
      if (signal && signal.aborted) { await output.cancel(); throw new DOMException('Cancelled', 'AbortError'); }
      draw(ctx, plan, i / FPS);
      await video.add(i / FPS, 1 / FPS);
      if (i % 6 === 0) onProgress(i / frames, 'Making your reel…');
    }
    video.close();
    onProgress(1, 'Finishing…');
    await output.finalize();
    return { blob: new Blob([output.target.buffer], { type: 'video/mp4' }), type: 'video/mp4', ext: 'mp4', seconds: plan.duration, audio: !!sound, encoder: 'webcodecs' };
  }

  // Older browsers: record the canvas while the reel plays in real time.
  async function record(plan, audio, onProgress, signal) {
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    if (!canvas.captureStream || typeof MediaRecorder === 'undefined') throw new Error('This browser cannot make videos. Please use Chrome, Edge or Safari.');
    const ctx = canvas.getContext('2d');
    draw(ctx, plan, 0);
    const stream = canvas.captureStream(FPS);
    let ac = null;
    if (audio) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const dest = ac.createMediaStreamDestination(), src = ac.createBufferSource(); src.buffer = audio; src.connect(dest);
      dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
      ac._start = () => src.start();
    }
    const types = ['video/mp4;codecs=avc1.42E028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    const type = types.find((x) => MediaRecorder.isTypeSupported(x)) || '';
    const rec = new MediaRecorder(stream, Object.assign({ videoBitsPerSecond: 4e6 }, type ? { mimeType: type } : {}));
    const chunks = []; rec.ondataavailable = (e) => e.data && e.data.size && chunks.push(e.data);
    const done = new Promise((res) => { rec.onstop = res; });
    rec.start(500); if (ac) ac._start();
    const t0 = performance.now();
    await new Promise((res) => {
      const tick = () => {
        const t = (performance.now() - t0) / 1000;
        if (t >= plan.duration || (signal && signal.aborted)) return res();
        draw(ctx, plan, t); onProgress(t / plan.duration, 'Recording your reel… (keep this tab open)');
        setTimeout(tick, 1000 / FPS);
      };
      tick();
    });
    rec.stop(); await done; if (ac) ac.close();
    if (signal && signal.aborted) throw new DOMException('Cancelled', 'AbortError');
    const mime = (rec.mimeType || type || 'video/webm').split(';')[0];
    return { blob: new Blob(chunks, { type: mime }), type: mime, ext: mime.includes('mp4') ? 'mp4' : 'webm', seconds: plan.duration, audio: !!audio, encoder: 'recorder' };
  }

  window.IXReel = { W, H, FPS, SECONDS, STYLES, WORDS, photosOf, prepare, draw, preview, still, make, timeline, _webcodecsReady: webcodecsReady };
})();
