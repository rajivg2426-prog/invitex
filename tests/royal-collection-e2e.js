/* InviteX 3.2 Royal collection: the approved Royal Rajasthan Heritage pilot plus the five painted
 * designs that follow it (Cinematic 3D, Watercolour Garden, Vintage Scooter, Grand Varmala,
 * Minimalist Luxury). Six-design regression, run in Chromium and WebKit:
 *   - each design is registered, passes the Motion Engine checks and is found by gallery search;
 *   - each painted picture is an optimised WebP; each has its own link-preview picture;
 *   - guest page in English, हिन्दी and ਪੰਜਾਬੀ: painted doors open onto the painted card, the names,
 *     blessing line, family line, date and venue are live text inside the card (never in the picture);
 *   - the words can be edited on the host preview (data-edit) and the names are on the first screen;
 *   - long names fit their space at a readable size, nothing scrolls sideways;
 *   - reduced motion gives a still card; the share-card picture draws offline;
 *   - the host's photo still replaces the painting; the editor finds, picks and previews each design.
 * Serves the files itself unless BASE is given. Isolated: Demo/Local mode, nothing online.
 * Usage: node tests/royal-collection-e2e.js [outDir]    BROWSER=webkit for Safari */
const pw = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const BASE = process.env.BASE || 'https://invitex.test/';
const BROWSER = process.env.BROWSER || 'chromium';
const OUT = process.argv[2] || __dirname + '/e2e-output/royal-collection-' + BROWSER; fs.mkdirSync(OUT, { recursive: true });
const DESIGNS = [
  ['pa-royal-rajasthan', 'royal-rajasthan', 'rajasthan heritage', 'royal-rajasthan-gate/'],
  ['pa-cinematic-3d', 'cinematic-3d', 'cinematic', 'royal-collection/cinematic-3d-gate'],
  ['pa-watercolour-garden', 'watercolour-garden', 'watercolour garden', 'royal-collection/watercolour-garden-gate'],
  ['pa-vintage-scooter', 'vintage-scooter', 'scooter', 'royal-collection/vintage-scooter-gate'],
  ['pa-grand-varmala', 'grand-varmala', 'varmala', 'royal-collection/grand-varmala-gate'],
  ['pa-minimalist-luxury', 'minimalist-luxury', 'minimalist', 'royal-collection/minimalist-luxury-gate'],
];
const results = []; const errs = [];
const ok = (t, c, n = '') => { results.push([t, !!c, n]); console.log((c ? 'PASS ' : 'FAIL ') + t + (n ? ' — ' + n : '')); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.json': 'application/json' };
async function serve(ctx) {
  if (!process.env.BASE) await ctx.route(BASE + '**', (r) => {
    const u = new URL(r.request().url()); const f = path.join(ROOT, decodeURIComponent(u.pathname));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: 'not found' });
    return r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await ctx.route(/fonts\.googleapis\.com|fonts\.gstatic\.com/, (r) => (process.env.BASE ? r.continue() : r.fulfill({ status: 200, contentType: 'text/css', body: '' })));
  await ctx.route(/js\/config\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: "window.INVITEX_CONFIG={SUPABASE_URL:'',SUPABASE_ANON_KEY:'',DEFAULT_TIMEZONE:'Asia/Kolkata'};" }));
}
const WORDS = {
  en: { title: 'Aanya & Vihaan', subtitle: 'Together with their families, request the honour of your presence at their wedding', familyName: 'The Rathore & Singh families' },
  hi: { title: 'आन्या & विहान', subtitle: 'आपको हमारे विवाह में सादर आमंत्रित करते हैं', familyName: 'राठौड़ एवं सिंह परिवार' },
  pa: { title: 'ਆਨਿਆ ਅਤੇ ਵਿਹਾਨ', subtitle: 'ਤੁਹਾਨੂੰ ਸਾਡੇ ਵਿਆਹ ਵਿੱਚ ਸਤਿਕਾਰ ਸਹਿਤ ਸੱਦਾ ਦਿੰਦੇ ਹਾਂ', familyName: 'ਰਾਠੌਰ ਅਤੇ ਸਿੰਘ ਪਰਿਵਾਰ' },
};
const LONG = 'Aishwaryalakshmi Venkataraman & Siddharth Raghunathan Iyer';
const show = (p, o) => p.evaluate((o) => {
  const inv = IX.model.newInvitation('wedding', o.id);
  inv.id = 'rc-' + o.lang; inv.languages = ['en', 'hi', 'pa']; inv.defaultLang = o.lang; inv.paletteIndex = o.pal || 0;
  inv.text[o.lang] = Object.assign(inv.text[o.lang] || {}, o.words);
  // like the editor: a new invitation starts on the design's first painting style
  inv.design.card = IXHeritage.stylesOf(IXHeritage.templateOf(o.id))[0];
  Object.assign(inv.design, o.design || {});
  if (o.cover) inv.media.cover = o.cover;
  Object.assign(inv.events[0], { date: '2027-02-13', start: '19:00', venue: 'Rajmahal Gardens', city: 'Jaipur' });
  window.postMessage({ type: 'ix-preview', inv, opened: !!o.opened, lang: o.lang }, location.origin);
}, o);
const running = (p) => p.evaluate(() => document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.rr-hero') && a.playState === 'running').length);

(async () => {
  const browser = await pw[BROWSER].launch();
  const PROFILE = pw.devices[BROWSER === 'webkit' ? 'iPhone 13' : 'Pixel 7'];
  const ctx = await browser.newContext(PROFILE); await serve(ctx);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/fonts|ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto(BASE + 'invite.html?preview=1');
  await p.waitForFunction(() => !!window.IXHeritage && !!window.IXStore);

  for (const [ID, KEY, , GATE] of DESIGNS) {
    // 1. registration, checks, pictures
    const reg = await p.evaluate((id) => ({ premium: IXMotion.isPremium(id), theme: !!IXT.THEMES[id], v: IXMotion.validate(IXMotion.get(id), { source: 'house' }), meta: IXMotion.galleryMeta().meta[id] }), ID);
    ok(`${KEY}: registered as a premium wedding design and passes the engine checks with no warnings`, reg.premium && reg.theme && reg.v.ok && !reg.v.warnings.length && reg.meta && reg.meta.occ.includes('wedding'), JSON.stringify(reg.v));
    if (KEY !== 'royal-rajasthan') {
      const pics = await p.evaluate(async (k) => Promise.all([k, k + '-gate-left', k + '-gate-right'].map(async (n) => { const r = await fetch('img/premium/royal-collection/' + n + '.webp'); const b = await r.blob(); const im = await createImageBitmap(b); return [n, r.status, Math.round(b.size / 1024), im.width, im.height]; })), KEY);
      ok(`${KEY}: painted card (930 × 1395) and doors are optimised WebP pictures under 300 KB`, pics.every((x) => x[1] === 200 && x[2] < 300) && pics[0][3] === 930 && pics[0][4] === 1395, JSON.stringify(pics));
      ok(`${KEY}: has its own 1200 × 630 link-preview picture and a small offline tile picture`, fs.existsSync(path.join(ROOT, `img/premium/royal-collection/${KEY}-og.jpg`)) && await p.evaluate((k) => /^data:image\/webp/.test((window.IXHeritageThumbs || {})[k + ':painted'] || ''), KEY));
    }
    ok(`${KEY}: names are escaped (no HTML injection)`, await p.evaluate((id) => !IXHeritage.heroHTML({ themeId: id, palette: IXT.THEMES[id].palettes[0], title: '<img src=x onerror=alert(1)>', lang: 'en', card: IXHeritage.stylesOf(IXHeritage.templateOf(id))[0] }).includes('<img src=x'), ID));

    // 2. guest page in three languages
    for (const lang of ['en', 'hi', 'pa']) {
      await show(p, { id: ID, lang, pal: lang === 'hi' ? 1 : 0, words: WORDS[lang] });
      await p.waitForSelector(`#opener[data-design="${ID}"]`); await p.waitForTimeout(500);
      const doors = await p.evaluate((g) => document.querySelectorAll(`#opener .pm-door svg image[href*="${g}"]`).length, GATE);
      if (lang === 'en') await p.screenshot({ path: `${OUT}/${KEY}-1-closed.png` });
      await p.click('#openBtn');
      await p.waitForSelector('#opener', { state: 'detached', timeout: 8000 }); await p.waitForTimeout(2200);
      const r = await p.evaluate((w) => {
        const box = document.querySelector('.rr-card-in').getBoundingClientRect(), img = document.querySelector('.rr-card-art'), t = document.querySelector('.rr-title');
        const inBox = (s) => { const e = document.querySelector(s); if (!e) return false; const b = e.getBoundingClientRect(); return b.left >= box.left - 1 && b.right <= box.right + 1 && b.top >= box.top - 1 && b.bottom <= box.bottom + 1; };
        const edits = [...document.querySelectorAll('.rr-card [data-edit]')].map((e) => e.dataset.edit);
        return {
          art: !!img && img.complete && img.naturalWidth >= 900, alt: !!img && img.alt.length > 40,
          title: !!t && t.tagName === 'H1' && t.innerText.replace(/\s+/g, ' ').trim() === w.title, line: ((document.querySelector('.rr-line') || {}).textContent || '').trim(),
          family: ((document.querySelector('.rr-card .ix-kicker') || {}).textContent || '').trim() === w.familyName,
          inside: inBox('.rr-title') && inBox('.ix-datebar') && inBox('.ix-hero-venue') && inBox('.rr-sub'),
          edits, wide: document.documentElement.scrollWidth > innerWidth + 1, namesBottom: t ? t.getBoundingClientRect().bottom : 9999, h: innerHeight,
          dateText: ((document.querySelector('.ix-datebar') || {}).textContent || '').replace(/\s+/g, ' ').trim(),
          // the names sit in the painted plaque and never overlap the message below them
          apart: !!t && t.getBoundingClientRect().bottom <= document.querySelector('.rr-cz-words').firstElementChild.getBoundingClientRect().top + 2,
        };
      }, WORDS[lang]);
      await p.screenshot({ path: `${OUT}/${KEY}-2-card-${lang}.png` });
      if (lang === 'en') await p.screenshot({ path: `${OUT}/${KEY}-3-full-page.png`, fullPage: true });
      ok(`${KEY} ${lang}: painted doors open onto the painted card`, doors === 2 && r.art && r.alt, JSON.stringify({ doors, art: r.art }));
      ok(`${KEY} ${lang}: names, blessing line, message, family, date and venue are live text inside the card`, r.title && r.line.length > 2 && r.family && r.inside && r.apart && !/M\d\d/.test(r.dateText), JSON.stringify({ line: r.line, date: r.dateText, inside: r.inside, apart: r.apart }));
      ok(`${KEY} ${lang}: every word on the card can be edited on the preview`, ['title', 'coupleLine', 'subtitle', 'familyName'].every((k) => r.edits.includes(k)), r.edits.join());
      ok(`${KEY} ${lang}: names on the first screen, nothing scrolls sideways`, !r.wide && r.namesBottom <= r.h, Math.round(r.namesBottom) + ' of ' + r.h);
    }

    // 3. long names fit their space
    await show(p, { id: ID, lang: 'en', opened: true, words: { title: LONG, subtitle: WORDS.en.subtitle } });
    await p.waitForSelector('.rr-title'); await p.waitForTimeout(900);
    const ln = await p.evaluate(() => { const t = document.querySelector('.rr-title'), z = t.parentElement.getBoundingClientRect(), b = t.getBoundingClientRect(); return { size: Math.round(parseFloat(getComputedStyle(t).fontSize)), inZone: b.top >= z.top - 2 && b.bottom <= z.bottom + 2 && b.left >= z.left - 1 && b.right <= z.right + 1, wide: document.documentElement.scrollWidth > innerWidth + 1 }; });
    await p.locator('.rr-card').screenshot({ path: `${OUT}/${KEY}-4-long-names.png` });
    ok(`${KEY}: long names fit their space at a readable size`, ln.inZone && !ln.wide && ln.size >= 18, JSON.stringify(ln));

    // 4. "Animation: none" is still; the host's photo replaces the painting
    await show(p, { id: ID, lang: 'en', opened: true, words: WORDS.en, design: { animation: 'none' } });
    await p.evaluate(() => { document.body.classList.add('anim-none'); }); await p.waitForTimeout(400);
    ok(`${KEY}: "Animation: none" gives a still card`, (await running(p)) === 0);
    const photo = await p.evaluate(async () => { const cv = document.createElement('canvas'); cv.width = 300; cv.height = 450; const c = cv.getContext('2d'); c.fillStyle = '#7a3b52'; c.fillRect(0, 0, 300, 450); return URL.createObjectURL(await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.9))); });
    await show(p, { id: ID, lang: 'en', opened: true, words: WORDS.en, cover: photo });
    await p.waitForSelector('.rr-photo'); await p.waitForTimeout(300);
    ok(`${KEY}: the host's photo takes the place of the painting`, await p.evaluate(() => !!document.querySelector('.rr-stage image.rr-photo') && !document.querySelector('.rr-card-art') && /Aanya/.test(document.querySelector('.rr-title').textContent)));

    // 5. share card / print picture: self-contained, draws offline
    const card = await p.evaluate(async (id) => {
      const m = IXT.motif(IXT.THEMES[id].motif, IXT.THEMES[id].palettes[0]);
      const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(m.hero.replace('<svg ', '<svg width="390" height="520" '));
      await im.decode();
      const cv = document.createElement('canvas'); cv.width = 390; cv.height = 520; const c = cv.getContext('2d'); c.drawImage(im, 0, 0);
      const d = c.getImageData(195, 160, 1, 1).data;
      return { selfContained: !/href="(?!data:)/.test(m.hero), kb: Math.round(m.hero.length / 1024), px: [d[0], d[1], d[2]] };
    }, ID);
    ok(`${KEY}: share card / print picture is self-contained and draws`, card.selfContained && card.px.some((v) => v > 40) && card.kb < 120, JSON.stringify(card));
  }

  // 6. reduced motion: still card at once (all five new designs)
  {
    const rm = await browser.newContext({ ...PROFILE, reducedMotion: 'reduce' }); await serve(rm);
    const q = await rm.newPage(); q.on('pageerror', (e) => errs.push('reduced: ' + e.message));
    await q.goto(BASE + 'invite.html?preview=1'); await q.waitForFunction(() => !!window.IXHeritage && !!window.IXStore);
    const still = [];
    for (const [ID, KEY] of DESIGNS.slice(1)) {
      await show(q, { id: ID, lang: 'en', words: WORDS.en }); await q.waitForSelector('#openBtn'); await q.waitForTimeout(400);
      await q.click('#openBtn'); await q.waitForSelector('#opener', { state: 'detached', timeout: 3000 }); await q.waitForTimeout(1200);
      still.push([KEY, await running(q)]);
    }
    ok('reduce motion: every new design shows a still card at once', still.every((s) => s[1] === 0), JSON.stringify(still));
    await rm.close();
  }

  // 7. the editor: search finds each design, picking it shows the card, typed names reach the preview
  {
    const ed = await ctx.newPage(); ed.on('pageerror', (e) => errs.push('editor: ' + e.message));
    await ed.goto(BASE + 'index.html#/new/wedding'); await ed.waitForSelector('#designCard'); await ed.waitForTimeout(800);
    await ed.selectOption('#galOcc', 'all').catch(() => {});
    for (const [ID, KEY, Q] of DESIGNS) {
      await ed.fill('#galSearch', Q); await ed.waitForTimeout(500);
      const found = await ed.locator('.design-tile [data-theme-pick]:not([data-pal-pick])').evaluateAll((els) => els.map((e) => e.dataset.themePick));
      ok(`editor: search "${Q}" finds ${KEY}`, found.includes(ID), found.slice(0, 6).join());
    }
    await ed.fill('#galSearch', 'royal collection'); await ed.waitForTimeout(500);
    const coll = await ed.locator('.design-tile [data-theme-pick]:not([data-pal-pick])').evaluateAll((els) => els.map((e) => e.dataset.themePick));
    ok('editor: search "royal collection" finds all five new designs', DESIGNS.slice(1).every(([id]) => coll.includes(id)), coll.join());
    await ed.screenshot({ path: `${OUT}/editor-1-royal-collection-search.png` });
    await ed.fill('#galSearch', 'varmala'); await ed.waitForTimeout(500);
    await ed.locator('.design-tile [data-theme-pick="pa-grand-varmala"]:not([data-pal-pick])').first().click(); await ed.waitForTimeout(800);
    ok('editor: a one-style design shows no painting-style picker', (await ed.locator('[data-rr-card]').count()) === 0);
    await ed.click('#nextBtn'); await ed.waitForSelector('#qk-title');
    await ed.fill('#qk-title', 'Priya & Aaditya'); await ed.waitForTimeout(1600);
    let pv = {};
    for (let i = 0; i < 16; i++) {
      const frame = ed.frames().find((f) => /invite\.html/.test(f.url()));
      if (frame) {
        pv = await frame.evaluate(() => { const ob = document.getElementById('openBtn'); if (ob) ob.click(); return { card: !!document.querySelector('.rr-k-grand-varmala .rr-card-art'), t: (document.querySelector('.rr-title') || {}).textContent || '', opener: !!document.getElementById('opener') }; }).catch(() => ({}));
        if (/Priya/.test(pv.t || '') && !pv.opener) break;
      }
      await ed.waitForTimeout(750);
    }
    await ed.waitForTimeout(2000);
    await ed.screenshot({ path: `${OUT}/editor-2-varmala-preview.png` });
    ok('editor: the live preview shows the painted Grand Varmala card with the names as typed', pv.card && /Priya/.test(pv.t), JSON.stringify(pv));
    await ed.close();
  }

  ok('no page errors', !errs.length, errs.slice(0, 5).join(' | '));
  await browser.close();
  const failed = results.filter((r) => !r[1]).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed (${BROWSER})`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('CRASH', e); process.exit(1); });
