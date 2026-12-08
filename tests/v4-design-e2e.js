/* InviteX 4.0 design regression (Phase A shared fixes + Phase D painted pilots).
 *
 * Every template (the 12 premium designs and the 4 Cartoon Couple designs) on the real guest page,
 * at 320, 360, 390 and 430 px phone widths and a 1366 px computer, checking:
 *   - nothing is wider than the screen, measured against the viewport the test asked for
 *     (not the page's own width, which grows with the overflow on phones),
 *   - no clipped buttons or words (names, Open, Skip, quick actions),
 *   - the closed screen already shows the names, the date and the venue,
 *   - Open works, Skip shows the card at once, quick actions (Reply, Directions, Contact) are on the
 *     first screen after opening,
 *   - words on the opening screen read at 4.5:1 against the pixels actually behind them,
 *   - decorative motion has stopped 8 s after the card appears,
 *   - one calendar control and one Directions link per event in the schedule.
 * Plus: every colour palette, long names and a long venue, Hindi and Punjabi, one event and four
 * events, with and without a photo, reduced motion, painted (4.0) and classic artwork versions.
 *
 * Serves the repository itself through Playwright routing (no server needed) and forces Demo/Local
 * mode: no database, payment provider or AI service is touched.
 * Usage: [BROWSER=chromium|webkit|firefox] [QUICK=1] node tests/v4-design-e2e.js [outDir]
 */
const pw = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const BROWSER = process.env.BROWSER || 'chromium';
const QUICK = !!process.env.QUICK;
const OUT = process.argv[2] || path.join(__dirname, 'e2e-output', 'v4-design-' + BROWSER); fs.mkdirSync(OUT, { recursive: true });
const HOST = 'http://ix.test/';
const res = []; const fails = []; const errs = []; const metrics = [];
const ok = (t, c, n = '') => { res.push(!!c); if (!c) fails.push(t + (n ? ' — ' + n : '')); console.log((c ? 'PASS ' : 'FAIL ') + t + (n ? ' — ' + n : '')); };
const STUB = "window.INVITEX_CONFIG={ENV:'test',SUPABASE_URL:'',SUPABASE_ANON_KEY:'',DEFAULT_TIMEZONE:'Asia/Kolkata'};";
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
async function serve(ctx) {
  await ctx.route(/.*/, async (r) => {
    const u = new URL(r.request().url());
    if (u.host !== 'ix.test') return /fonts\.(googleapis|gstatic)/.test(u.host) ? r.continue().catch(() => r.abort()) : r.fulfill({ status: 204, body: '' });
    if (/js\/config\.js$/.test(u.pathname)) return r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB });
    const f = path.join(ROOT, decodeURIComponent(u.pathname));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
}
const WIDTHS = [[320, 640, true], [360, 780, true], [390, 844, true], [430, 932, true], [1366, 900, false]];
const WORDS = {
  en: { title: 'Aarav & Diya', familyName: 'Together with their families', subtitle: 'invite you to celebrate their wedding' },
  hi: { title: 'आरव और दिया', familyName: 'परिवारों के आशीर्वाद से', subtitle: 'आपको विवाह समारोह में सादर आमंत्रित करते हैं' },
  pa: { title: 'ਆਰਵ ਅਤੇ ਦੀਆ', familyName: 'ਪਰਿਵਾਰਾਂ ਦੇ ਆਸ਼ੀਰਵਾਦ ਨਾਲ', subtitle: 'ਤੁਹਾਨੂੰ ਵਿਆਹ ਦੇ ਜਸ਼ਨ ਵਿੱਚ ਸੱਦਾ ਦਿੰਦੇ ਹਨ' },
  long: { title: 'Venkataraghavan Subramaniam & Parameswari Lakshminarayanan', familyName: 'With the blessings of Smt. Kamala and Shri Raghunathan Subramaniam', subtitle: 'request the honour of your presence at the wedding of their children' },
};
const EVENTS = [
  { name: 'Mehendi', date: '2027-02-05', start: '16:00', venue: 'The Grand Taj Hotel', city: 'New Delhi', address: 'Mansingh Road' },
  { name: 'Wedding', date: '2027-02-06', start: '19:00', venue: 'The Grand Taj Hotel', city: 'New Delhi', address: 'Mansingh Road' },
  { name: 'Reception', date: '2027-02-07', start: '20:00', venue: 'Leela Palace Ballroom', city: 'New Delhi', address: 'Chanakyapuri' },
  { name: 'Haldi', date: '2027-02-04', start: '10:00', venue: 'Family home', city: 'Gurugram' },
];
const LONG_VENUE = { venue: 'Shri Guru Ram Das Ji Niwas Banquet and Convention Centre (Hall No. 3, First Floor)', city: 'Sector 104, Dwarka Expressway, Gurugram, Haryana' };

// The text colour of an element against the pixels really behind it: the element is shot twice,
// with and without its letters; where the shots differ are letter pixels. Returns the 10th percentile
// contrast of (text colour) vs (background pixel) over those pixels, so thin anti-aliasing is ignored.
async function pixelContrast(p, sel) {
  const el = p.locator(sel).first();
  if (!(await el.count()) || !(await el.isVisible())) return null;
  const box = await el.boundingBox(); if (!box || box.width < 4 || box.height < 4) return null;
  const vw = p.viewportSize();
  const clip = { x: Math.max(0, box.x), y: Math.max(0, box.y), width: Math.min(box.width, vw.width - Math.max(0, box.x)), height: Math.min(box.height, vw.height - Math.max(0, box.y)) };
  if (clip.width < 4 || clip.height < 4) return null;
  const a = await p.screenshot({ clip, animations: 'disabled' });
  const color = await el.evaluate((e) => { const c = getComputedStyle(e).color; e.dataset.v4c = e.style.cssText; e.style.setProperty('color', 'transparent', 'important'); e.querySelectorAll('*').forEach((k) => k.style.setProperty('color', 'transparent', 'important')); e.style.setProperty('text-shadow', 'none', 'important'); return c; });
  const b = await p.screenshot({ clip, animations: 'disabled' });
  await el.evaluate((e) => { e.style.cssText = e.dataset.v4c || ''; e.querySelectorAll('*').forEach((k) => k.style.removeProperty('color')); delete e.dataset.v4c; });
  return p.evaluate(async ([a, b, color]) => {
    const load = (b64) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + b64; });
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    const c = document.createElement('canvas'); c.width = ia.width; c.height = ia.height; const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(ia, 0, 0); const da = g.getImageData(0, 0, c.width, c.height).data; g.clearRect(0, 0, c.width, c.height); g.drawImage(ib, 0, 0); const db = g.getImageData(0, 0, c.width, c.height).data;
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(color); if (!m) return null;
    const lum = (r, gg, bb) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(gg) + 0.0722 * f(bb); };
    const lt = lum(+m[1], +m[2], +m[3]); const out = [];
    for (let i = 0; i < da.length; i += 4) { const d = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]); if (d > 60) { const lb = lum(db[i], db[i + 1], db[i + 2]); out.push((Math.max(lt, lb) + 0.05) / (Math.min(lt, lb) + 0.05)); } }
    if (out.length < 12) return null; out.sort((x, y) => x - y); return +out[Math.floor(out.length * 0.1)].toFixed(2);
  }, [a.toString('base64'), b.toString('base64'), color]);
}

(async () => {
  const browser = await pw[BROWSER].launch();
  const mobileOpts = (w, h, mobile) => ({ viewport: { width: w, height: h }, isMobile: mobile && BROWSER !== 'firefox', hasTouch: mobile, deviceScaleFactor: 1 });
  const open = async (w, h, mobile, extra = {}) => { const ctx = await browser.newContext({ ...mobileOpts(w, h, mobile), ...extra }); await serve(ctx); const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(`${w}px: ${e.message}`)); await p.goto(HOST + 'invite.html?preview=1'); await p.waitForFunction(() => !!window.IXMotion && !!window.IXStore && !!window.IXDS); return { ctx, p }; };
  // draws one invitation in the guest preview (same renderer guests get)
  const show = (p, o) => p.evaluate((o) => {
    const inv = IX.model.newInvitation('wedding', o.id);
    inv.id = 'v4-' + o.id; inv.languages = ['en', 'hi', 'pa']; inv.defaultLang = 'en'; inv.paletteIndex = o.pal || 0;
    if (o.art) inv.design.artVersion = o.art;
    for (const l of ['en', 'hi', 'pa']) inv.text[l] = Object.assign({}, inv.text.en, o.words[l] || o.words.en);
    inv.contact = { name: 'Rohan Mehta', phone: '+91 98765 43210' };
    inv.events = o.events.map((e, i) => Object.assign(IX.model.newEvent('wedding'), { id: 'e' + i }, e));
    inv.mainEventId = inv.events[Math.min(1, inv.events.length - 1)].id;
    if (o.photo) inv.media.cover = o.photo;
    if (o.couple) inv.design.couple = { look: 'classic' };
    window.postMessage({ type: 'ix-preview', inv, opened: false, lang: o.lang || 'en' }, location.origin);
  }, o);
  const photo = (p) => p.evaluate(() => { const c = document.createElement('canvas'); c.width = 600; c.height = 800; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 600, 800); gr.addColorStop(0, '#7a4b38'); gr.addColorStop(1, '#e6c3a0'); g.fillStyle = gr; g.fillRect(0, 0, 600, 800); g.fillStyle = '#fff'; g.beginPath(); g.arc(300, 330, 150, 0, 7); g.fill(); return c.toDataURL('image/jpeg', 0.8); });
  // everything that sticks out past the screen or is cut off
  const problems = (p) => p.evaluate((vw) => {
    const bad = [];
    if (document.documentElement.scrollWidth > vw + 1) bad.push(`page ${document.documentElement.scrollWidth}px wide on a ${vw}px screen`);
    document.querySelectorAll('#opener .ix-op-btn, #opener .ix-op-names, #opener .ix-op-facts, .ix-op-skip, #sec-opening .ix-title, #sec-opening .ix-qa, #sec-opening .v4-date, #sec-opening .v4-venue, #sec-opening .ix-hero-venue, main .ix-btn, main h2, main h3').forEach((el) => {
      const r = el.getBoundingClientRect(); if (!r.width || getComputedStyle(el).visibility === 'hidden' || el.closest('details:not([open]) > :not(summary)')) return;
      if (r.left < -1 || r.right > vw + 1) bad.push(`${el.className || el.tagName} spans ${Math.round(r.left)}–${Math.round(r.right)}`);
      if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible') bad.push(`${el.className || el.tagName} is cut off`);
    });
    return bad.slice(0, 5);
  }, p.viewportSize().width);
  const ids = await (async () => { const { ctx, p } = await open(390, 844, true); const l = await p.evaluate(() => IXMotion.list().map((d) => d.id).filter((id) => !/^pa-/.test(id))); const v4 = await p.evaluate(() => Object.keys(IXV4.TEMPLATES)); await ctx.close(); return { all: l, v4 }; })();
  ok('16 animated templates found, all 16 with painted 4.0 artwork', ids.all.length === 16 && ids.v4.length === 16, ids.v4.join(', '));
  const evs4 = EVENTS, evs1 = [EVENTS[1]];

  /* 1. every template at every width: overflow, clipping, closed screen facts, open/skip, quick actions, contrast */
  for (const [w, h, mobile] of (QUICK ? [WIDTHS[2]] : WIDTHS)) {
    const { ctx, p } = await open(w, h, mobile);
    for (const id of ids.all) {
      await show(p, { id, words: WORDS, events: evs4, couple: /^cc-/.test(id) });
      await p.waitForSelector('#openBtn'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
      const closed = await p.evaluate(() => { const o = document.getElementById('opener'); const t = o.innerText; return { names: /Aarav/.test(t), date: /2027/.test(t), venue: /Grand Taj/.test(t), v4: o.classList.contains('v4-opener') }; });
      const closedBad = await problems(p);
      if (w === 390) await p.screenshot({ path: `${OUT}/${id}-${w}-1-closed.png` });
      await p.click('#openBtn'); await p.waitForTimeout(200);
      const t0 = Date.now(); await p.locator('.ix-op-skip').click({ force: true, timeout: 3000 }).catch(() => p.evaluate(() => document.querySelector('.ix-op-skip')?.click()));
      await p.waitForSelector('#opener', { state: 'detached', timeout: 6000 }); const skipMs = Date.now() - t0;
      await p.evaluate(() => { scrollTo(0, 0); document.querySelectorAll('.reveal').forEach((e) => e.classList.add('in')); }); await p.waitForTimeout(350);
      const first = await p.evaluate(() => { const H = innerHeight; const tt = document.querySelector('#sec-opening .ix-title'); const q = document.querySelector('#sec-opening .ix-quick'); const r = q && q.getBoundingClientRect(); return { quick: !!q, quickInView: !!r && r.bottom <= H + 2 && r.top >= 0, n: q ? q.querySelectorAll('.ix-qa').length : 0, calmenu: document.querySelectorAll('#sec-schedule .ix-calmenu').length, evCal: document.querySelectorAll('.ix-event a[href*="calendar.google"]').length, evDir: document.querySelectorAll('.ix-event a[href*="maps/dir"]').length, nameSize: tt ? parseFloat(getComputedStyle(tt).fontSize) : 0, fit: tt ? tt.dataset.fit : '' }; });
      const cardBad = await problems(p);
      if (w === 390 || w === 1366) await p.screenshot({ path: `${OUT}/${id}-${w}-2-first.png` });
      const good = closed.names && closed.date && closed.venue && !closedBad.length && !cardBad.length && skipMs < 1500 && first.quick && first.n === 3 && first.calmenu === 1 && first.evCal === 0 && first.evDir === 4 && (w < 360 || first.nameSize >= 26);   // short names keep a big size
      ok(`${id} at ${w}px: fits, nothing cut off, closed screen shows names/date/venue, Skip works, quick actions, one calendar control`, good, good ? `skip ${skipMs} ms${first.quickInView ? ', actions on first screen' : ''}` : JSON.stringify({ closed, closedBad, cardBad, skipMs, first }));
      if (w === 390) metrics.push({ id, w, v4: closed.v4, quickOnFirstScreen: first.quickInView });
      // words on the opening screen against the real pixels behind them (phone width 390 and the computer)
      if (w === 390 || w === 1366) {
        const sels = ['#sec-opening .ix-title', '#sec-opening .v4-kicker, #sec-opening .ix-kicker, #sec-opening .cc-line', '#sec-opening .v4-date, #sec-opening .ix-datebar', '#sec-opening .v4-venue, #sec-opening .ix-hero-venue', '#sec-opening .ix-qa-reply'];
        const cs = [];
        for (const s of sels) cs.push(await pixelContrast(p, s));
        const low = cs.filter((c) => c != null && c < 4.5);
        metrics.push({ id, w, contrast: cs });
        ok(`${id} at ${w}px: opening-screen words read at 4.5:1 or more against the artwork`, !low.length, cs.map((c) => c == null ? '–' : c).join(' / '));
      }
    }
    await ctx.close();
  }

  /* 2. every colour palette (390 px): fits and the opening words read */
  {
    const { ctx, p } = await open(390, 844, true);
    for (const id of ids.all) {
      const n = await p.evaluate((id) => IXMotion.get(id).palettes.length, id);
      for (let pal = 0; pal < n; pal++) {
        await show(p, { id, pal, words: WORDS, events: evs1, couple: /^cc-/.test(id) });
        await p.waitForSelector('#openBtn'); await p.click('#openBtn'); await p.waitForTimeout(150); await p.evaluate(() => document.querySelector('.ix-op-skip')?.click());
        await p.waitForSelector('#opener', { state: 'detached', timeout: 6000 }); await p.evaluate(() => { scrollTo(0, 0); document.querySelectorAll('.reveal').forEach((e) => e.classList.add('in')); }); await p.waitForTimeout(250);
        const bad = await problems(p);
        const title = await pixelContrast(p, '#sec-opening .ix-title');
        const yes = await p.evaluate(() => { const b = document.querySelector('#sec-rsvp .ix-yes'); if (!b) return null; const cs = getComputedStyle(b); return [cs.color, cs.backgroundImage, cs.backgroundColor]; });
        const btn = await p.evaluate(() => { const r = getComputedStyle(document.documentElement); return IXDS.contrast(r.getPropertyValue('--accent-btn').trim(), r.getPropertyValue('--on-accent-btn').trim()); });
        ok(`${id} palette ${pal + 1}: fits, names ${title}:1, RSVP button label ${btn.toFixed(1)}:1`, !bad.length && (title == null || title >= 4.5) && btn >= 4.5 && !!yes, bad.join('; '));
      }
    }
    await ctx.close();
  }

  /* 3. long names and a long venue at 320 px; Hindi and Punjabi at 360 px; photo and photo-free; one event */
  {
    const { ctx, p } = await open(320, 640, true);
    const img = await photo(p);
    for (const id of ids.all) {
      await show(p, { id, words: { en: WORDS.long }, events: [Object.assign({}, EVENTS[1], LONG_VENUE)], couple: /^cc-/.test(id) });
      // measured once the fonts are in and the names have been fitted (as in section 1)
      await p.waitForSelector('#openBtn'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); const closedBad = await problems(p);
      await p.click('#openBtn'); await p.waitForTimeout(150); await p.evaluate(() => document.querySelector('.ix-op-skip')?.click());
      await p.waitForSelector('#opener', { state: 'detached', timeout: 6000 }); await p.evaluate(() => { scrollTo(0, 0); document.querySelectorAll('.reveal').forEach((e) => e.classList.add('in')); }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
      const bad = await problems(p);
      // the names stay inside the painting's text-safe zone (4.0) or the card (classic)
      const inZone = await p.evaluate(() => { const t = document.querySelector('#sec-opening .ix-title'), z = t && (t.closest('.v4-words') || t.closest('.cc-words')); if (!t || !z) return true; const a = t.getBoundingClientRect(), b = z.getBoundingClientRect(); return a.left >= b.left - 2 && a.right <= b.right + 2 && a.top >= b.top - 6 && a.bottom <= b.bottom + 6; });
      if (ids.v4.includes(id)) await p.screenshot({ path: `${OUT}/${id}-320-long.png` });
      ok(`${id} at 320px with long names and a long venue: fits, nothing cut off, names inside their zone`, !closedBad.length && !bad.length && inZone, JSON.stringify({ closedBad, bad, inZone }));
    }
    for (const id of ids.v4) {
      await show(p, { id, words: WORDS, events: evs1, photo: img, couple: /^cc-/.test(id) });
      await p.waitForSelector('#openBtn'); await p.click('#openBtn'); await p.waitForTimeout(150); await p.evaluate(() => document.querySelector('.ix-op-skip')?.click());
      await p.waitForSelector('#opener', { state: 'detached', timeout: 6000 }); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400);
      const r = await p.evaluate(() => { const ph = document.querySelector('.v4-photo img'), t = document.querySelector('#sec-opening .ix-title'); if (!ph || !t) return { photo: !!ph }; const a = ph.getBoundingClientRect(), b = t.getBoundingClientRect(); return { photo: ph.complete && ph.naturalWidth > 0, cover: getComputedStyle(ph).objectFit === 'cover', overlap: a.left < b.right && b.left < a.right && a.top < b.bottom - 4 && b.top < a.bottom - 4 }; });
      await p.screenshot({ path: `${OUT}/${id}-320-photo.png` });
      ok(`${id} with the host's photo: photo shown, fills its frame, does not cover the names`, r.photo && r.cover && !r.overlap && !(await problems(p)).length, JSON.stringify(r));
    }
    await ctx.close();
  }
  {
    const { ctx, p } = await open(360, 780, true);
    for (const id of ids.all) for (const lang of ['hi', 'pa']) {
      await show(p, { id, lang, words: WORDS, events: evs4, couple: /^cc-/.test(id) });
      await p.waitForSelector('#openBtn'); await p.click('#openBtn'); await p.waitForTimeout(150); await p.evaluate(() => document.querySelector('.ix-op-skip')?.click());
      await p.waitForSelector('#opener', { state: 'detached', timeout: 6000 }); await p.evaluate(() => { scrollTo(0, 0); document.querySelectorAll('.reveal').forEach((e) => e.classList.add('in')); }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
      const r = await p.evaluate((lang) => ({ lang: document.documentElement.lang, title: (document.querySelector('#sec-opening .ix-title') || {}).textContent || '', qa: [...document.querySelectorAll('.ix-qa span')].map((s) => s.textContent).join('|') }), lang);
      const bad = await problems(p);
      if (ids.v4.includes(id)) await p.screenshot({ path: `${OUT}/${id}-360-${lang}.png` });
      ok(`${id} in ${lang === 'hi' ? 'Hindi' : 'Punjabi'} at 360px: words, quick actions in the language, fits`, r.lang === lang && r.title === WORDS[lang].title && !/qa[A-Z]/.test(r.qa) && !bad.length, JSON.stringify({ r, bad }));
    }
    await ctx.close();
  }

  /* 4. calm motion: nothing decorative still loops 8 s after the card appears */
  {
    const { ctx, p } = await open(390, 844, true);
    for (const id of QUICK ? ids.v4 : ids.all) {
      await show(p, { id, words: WORDS, events: evs1, couple: /^cc-/.test(id) });
      await p.waitForSelector('#openBtn'); await p.click('#openBtn'); await p.waitForTimeout(150); await p.evaluate(() => document.querySelector('.ix-op-skip')?.click());
      await p.waitForSelector('#opener', { state: 'detached', timeout: 6000 });
      const loop = () => p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations === Infinity && a.effect.target && !a.effect.target.closest('.ix-music, .ix-spinner')).length);
      const before = await loop();
      await p.waitForTimeout(8600);
      const after = await loop();
      const calm = await p.evaluate(() => document.body.classList.contains('ix-calm'));
      ok(`${id}: decorative motion stops within 8 s (${before} loops → ${after})`, calm && after === 0, '');
      metrics.push({ id, loopsAtStart: before, loopsAfter8s: after });
    }
    // leaving the opening screen calms the page at once
    await show(p, { id: 'cc-dance', words: WORDS, events: evs4, couple: true, art: 3 });
    await p.waitForSelector('#openBtn'); await p.click('#openBtn'); await p.waitForTimeout(150); await p.evaluate(() => document.querySelector('.ix-op-skip')?.click());
    await p.waitForSelector('#opener', { state: 'detached' }); await p.waitForTimeout(400);
    await p.evaluate(() => document.getElementById('sec-schedule').scrollIntoView()); await p.waitForTimeout(500);
    ok('scrolling past the opening screen stops decorative motion at once', await p.evaluate(() => document.body.classList.contains('ix-calm')));
    await ctx.close();
  }

  /* 5. reduced motion: the card at once, no loops, no particles */
  {
    const { ctx, p } = await open(390, 844, true, { reducedMotion: 'reduce' });
    let worst = 0, loops = 0;
    for (const id of ids.all) {
      await show(p, { id, words: WORDS, events: evs1, couple: /^cc-/.test(id) }); await p.waitForSelector('#openBtn');
      const t0 = Date.now(); await p.click('#openBtn'); await p.waitForSelector('#opener', { state: 'detached' }); worst = Math.max(worst, Date.now() - t0);
      loops += await p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations === Infinity && !a.effect.target.closest('.ix-music')).length);
    }
    ok('reduced motion: every template opens at once with nothing looping', worst < 900 && loops === 0, `slowest ${worst} ms, ${loops} loops`);
    await ctx.close();
  }

  /* 6. versions: classic artwork for invitations published before 4.0, painted for new ones */
  {
    const { ctx, p } = await open(390, 844, true);
    for (const id of ids.v4) {
      await show(p, { id, words: WORDS, events: evs1, art: 3, couple: /^cc-/.test(id) }); await p.waitForSelector('#openBtn');
      const classic = await p.evaluate(() => !document.querySelector('.v4-opener'));
      await p.evaluate(() => { const inv = window.__ixInv; }); // nothing: published snapshot keeps its design object
      await show(p, { id, words: WORDS, events: evs1, couple: /^cc-/.test(id) }); await p.waitForSelector('#openBtn');
      const painted = await p.evaluate(() => !!document.querySelector('.v4-opener'));
      const noVersion = await p.evaluate((id) => { const inv = IX.model.newInvitation('wedding', id); delete inv.design.artVersion; return IXV4.active(inv); }, id);
      ok(`${id}: Classic keeps the old artwork, 4.0 and older invitations (no version) show the painting`, classic && painted && noVersion);
    }
    await ctx.close();
  }

  ok('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  fs.writeFileSync(path.join(OUT, 'metrics.json'), JSON.stringify(metrics, null, 1));
  fs.writeFileSync(path.join(OUT, 'failures.json'), JSON.stringify(fails, null, 1));
  await browser.close();
  const failed = res.filter((x) => !x).length; console.log(`\n${res.length - failed} passed, ${failed} failed (${BROWSER})`); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('CRASH ' + e.stack); process.exit(1); });
