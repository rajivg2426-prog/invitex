/* Cartoon Couple invitations, end to end on a phone:
 *   - the 4 scenes on the real guest page (closed opening, opened card), with ready couples,
 *     Hindi names, music set, animation running, no sideways scrolling;
 *   - a host's own cartoon picture: the plain background is removed and the cartoon dances in the scene;
 *   - the editor: step 1 → "Cartoon couple" → pick a scene and a couple, in under a minute.
 * Serves the files itself (no web server needed) unless BASE is given.
 * Usage: node tests/caricature-e2e.js [outDir]      BROWSER=webkit for Safari */
const pw = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const BASE = process.env.BASE || 'http://invitex.test/';
const BROWSER = process.env.BROWSER || 'chromium';
const OUT = process.argv[2] || __dirname + '/e2e-output/caricature-' + BROWSER; fs.mkdirSync(OUT, { recursive: true });
const results = []; const errs = [];
const ok = (t, c, n = '') => { results.push([t, !!c, n]); console.log((c ? 'PASS ' : 'FAIL ') + t + (n ? ' — ' + n : '')); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
async function serve(ctx) {
  // routes registered later win, so the files go first and the config stub (Demo/Local mode) last
  if (!process.env.BASE) await ctx.route(BASE + '**', (r) => {
    const u = new URL(r.request().url()); const f = path.join(ROOT, decodeURIComponent(u.pathname));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: 'not found' });
    return r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await ctx.route(/js\/config\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: "window.INVITEX_CONFIG={SUPABASE_URL:'',SUPABASE_ANON_KEY:'',DEFAULT_TIMEZONE:'Asia/Kolkata'};" }));
}
const SAMPLE = {
  'cc-dance': ['specs', 'hi', 'सिंपल', 'संग प्रिया'],
  'cc-scooter': ['safa', 'en', 'Aarav & Diya', '14 February 2027'],
  'cc-ghar': ['beard', 'en', 'Ananya ♥ Rahul', 'With the blessings of the Agarwal family'],
  'cc-varmala': ['classic', 'hi', 'रिया और कबीर', 'आपको सादर आमंत्रित करते हैं'],
};

(async () => {
  const browser = await pw[BROWSER].launch();
  const PROFILE = pw.devices[BROWSER === 'webkit' ? 'iPhone 13' : 'Pixel 7'];
  const ctx = await browser.newContext(PROFILE); await serve(ctx);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/fonts|ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto(BASE + 'invite.html?preview=1');
  await p.waitForFunction(() => !!window.IXCaricature && !!window.IXStore);
  const ids = await p.evaluate(() => Object.values(IXCaricature.SCENES).map((s) => s.id));
  ok('4 cartoon couple scenes are registered as premium designs', ids.length === 4 && (await p.evaluate((ids) => ids.every((id) => IXMotion.isPremium(id) && IXT.THEMES[id]), ids)), ids.join(', '));
  ok('6 ready cartoon couples', (await p.evaluate(() => IXCaricature.LOOKS.length)) === 6);
  ok('every scene and couple draws (24 combinations)', await p.evaluate(() => Object.keys(IXCaricature.SCENES).every((k) => IXCaricature.LOOKS.every((l) => /<svg/.test(IXCaricature.coupleSVG(k, IXCaricature.SCENES[k].palettes[0], l.id))))));
  ok('designs pass the Motion Engine checks', await p.evaluate((ids) => ids.every((id) => IXMotion.validate(IXMotion.get(id), { source: 'house' }).ok), ids));
  ok('names are escaped', await p.evaluate(() => !IXCaricature.heroHTML({ themeId: 'cc-dance', palette: IXCaricature.SCENES.dance.palettes[0], title: '<img src=x onerror=alert(1)>', lang: 'en' }).includes('<img src=x')));

  for (const id of ids) {
    const [look, lang, title, sub] = SAMPLE[id];
    await p.evaluate(([id, look, lang, title, sub]) => {
      const inv = IX.model.newInvitation('wedding', id); inv.design.artVersion = 3; // the artwork published before InviteX 4.0, which existing invitations keep; the painted 4.0 artwork is covered by tests/v4-design-e2e.js
      inv.id = 'cc-' + id; inv.languages = ['en', 'hi']; inv.defaultLang = lang;
      inv.text[lang] = Object.assign(inv.text[lang] || {}, { title, subtitle: sub, familyName: lang === 'hi' ? 'शर्मा परिवार' : 'The Sharma family' });
      inv.design.couple = { look };
      inv.media.music = IXLibrary.MUSIC.find((m) => m.id === IXCaricature.sceneOf(id).music).ref;
      Object.assign(inv.events[0], { date: '2027-02-14', start: '19:00', venue: 'Rambagh Gardens', city: 'Jaipur' });
      window.postMessage({ type: 'ix-preview', inv, opened: false, lang }, location.origin);
    }, [id, look, lang, title, sub]);
    await p.waitForSelector(`#opener[data-design="${id}"]`);
    await p.waitForTimeout(500);
    await p.screenshot({ path: `${OUT}/${id}-1-closed.png` });
    const dur = await p.evaluate((id) => IXMotion.get(id).opener.duration, id);
    await p.click('#openBtn');
    await p.waitForSelector('#opener', { state: 'detached', timeout: dur + 3000 });
    await p.waitForTimeout(1700);
    const r = await p.evaluate((title) => ({
      stage: !!document.querySelector('#sec-opening .cc-stage'),
      title: (document.querySelector('.cc-title') || {}).textContent === title,
      couple: !!document.querySelector('.cc-couple svg .cc-groom') && !!document.querySelector('.cc-couple svg .cc-bride'),
      moving: document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.cc-stage')).length,
      wide: document.documentElement.scrollWidth > innerWidth + 1,
      music: !!document.getElementById('musicBtn'),
      date: !!document.querySelector('.cc-details .ix-datebar'),
    }), title);
    await p.screenshot({ path: `${OUT}/${id}-2-card.png` });
    ok(`${id}: opens to the cartoon scene with names, couple, date and music`, r.stage && r.title && r.couple && r.date && r.music && !r.wide, JSON.stringify(r));
    ok(`${id}: the couple and the scene are animated`, r.moving >= 6, r.moving + ' animations');
  }

  // a host's own cartoon picture on a plain white background: background removed, dances in the scene
  const own = await p.evaluate(async () => {
    const cv = document.createElement('canvas'); cv.width = 600; cv.height = 800; const c = cv.getContext('2d');
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, 600, 800);
    const person = (x, col, skin) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - 70, 760); c.lineTo(x + 70, 760); c.lineTo(x + 40, 330); c.lineTo(x - 40, 330); c.fill(); c.fillStyle = skin; c.beginPath(); c.arc(x, 250, 80, 0, 7); c.fill(); c.fillStyle = '#222'; c.beginPath(); c.arc(x, 200, 82, Math.PI, 0); c.fill(); };
    person(200, '#f3ead6', '#d39a72'); person(400, '#d81b60', '#f4cfae');
    const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
    const cut = await IXCaricature.cutout(blob);
    const bmp = await createImageBitmap(cut.blob); const c2 = document.createElement('canvas'); c2.width = bmp.width; c2.height = bmp.height; const x2 = c2.getContext('2d'); x2.drawImage(bmp, 0, 0);
    const a = (x, y) => x2.getImageData(x, y, 1, 1).data[3];
    return { removed: cut.removed, corner: a(3, 3), person: a(Math.round(bmp.width * 0.33), Math.round(bmp.height * 0.7)), type: cut.blob.type, url: URL.createObjectURL(cut.blob) };
  });
  ok('own cartoon: the plain background becomes see-through, the people stay', own.removed > 0.4 && own.corner === 0 && own.person === 255, `removed ${(own.removed * 100).toFixed(0)}% of pixels, ${own.type}, corner ${own.corner}, person ${own.person}`);
  await p.evaluate((u) => {
    const inv = IX.model.newInvitation('wedding', 'cc-dance'); inv.id = 'cc-own';
    inv.text.en.title = 'Neha & Arjun'; inv.design.couple = { look: 'own' }; inv.media.couple = u;
    Object.assign(inv.events[0], { date: '2027-02-14', start: '19:00', venue: 'Rambagh Gardens', city: 'Jaipur' });
    window.postMessage({ type: 'ix-preview', inv, opened: true, lang: 'en' }, location.origin);
  }, own.url);
  await p.waitForSelector('.cc-couple img.cc-photo'); await p.waitForTimeout(900);
  ok('own cartoon: shown in the scene instead of a ready couple, and moving', await p.evaluate(() => !document.querySelector('.cc-couple svg') && document.querySelector('.cc-photo').getAnimations().length > 0));
  await p.screenshot({ path: `${OUT}/cc-own-cartoon.png` });

  // the editor: new wedding invitation → Cartoon couple → scene → couple
  const ed = await ctx.newPage();
  ed.on('pageerror', (e) => errs.push('editor: ' + e.message));
  await ed.goto(BASE + 'index.html#/new/wedding'); await ed.waitForSelector('#designCard'); await ed.waitForTimeout(600);
  const t0 = Date.now();
  await ed.click('[data-way=cartoon]'); await ed.waitForSelector('[data-cc-scene]');
  await ed.locator('#designCard').scrollIntoViewIfNeeded();
  await ed.screenshot({ path: `${OUT}/editor-1-scenes.png` });
  await ed.click('[data-cc-scene=scooter]'); await ed.waitForSelector('[data-cc-look]');
  await ed.click('[data-cc-look=safa]'); await ed.waitForTimeout(400);
  await ed.fill('#ccLine', 'Finally!!'); await ed.waitForTimeout(700);
  const st = await ed.evaluate(() => { const inv = window.__wizInv || null; return { theme: document.querySelector('[data-cc-scene=scooter]').classList.contains('on'), look: document.querySelector('[data-cc-look=safa]').classList.contains('on') }; });
  await ed.locator('[data-cc-look]').first().scrollIntoViewIfNeeded();
  await ed.screenshot({ path: `${OUT}/editor-2-couple.png` });
  ok('editor: Cartoon couple → scene → couple works in 3 taps', st.theme && st.look, `${Date.now() - t0} ms`);
  await ed.goto(BASE + 'index.html#/new/wedding'); await ed.waitForSelector('#designCard'); await ed.waitForTimeout(400);
  await ed.selectOption('#galOcc', 'all').catch(() => {});
  ok('the 4 cartoon scenes also appear in the design gallery', (await ed.locator('.design-tile [data-theme-pick^="cc-"]:not([data-pal-pick])').count()) === 4);

  // reduced motion: a still picture
  const rm = await browser.newContext({ ...PROFILE, reducedMotion: 'reduce' }); await serve(rm);
  const q = await rm.newPage();
  await q.goto(BASE + 'invite.html?preview=1'); await q.waitForFunction(() => !!window.IXCaricature && !!window.IXStore);
  await q.evaluate(() => { const inv = IX.model.newInvitation('wedding', 'cc-dance'); inv.design.artVersion = 3; inv.text.en.title = 'Still'; window.postMessage({ type: 'ix-preview', inv, opened: true, lang: 'en' }, location.origin); });
  await q.waitForSelector('.cc-stage'); await q.waitForTimeout(500);
  ok('reduce motion: the cartoon stands still', (await q.evaluate(() => document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.cc-stage') && a.playState === 'running' && a.effect.getComputedTiming().iterations === Infinity).length)) === 0);
  await rm.close();

  ok('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  fs.writeFileSync(OUT + '/results.json', JSON.stringify({ browser: BROWSER, results, errs }, null, 2));
  await browser.close();
  const failed = results.filter((r) => !r[1]).length;
  console.log(`\n${results.length - failed} passed, ${failed} failed (${BROWSER})`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
