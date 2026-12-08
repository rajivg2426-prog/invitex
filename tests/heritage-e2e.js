/* InviteX 3.2 Premium Artistic pilot: Royal Rajasthan Heritage, end to end.
 *   - the template is registered like every premium design and passes the engine checks;
 *   - guest page in English, हिन्दी and ਪੰਜਾਬੀ, one colour each: carved doors open, the four
 *     artwork layers load, the words are real text, the scene moves, nothing scrolls sideways;
 *   - long names stay readable; the host's photo replaces the scene; the host's own colour
 *     reaches the frame; reduced motion and "Animation: none" give a still card;
 *   - the share card / print picture draws offline;
 *   - the editor: search the gallery, pick the design, type the blessing and names, see the preview;
 *   - publish, open the guest link, RSVP yes, get the reference and check-in QR code.
 * Serves the files itself unless BASE is given. Isolated: Demo/Local mode, nothing online.
 * Usage: node tests/heritage-e2e.js [outDir]    BROWSER=webkit for Safari    RECORD=1 also saves a video */
const pw = require('playwright');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const BASE = process.env.BASE || 'https://invitex.test/'; // https: RSVP needs a secure context (crypto.subtle)
const BROWSER = process.env.BROWSER || 'chromium';
const OUT = process.argv[2] || __dirname + '/e2e-output/heritage-' + BROWSER; fs.mkdirSync(OUT, { recursive: true });
const ID = 'pa-royal-rajasthan';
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
// renders an invitation in the guest page (preview channel, like the editor does)
const show = (p, o) => p.evaluate((o) => {
  const inv = IX.model.newInvitation('wedding', o.id);
  inv.id = o.invId || 'rr-' + o.lang; inv.languages = ['en', 'hi', 'pa']; inv.defaultLang = o.lang; inv.paletteIndex = o.pal || 0;
  inv.text[o.lang] = Object.assign(inv.text[o.lang] || {}, o.words);
  Object.assign(inv.design, o.design || {});
  if (o.cover) inv.media.cover = o.cover;
  Object.assign(inv.events[0], { date: '2027-02-13', start: '19:00', venue: 'Rajmahal Gardens', city: 'Jaipur' });
  window.postMessage({ type: 'ix-preview', inv, opened: !!o.opened, lang: o.lang }, location.origin);
}, Object.assign({ id: ID }, o));

(async () => {
  const browser = await pw[BROWSER].launch();
  const PROFILE = pw.devices[BROWSER === 'webkit' ? 'iPhone 13' : 'Pixel 7'];
  const ctx = await browser.newContext(PROFILE); await serve(ctx);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/fonts|ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto(BASE + 'invite.html?preview=1');
  await p.waitForFunction(() => !!window.IXHeritage && !!window.IXStore);

  // 1. registration
  const reg = await p.evaluate((id) => ({ premium: IXMotion.isPremium(id), theme: !!IXT.THEMES[id], v: IXMotion.validate(IXMotion.get(id), { source: 'house' }), meta: IXMotion.galleryMeta().meta[id], pals: IXT.THEMES[id].palettes.length }), ID);
  ok('Royal Rajasthan is registered as a premium design with 3 colourways', reg.premium && reg.theme && reg.pals === 3);
  ok('it passes the Motion Engine checks with no warnings', reg.v.ok && !reg.v.warnings.length, JSON.stringify(reg.v));
  ok('gallery meta: wedding occasions and search words', reg.meta && reg.meta.occ.includes('wedding') && /rajasthan/.test(reg.meta.tags) && /palace doors/i.test(reg.meta.tags));
  ok('names are escaped (no HTML injection)', await p.evaluate((id) => !IXHeritage.heroHTML({ themeId: id, palette: IXT.THEMES[id].palettes[0], title: '<img src=x onerror=alert(1)>', lang: 'en' }).includes('<img src=x'), ID));
  ok('a designer cannot send door code', await p.evaluate(() => { const s = JSON.parse(JSON.stringify(IXMotion.get('palace-gold'))); s.id = 'd-test-doors'; s.author = { type: 'designer', id: 'x', name: 'x' }; s.art = { hero: '<svg viewBox="0 0 10 10"></svg>', door: '<svg></svg>' }; return !IXMotion.validate(s).ok; }));
  const layers = await p.evaluate(async () => Promise.all(['scene', 'couple', 'thumb'].map(async (n) => { const r = await fetch('img/premium/royal-rajasthan-painted/' + n + '.webp'); const b = await r.blob(); const im = await createImageBitmap(b); return [n, r.status, b.type, Math.round(b.size / 1024), im.width, im.height]; })));
  ok('the painted artwork layers are optimised WebP pictures (layers ≥ 900 px wide and under 350 KB, tile picture under 80 KB)', layers.every((l) => l[1] === 200 && (l[0] === 'thumb' ? l[3] < 80 : l[4] >= 900 && l[3] < 350)), JSON.stringify(layers));

  // 2. guest page in three languages and three colourways
  for (const [lang, pal] of [['en', 0], ['hi', 1], ['pa', 2]]) {
    await show(p, { lang, pal, words: WORDS[lang] });
    await p.waitForSelector(`#opener[data-design="${ID}"]`); await p.waitForTimeout(600);
    const doors = await p.evaluate(() => document.querySelectorAll('#opener .pm-door svg image[href*="royal-rajasthan-gate/"]').length);
    await p.screenshot({ path: `${OUT}/${lang}-1-closed.png` });
    await p.click('#openBtn'); await p.waitForTimeout(1100);
    await p.screenshot({ path: `${OUT}/${lang}-2-doors-opening.png` });
    await p.waitForSelector('#opener', { state: 'detached', timeout: 8000 }); await p.waitForTimeout(2600);
    const r = await p.evaluate((w) => {
      const imgs = [...document.querySelectorAll('.rr-stage image')].map((i) => i.getAttribute('href'));
      const t = document.querySelector('.rr-title');
      return {
        imgs: imgs.length, layered: ['scene', 'couple'].every((n) => imgs.some((h) => h.endsWith('royal-rajasthan-painted/' + n + '.webp'))),
        title: t && t.innerText.replace(/\s+/g, ' ').trim() === w.title.replace(/\s+/g, ' '),
        line: (document.querySelector('.rr-line') || {}).textContent || '',
        textIsText: !!t && t.tagName === 'H1',
        date: !!document.querySelector('.rr-details .ix-datebar'), venue: /Rajmahal/i.test((document.querySelector('.rr-details .ix-hero-venue') || {}).textContent || ''),
        moving: document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.rr-stage') && a.playState === 'running').length,
        wide: document.documentElement.scrollWidth > innerWidth + 1,
        alt: (document.querySelector('.rr-art') || {}).getAttribute && document.querySelector('.rr-art').getAttribute('aria-label'),
        bodyClass: document.body.classList.contains('pm-d-pa-royal-rajasthan'),
        dateText: (document.querySelector('.rr-details .ix-datebar') || {}).textContent || '',
        namesBottom: t ? t.getBoundingClientRect().bottom + scrollY : 9999,
      };
    }, WORDS[lang]);
    await p.screenshot({ path: `${OUT}/${lang}-3-card.png` });
    await p.screenshot({ path: `${OUT}/${lang}-4-full-page.png`, fullPage: true });
    ok(`${lang}: painted palace gate opens onto the painted scene`, doors === 2 && r.imgs === 2 && r.layered, JSON.stringify({ doors, imgs: r.imgs }));
    ok(`${lang}: names, blessing (in this language), date and venue are editable text, not baked into the picture`, r.title && r.textIsText && r.line.trim() === { en: '॥ Shubh Vivah ॥', hi: '॥ शुभ विवाह ॥', pa: '॥ ਸ਼ੁਭ ਵਿਆਹ ॥' }[lang] && r.date && r.venue, r.line);
    ok(`${lang}: the scene moves gently (camera, couple, lanterns, stars, lake)`, r.moving >= 10, r.moving + ' running animations');
    ok(`${lang}: fits the phone (no sideways scrolling), artwork has a text alternative`, !r.wide && /bride and groom/.test(r.alt || ''));
    ok(`${lang}: the rest of the card uses the royal style`, r.bodyClass);
    ok(`${lang}: the date is written in this language (no "M02" month)`, !/M\d\d/.test(r.dateText) && (lang !== 'pa' || /ਫ਼ਰਵਰੀ|ਫ਼ਰ/.test(r.dateText)) && (lang !== 'hi' || /फ़र/.test(r.dateText)), r.dateText.replace(/\s+/g, ' ').trim());
    ok(`${lang}: the couple's names are on the first screen without scrolling`, r.namesBottom <= (PROFILE.viewport.height), Math.round(r.namesBottom) + ' of ' + PROFILE.viewport.height + ' px');
  }

  // 2b. a short phone screen (390 x 664, a phone with its browser bars showing): names still on the first screen
  {
    const sc = await browser.newContext({ ...PROFILE, viewport: { width: 390, height: 664 } }); await serve(sc);
    const q = await sc.newPage(); await q.goto(BASE + 'invite.html?preview=1'); await q.waitForFunction(() => !!window.IXHeritage && !!window.IXStore);
    await show(q, { lang: 'en', opened: true, words: WORDS.en }); await q.waitForSelector('.rr-title'); await q.waitForTimeout(2600);
    const nb = await q.evaluate(() => document.querySelector('.rr-title').getBoundingClientRect().bottom);
    await q.screenshot({ path: `${OUT}/short-phone-cover.png` });
    ok('short phone (390 × 664): names are on the first screen, with room to spare', nb <= 664 - 60, Math.round(nb) + ' px');
    await sc.close();
  }

  // 3. long names
  await show(p, { lang: 'en', opened: true, words: { title: 'Aishwaryalakshmi Venkataraman & Siddharth Raghunathan Iyer', subtitle: WORDS.en.subtitle } });
  await p.waitForSelector('.rr-title'); await p.waitForTimeout(1200);
  const ln = await p.evaluate(() => {
    const t = document.querySelector('.rr-title'), r = t.getBoundingClientRect(), lh = parseFloat(getComputedStyle(t).lineHeight);
    const range = document.createRange(); range.selectNodeContents(t);
    const inside = [...range.getClientRects()].every((x) => x.left >= -1 && x.right <= innerWidth + 1);
    return { lines: Math.round(r.height / lh), inside, size: parseFloat(getComputedStyle(t).fontSize), wide: document.documentElement.scrollWidth > innerWidth + 1 };
  });
  await p.locator('.rr-words').screenshot({ path: `${OUT}/long-names.png` });
  ok('long names stay on screen in whole words, at a readable size', ln.inside && !ln.wide && ln.lines <= 4 && ln.size >= 22, JSON.stringify(ln));

  // 4. the host's photo inside the arch, and the host's own colour on the frame
  const photo = await p.evaluate(async () => {
    const cv = document.createElement('canvas'); cv.width = 600; cv.height = 900; const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, '#f6c28b'); g.addColorStop(1, '#7a3b52'); c.fillStyle = g; c.fillRect(0, 0, 600, 900);
    c.fillStyle = '#2b1a14'; c.beginPath(); c.arc(220, 380, 70, 0, 7); c.arc(380, 390, 66, 0, 7); c.fill(); c.fillRect(140, 450, 320, 450);
    return URL.createObjectURL(await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.9)));
  });
  await show(p, { lang: 'en', opened: true, words: WORDS.en, cover: photo, design: { accentColor: '#2f7f7a' } });
  await p.waitForSelector('.rr-photo'); await p.waitForTimeout(1200);
  const ph = await p.evaluate(() => ({ photo: !!document.querySelector('.rr-stage image.rr-photo'), layers: document.querySelectorAll('.rr-stage .rr-l').length, frame: [...document.querySelectorAll('.rr-art path')].some((s) => s.getAttribute('stroke') === '#2f7f7a'), label: document.querySelector('.rr-art').getAttribute('aria-label') }));
  await p.screenshot({ path: `${OUT}/own-photo-own-colour.png` });
  ok('the host’s photo takes the place of the illustrated scene inside the arch', ph.photo && ph.layers === 0 && /photo/.test(ph.label), JSON.stringify(ph));
  ok('the host’s own accent colour reaches the carved frame', ph.frame);

  // 5. share card / print picture: one self-contained SVG that draws without the network
  const card = await p.evaluate(async (id) => {
    const m = IXT.motif(IXT.THEMES[id].motif, IXT.THEMES[id].palettes[0]);
    const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(m.hero.replace('<svg ', '<svg width="390" height="520" '));
    await im.decode();
    const cv = document.createElement('canvas'); cv.width = 390; cv.height = 520; const c = cv.getContext('2d'); c.drawImage(im, 0, 0);
    const d = c.getImageData(195, 330, 1, 1).data;
    return { selfContained: !/href="(?!data:)/.test(m.hero), kb: Math.round(m.hero.length / 1024), centre: [d[0], d[1], d[2]] };
  }, ID);
  ok('share card / print picture is self-contained and draws (scene visible inside the arch)', card.selfContained && card.centre.some((v) => v > 40), JSON.stringify(card));

  // 6. reduced motion and "Animation: none": a still picture, no waiting
  const rm = await browser.newContext({ ...PROFILE, reducedMotion: 'reduce' }); await serve(rm);
  const q = await rm.newPage(); q.on('pageerror', (e) => errs.push('reduced: ' + e.message));
  await q.goto(BASE + 'invite.html?preview=1'); await q.waitForFunction(() => !!window.IXHeritage && !!window.IXStore);
  await show(q, { lang: 'en', words: WORDS.en });
  // Let the closed card finish its first paint (like a guest looking at the doors), then time the tap
  // inside the page: from the tap to the doors being gone, without the test tool's own delays.
  await q.waitForSelector('#openBtn'); await q.waitForTimeout(800);
  await q.evaluate(() => { const ob = document.getElementById('openBtn'); window.__tap = 0; window.__gone = 0;
    ob.addEventListener('pointerdown', () => { window.__tap = performance.now(); }, { once: true });
    ob.addEventListener('click', () => { if (!window.__tap) window.__tap = performance.now(); }, { once: true, capture: true });
    new MutationObserver((m, o) => { if (!document.getElementById('opener')) { window.__gone = performance.now(); o.disconnect(); } }).observe(document.body, { childList: true, subtree: true }); });
  await q.click('#openBtn');
  await q.waitForSelector('#opener', { state: 'detached', timeout: 3000 });
  const waited = Math.round(await q.evaluate(() => window.__gone - window.__tap));
  await q.waitForTimeout(400);
  // ongoing motion = a running animation or transition that has not finished within the next second
  await q.waitForTimeout(1000);
  const moving = await q.evaluate(() => document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.rr-hero') && a.playState === 'running').map((a) => (a.animationName || a.transitionProperty || 'anim') + ':' + a.effect.getComputedTiming().iterations + ':' + Math.round(a.effect.getComputedTiming().endTime)));
  await q.screenshot({ path: `${OUT}/reduced-motion.png` });
  ok('reduce motion: card shows at once and nothing moves', moving.length === 0 && waited < 1500, `${moving.length} running, opened in ${waited} ms ${moving.slice(0, 6).join(' ')}`);
  await rm.close();
  await show(p, { lang: 'en', opened: true, words: WORDS.en, design: { animation: 'none' } });
  await p.waitForSelector('.rr-title'); await p.waitForTimeout(500);
  ok('"Animation: none": still card', (await p.evaluate(() => document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.rr-hero') && a.playState === 'running').length)) === 0);

  // 7. the editor: gallery search → pick → blessing and names → live preview
  const ed = await ctx.newPage(); ed.on('pageerror', (e) => errs.push('editor: ' + e.message));
  await ed.goto(BASE + 'index.html#/new/wedding'); await ed.waitForSelector('#designCard'); await ed.waitForTimeout(800);
  await ed.selectOption('#galOcc', 'all').catch(() => {});
  await ed.fill('#galSearch', 'rajasthan heritage'); await ed.waitForTimeout(600);
  const found = await ed.locator('.design-tile [data-theme-pick]:not([data-pal-pick])').evaluateAll((els) => els.map((e) => e.dataset.themePick));
  ok('gallery search "rajasthan heritage" finds the new design', found.includes(ID), found.join());
  // quick look names the real opening (Palace doors), the same as the gallery badge, not "Gentle fade"
  if (await ed.locator(`[data-quick="${ID}"]`).count()) {
    await ed.locator(`[data-quick="${ID}"]`).first().click(); await ed.waitForSelector('.ql-modal .ql-facts');
    const facts = await ed.locator('.ql-modal .ql-facts').innerText();
    ok('quick look describes the opening as "Palace doors", matching the gallery badge', /Opening\s*Palace doors/i.test(facts) && !/Gentle fade/i.test(facts), facts.replace(/\s+/g, ' '));
    await ed.keyboard.press('Escape'); await ed.waitForTimeout(300);
  } else ok('quick look describes the opening as "Palace doors", matching the gallery badge', false, 'no quick look button');
  await ed.locator(`.design-tile [data-theme-pick="${ID}"]:not([data-pal-pick])`).first().scrollIntoViewIfNeeded();
  await ed.screenshot({ path: `${OUT}/editor-1-gallery-search.png` });
  await ed.fill('#galSearch', ''); await ed.waitForTimeout(400);
  if (await ed.locator('[data-gstyle="royal"]').count()) {
    if (!(await ed.locator('[data-gstyle="royal"]').isVisible())) await ed.click('#galMore');
    await ed.click('[data-gstyle="royal"]'); await ed.waitForTimeout(400);
    ok('Style filter "Royal" includes it', (await ed.locator(`.design-tile [data-theme-pick="${ID}"]`).count()) > 0);
    await ed.click('#galClear').catch(() => {}); await ed.waitForTimeout(300);
  }
  await ed.fill('#galSearch', 'rajasthan'); await ed.waitForTimeout(500);
  await ed.locator(`.design-tile [data-theme-pick="${ID}"][data-pal-pick="1"]`).first().click(); await ed.waitForTimeout(900);
  const styles = await ed.locator('[data-rr-card]').evaluateAll((els) => els.map((e) => e.dataset.rrCard + (e.classList.contains('on') ? '*' : '')));
  ok('step 1 offers the three painting styles, floral card first and chosen', styles.join() === 'floral*,arch,scene', styles.join());
  await ed.click('[data-rr-card="arch"]'); await ed.waitForTimeout(500);
  ok('picking the maroon arch style marks it chosen', (await ed.locator('[data-rr-card="arch"].on').count()) === 1);
  await ed.click('#nextBtn'); await ed.waitForSelector('#qk-title');
  await ed.fill('#qk-title', 'Meher & Kabir');
  if (!(await ed.locator('#tf-subtitle').isVisible())) await ed.click('#fpAll > summary');
  await ed.waitForSelector('#tf-subtitle');
  ok('step 2 offers the blessing line above the names', (await ed.locator('#tf-coupleLine').count()) === 1);
  await ed.fill('#tf-coupleLine', '॥ Shree Ganeshaya Namah ॥'); await ed.waitForTimeout(1600);
  // the preview frame can re-render while we type: find it again each time and open its doors until the names show
  let frame = null, pv = false, pvText = {};
  for (let i = 0; i < 16; i++) {
    frame = ed.frames().find((f) => /invite\.html/.test(f.url()));
    if (frame) {
      pvText = await frame.evaluate(() => { const ob = document.getElementById('openBtn'); if (ob) ob.click(); return { card: !!document.querySelector('.rr-card-arch'), t: (document.querySelector('.rr-title') || {}).textContent || '', l: (document.querySelector('.rr-line') || {}).textContent || '', pal: getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(), opener: !!document.getElementById('opener') }; }).catch(() => ({}));
      pv = true;
      if (/Meher/.test(pvText.t) && !pvText.opener) break;
    }
    await ed.waitForTimeout(750);
  }
  await ed.waitForTimeout(2400);
  await ed.screenshot({ path: `${OUT}/editor-2-personalise-preview.png` });
  ok('live preview shows the chosen colourway, blessing and names as typed', pv && /Meher/.test(pvText.t) && /Ganeshaya/.test(pvText.l) && pvText.pal === '#0d2e27' && pvText.card, JSON.stringify(pvText));

  // 8. publish, open the guest link, RSVP, reference and check-in QR (isolated local data).
  // A fresh host page does the publishing: the editor page may still be saving the draft,
  // and WebKit can close its database connection while it does.
  await ed.close();
  const hp = await ctx.newPage(); hp.on('pageerror', (e) => errs.push('host: ' + e.message));
  await hp.goto(BASE + 'index.html#/'); await hp.waitForFunction(() => !!window.H && !!H.store);
  const info = await hp.evaluate(async (id) => {
    const inv = IX.model.newInvitation('wedding', id);
    inv.text.en = Object.assign(inv.text.en || {}, { title: 'Aanya & Vihaan', subtitle: 'request the honour of your presence', familyName: 'The Rathore & Singh families' });
    inv.contact = { name: 'Rathore family', phone: '+91 98111 22233' };
    Object.assign(inv.events[0], { name: 'Wedding', date: '2027-02-13', start: '19:00', venue: 'Rajmahal Gardens', city: 'Jaipur' });
    inv.slug = 'aanya-vihaan-' + Date.now().toString(36);
    await H.store.saveInvitation(inv); await H.store.publish(inv);
    return { id: inv.id, slug: inv.slug };
  }, ID);
  const g = await ctx.newPage(); g.on('pageerror', (e) => errs.push('guest: ' + e.message));
  await g.goto(`${BASE}invite.html?i=${info.slug}`); await g.waitForSelector('#openBtn'); await g.click('#openBtn');
  await g.waitForSelector('#opener', { state: 'detached', timeout: 8000 });
  ok('published guest link opens the Royal Rajasthan card', (await g.locator('.rr-hero .rr-title').count()) === 1);
  await g.locator('#sec-rsvp').scrollIntoViewIfNeeded();
  await g.fill('#r-name', 'Pooja Nair'); await g.fill('#r-phone', '9123456780'); await g.click('.ix-yes');
  await g.waitForSelector('#thanks', { timeout: 8000 }).catch(async () => { await g.locator('#sec-rsvp').screenshot({ path: OUT + '/x-rsvp-failed.png' }); console.log('rsvp error:', await g.locator('#rsvpErr').innerText().catch(() => '?')); });
  await g.waitForTimeout(600);
  const rs = await hp.evaluate(async (id) => (await H.store.listRsvps(id)).map((r) => [r.name, r.status, r.ref]), info.id);
  const qr = await g.locator('#thanks .ix-qr svg, .ix-qr svg').count();
  await g.locator('#sec-rsvp').screenshot({ path: `${OUT}/rsvp-thanks-qr.png` });
  ok('RSVP saved once, with a reference and a check-in QR code', rs.length === 1 && rs[0][1] === 'yes' && !!rs[0][2] && qr >= 1, JSON.stringify(rs));
  await g.close();

  // 9. optional: a short recording of the opening and the scene (for visual review)
  if (process.env.RECORD) {
    const vctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, recordVideo: { dir: OUT + '/video', size: { width: 390, height: 844 } } }); await serve(vctx);
    const v = await vctx.newPage();
    await v.goto(BASE + 'invite.html?preview=1'); await v.waitForFunction(() => !!window.IXHeritage && !!window.IXStore);
    await show(v, { lang: 'en', words: WORDS.en }); await v.waitForSelector('#openBtn'); await v.waitForTimeout(1500);
    await v.click('#openBtn'); await v.waitForTimeout(9000);
    await v.mouse.wheel(0, 500); await v.waitForTimeout(1500); await v.mouse.wheel(0, 700); await v.waitForTimeout(1500);
    const vp = await v.video().path(); await vctx.close();
    try {
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', vp, '-vf', 'fps=30,scale=390:-2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT + '/royal-rajasthan-opening.mp4']);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', vp, '-vf', 'fps=12,scale=300:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer', OUT + '/royal-rajasthan-opening.gif']);
      ok('recording saved (MP4 and GIF)', fs.existsSync(OUT + '/royal-rajasthan-opening.mp4'));
    } catch (e) { console.log('ffmpeg not available, kept', vp); }
  }

  // 10. the painted artwork is the real artwork everywhere; the old vector art only with &art=vector in the host preview
  {
    const pp = await ctx.newPage(); pp.on('pageerror', (e) => errs.push(e.message));
    await pp.goto(BASE + 'invite.html?preview=1'); await pp.waitForFunction(() => !!window.IXHeritage && !!window.IXStore);
    await show(pp, { lang: 'en', words: WORDS.en, opened: true }); await pp.waitForSelector('.rr-title'); await pp.waitForTimeout(800);
    const r = await pp.evaluate(() => ({ imgs: [...document.querySelectorAll('.rr-stage image')].map((i) => i.getAttribute('href')), title: document.querySelector('.rr-title').textContent, lanterns: document.querySelectorAll('.rr-lantern').length, stars: document.querySelectorAll('.rr-star').length }));
    ok('painted artwork: painted background + couple layers, names still text, motion pieces kept', r.imgs.join() === 'img/premium/royal-rajasthan-painted/scene.webp,img/premium/royal-rajasthan-painted/couple.webp' && /Aanya/.test(r.title) && r.lanterns === 2 && r.stars === 10, JSON.stringify(r));
    const tile = await pp.evaluate(() => { const t = IXHeritage.TEMPLATES['royal-rajasthan']; const svg = IXHeritage.artSVG(t, t.palettes[0], { mode: 'thumb' }); return { painted: svg.includes(IXHeritageThumbs['royal-rajasthan'].slice(0, 200)), old: svg.includes('royal-rajasthan/sky') }; });
    ok('gallery tile / share card / print use the painted picture', tile.painted && !tile.old, JSON.stringify(tile));
    await pp.close();
    const q = await ctx.newPage(); await q.goto(BASE + 'invite.html?preview=1&art=vector'); await q.waitForFunction(() => !!window.IXHeritage && !!window.IXStore);
    await show(q, { lang: 'en', words: WORDS.en, opened: true }); await q.waitForSelector('.rr-title');
    ok('the old vector artwork shows only in the host preview with &art=vector (for comparison)', await q.evaluate(() => document.querySelectorAll('.rr-stage image[href*="royal-rajasthan/sky"]').length === 1));
    await q.close();
    const g = await ctx.newPage(); await g.goto(BASE + 'invite.html?art=vector'); await g.waitForFunction(() => !!window.IXHeritage);
    ok('a guest link with &art=vector still gets the painted artwork', await g.evaluate(() => IXHeritage.VECTOR_PREVIEW === false));
    await g.close();
  }

  // 11. revision 4 card formats (floral portrait, maroon arch): painted card, live words on top
  for (const card of ['floral', 'arch']) {
    const cp = await ctx.newPage(); cp.on('pageerror', (e) => errs.push(e.message));
    await cp.goto(BASE + 'invite.html?preview=1&card=' + card); await cp.waitForFunction(() => !!window.IXHeritage && !!window.IXStore);
    await show(cp, { lang: 'en', words: WORDS.en }); await cp.waitForSelector(`#opener[data-design="${ID}"]`); await cp.waitForTimeout(500);
    const closed = await cp.evaluate(() => document.querySelectorAll('#opener .pm-door svg image[href*="royal-rajasthan-gate/"]').length);
    await cp.click('#openBtn'); await cp.waitForSelector('#opener', { state: 'detached', timeout: 8000 }); await cp.waitForTimeout(1600);
    const r = await cp.evaluate((card) => {
      const box = document.querySelector('.rr-card-in').getBoundingClientRect(), img = document.querySelector('.rr-card-art');
      const inBox = (s) => { const e = document.querySelector(s); if (!e) return false; const b = e.getBoundingClientRect(); return b.left >= box.left - 1 && b.right <= box.right + 1 && b.top >= box.top - 1; };
      return { card: !!document.querySelector('.rr-card-' + card), art: img.complete && img.naturalWidth >= 900, alt: img.alt.length > 40, title: document.querySelector('.rr-title').textContent, inside: inBox('.rr-title') && inBox('.ix-datebar') && inBox('.ix-hero-venue'),
        moving: document.getAnimations().filter((a) => a.playState === 'running').length, lamps: document.querySelectorAll('.rr-lamp').length, wide: document.documentElement.scrollWidth > innerWidth + 1, namesBottom: document.querySelector('.rr-title').getBoundingClientRect().bottom, h: innerHeight };
    }, card);
    ok(`${card} card: doors open onto the painted card, words are live text inside it, lanterns glow`, closed === 2 && r.card && r.art && r.alt && /Aanya/.test(r.title) && r.inside && r.lamps >= 4 && r.moving > 0 && !r.wide && r.namesBottom <= r.h, JSON.stringify(r));
    await cp.screenshot({ path: `${OUT}/card-${card}.png` });
    await show(cp, { lang: 'en', opened: true, words: { title: 'Aishwaryalakshmi Venkataraman & Siddharth Raghunathan Iyer', subtitle: WORDS.en.subtitle } });
    await cp.waitForTimeout(900);
    const ln = await cp.evaluate(() => { const t = document.querySelector('.rr-title'), z = t.parentElement.getBoundingClientRect(), b = t.getBoundingClientRect(); return { size: parseFloat(getComputedStyle(t).fontSize), inZone: b.top >= z.top - 2 && b.bottom <= z.bottom + 2 && b.left >= z.left - 1 && b.right <= z.right + 1 }; });
    ok(`${card} card: long names fit their space at a readable size`, ln.inZone && ln.size >= 22, JSON.stringify(ln));
    await cp.close();
  }

  ok('no page errors', !errs.length, errs.slice(0, 5).join(' | '));
  await browser.close();
  const failed = results.filter((r) => !r[1]).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed (${BROWSER})`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('CRASH', e); process.exit(1); });
