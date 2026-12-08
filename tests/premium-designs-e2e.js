/* Premium Motion Engine: every one of the 12 premium designs on the real guest page.
 * For each design: the closed opening scene, the scene mid-animation, and the opened card,
 * on a phone (or DEVICE=desktop), plus checks that the opening runs, finishes, unlocks the page, and never
 * makes the page wider than the screen. Runs in Chromium, and in WebKit when BROWSER=webkit.
 * Usage: BASE=http://localhost:8765/ [BROWSER=webkit] node tests/premium-designs-e2e.js [outDir] */
const pw = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8765/';
const BROWSER = process.env.BROWSER || 'chromium';
const DEVICE = process.env.DEVICE || 'phone'; // phone | desktop
const OUT = process.argv[2] || __dirname + '/e2e-output/premium-' + BROWSER + '-' + DEVICE; fs.mkdirSync(OUT, { recursive: true });
const SHOTS = process.env.SHOTS !== '0';
const results = []; const errs = [];
const ok = (t, c, n = '') => { results.push([t, !!c, n]); console.log((c ? 'PASS ' : 'FAIL ') + t + (n ? ' — ' + n : '')); };
const stub = (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: "window.INVITEX_CONFIG={SUPABASE_URL:'',SUPABASE_ANON_KEY:'',DEFAULT_TIMEZONE:'Asia/Kolkata'};" });
const SAMPLE = {
  'rose-envelope': ['engagement', 'Ananya & Kabir', 'Together with their families'],
  'palace-gold': ['wedding', 'Priya & Rohan', 'The Sharma & Mehta families'],
  'emerald-vows': ['wedding', 'Meera & Arjun', 'With the blessings of our elders'],
  'lavender-letter': ['anniversary', 'Neha & Vikram', '10 years of love'],
  'ivory-heirloom': ['wedding', 'Isha & Dev', 'Request the pleasure of your company'],
  'midnight-gala': ['reception', 'An Evening for Tara & Kunal', 'Black tie'],
  'marigold-welcome': ['housewarming', 'Griha Pravesh', 'The Gupta family welcomes you'],
  'sacred-light': ['religious', 'Shri Satyanarayan Puja', 'The Iyer family invites you'],
  'candy-celebration': ['birthday', 'Riya turns 5!', 'Come party with us'],
  'alpine-celebration': ['festival', 'Pahadi Dham 2027', 'The Thakur family, Shimla'],
  'executive-reveal': ['corporate', 'Annual Leadership Offsite', 'InnovateX Pvt Ltd'],
  'stellar-launch': ['launch', 'Launching Orbit One', 'Bengaluru · Product launch'],
};
(async () => {
  const type = pw[BROWSER];
  const browser = await type.launch();
  const PROFILE = DEVICE === 'desktop' ? { viewport: { width: 1366, height: 900 } } : pw.devices[BROWSER === 'webkit' ? 'iPhone 13' : 'Pixel 7'];
  const ctx = await browser.newContext(PROFILE);
  await ctx.route(/js\/config\.js/, stub);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/fonts|ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto(BASE + 'invite.html?preview=1');
  await p.waitForFunction(() => !!window.IXMotion && !!window.IXStore);
  const ids = await p.evaluate(() => IXMotion.list().filter((d) => !/^(cc|pa)-/.test(d.id)).map((d) => d.id));
  ok('12 premium designs are registered', ids.length === 12, ids.join(', '));
  const scenes = await p.evaluate(() => IXMotion.list().filter((d) => !/^(cc|pa)-/.test(d.id)).map((d) => d.opener.scene));
  ok('every premium design has its own opening scene', new Set(scenes).size === 12, scenes.join(', '));
  const ambients = await p.evaluate(() => IXMotion.list().filter((d) => !/^(cc|pa)-/.test(d.id)).map((d) => d.ambient.kind));
  ok('every premium design has its own ambient effect', new Set(ambients).size === 12, ambients.join(', '));
  const art = await p.evaluate(() => IXMotion.list().filter((d) => !/^(cc|pa)-/.test(d.id)).map((d) => { const t = IXT.THEMES[d.id], m = IXT.motif(t.motif, t.palettes[0]); return (m.hero || '') + (m.corner || ''); }));
  ok('every premium design has its own artwork', new Set(art).size === 12 && art.every((a) => a.length > 400));
  ok('house designs pass the engine checks with no warnings', await p.evaluate(() => IXMotion.list().filter((d) => !/^(cc|pa)-/.test(d.id)).every((d) => { const v = IXMotion.validate(d, { source: 'house' }); return v.ok && !v.warnings.length; })));

  for (const id of ids) {
    const [cat, title, fam] = SAMPLE[id];
    // a fresh invitation in this design, with sample words and one event
    await p.evaluate(([id, cat, title, fam]) => {
      const inv = IX.model.newInvitation(cat, id); inv.design.artVersion = 3; // the artwork published before InviteX 4.0, which existing invitations keep; the painted 4.0 artwork is covered by tests/v4-design-e2e.js
      inv.id = 'pm-' + id; inv.text.en = Object.assign(inv.text.en || {}, { title, familyName: fam, subtitle: 'invite you to celebrate with them', message: 'Your presence will make our day complete.' });
      Object.assign(inv.events[0], { date: '2027-02-14', start: '19:00', venue: 'The Grand Palace', city: 'Jaipur' });
      window.__inv = inv;
      window.postMessage({ type: 'ix-preview', inv, opened: false, lang: 'en' }, location.origin);
    }, [id, cat, title, fam]);
    await p.waitForSelector(`#opener[data-design="${id}"]`);
    await p.waitForTimeout(500);
    const closedOk = await p.evaluate(() => document.body.classList.contains('locked') && document.documentElement.scrollWidth <= innerWidth + 1);
    if (SHOTS) await p.screenshot({ path: `${OUT}/${id}-1-closed.png` });
    const dur = await p.evaluate((id) => IXMotion.get(id).opener.duration, id);
    await p.click('#openBtn');
    await p.waitForTimeout(Math.round(dur * 0.45));
    const playing = await p.evaluate(() => { const o = document.getElementById('opener'); return !!o && o.classList.contains('opening') && document.getAnimations().length > 0; });
    if (SHOTS) await p.screenshot({ path: `${OUT}/${id}-2-opening.png` });
    await p.waitForSelector('#opener', { state: 'detached', timeout: dur + 3000 });
    await p.waitForTimeout(700);
    const after = await p.evaluate((id) => ({ unlocked: !document.body.classList.contains('locked'), opened: !!document.querySelector('main.opened'), amb: !!document.querySelector('.pm-amb-page'), cls: document.body.className.includes('pm-d-' + id), wide: document.documentElement.scrollWidth > innerWidth + 1, hero: !!document.querySelector('#sec-opening .ix-title') }), id);
    if (SHOTS) await p.screenshot({ path: `${OUT}/${id}-3-card.png` });
    ok(`${id}: closed scene, animation plays, card opens`, closedOk && playing && after.unlocked && after.opened && after.cls && after.hero && !after.wide, `opens in ${dur} ms, ambient ${after.amb ? 'on' : 'off'}`);
  }

  // reduced motion: no waiting, no ambient particles
  const rm = await browser.newContext({ ...PROFILE, reducedMotion: 'reduce' });
  await rm.route(/js\/config\.js/, stub);
  const q = await rm.newPage();
  await q.goto(BASE + 'invite.html?preview=1'); await q.waitForFunction(() => !!window.IXMotion && !!window.IXStore);
  await q.evaluate(() => { const inv = IX.model.newInvitation('wedding', 'palace-gold'); inv.text.en.title = 'Reduced'; window.postMessage({ type: 'ix-preview', inv, opened: false, lang: 'en' }, location.origin); });
  await q.waitForSelector('#opener');
  // time it inside the page (tap → overlay gone), so a slow test machine doesn't count against the app
  await q.evaluate(() => {
    window.__rm = {};
    document.getElementById('openBtn').addEventListener('click', () => { window.__rm.t0 = performance.now(); }, { capture: true });
    new MutationObserver((_, mo) => { if (!document.getElementById('opener')) { window.__rm.t1 = performance.now(); mo.disconnect(); } }).observe(document.body, { childList: true, subtree: true });
  });
  await q.click('#openBtn'); await q.waitForSelector('#opener', { state: 'detached' });
  const rmMs = await q.evaluate(() => Math.round(window.__rm.t1 - window.__rm.t0));
  ok('reduce motion: the opening finishes at once and no particles are drawn', rmMs >= 0 && rmMs < 600 && (await q.locator('.pm-amb-page').count()) === 0, rmMs + ' ms from tap to card');
  await rm.close();

  ok('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  fs.writeFileSync(OUT + '/results.json', JSON.stringify({ browser: BROWSER, device: DEVICE, results, errs }, null, 2));
  await browser.close();
  const failed = results.filter((r) => !r[1]).length;
  console.log(`\n${results.length - failed} passed, ${failed} failed (${BROWSER}, ${DEVICE})`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
