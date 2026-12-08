/* Premium designs in the editor: gallery filters, live animated previews, choosing a design,
 * and the 3-step flow, on a desktop and a phone. BROWSER=webkit runs it in WebKit.
 * Usage: BASE=http://localhost:8765/ [BROWSER=webkit] node tests/premium-gallery-e2e.js [outDir] */
const pw = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8765/';
const BROWSER = process.env.BROWSER || 'chromium';
const OUT = process.argv[2] || __dirname + '/e2e-output/premium-gallery-' + BROWSER; fs.mkdirSync(OUT, { recursive: true });
const res = []; const errs = [];
const ok = (t, c, n = '') => { res.push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + t + (n ? ' — ' + n : '')); };
const stub = (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: "window.INVITEX_CONFIG={SUPABASE_URL:'',SUPABASE_ANON_KEY:'',DEFAULT_TIMEZONE:'Asia/Kolkata'};" });
(async () => {
  const b = await pw[BROWSER].launch();
  for (const [label, profile] of [['desktop', { viewport: { width: 1366, height: 900 } }], ['phone', pw.devices[BROWSER === 'webkit' ? 'iPhone 13' : 'Pixel 7']]]) {
    const ctx = await b.newContext(profile); await ctx.route(/js\/config\.js/, stub);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(label + ': ' + e.message));
    await p.goto(BASE + 'index.html#/new/wedding'); await p.waitForSelector('#designCard'); await p.waitForTimeout(800);
    ok(`${label}: three steps Choose, Personalise, Preview & Share`, (await p.locator('.step-tab').allInnerTexts()).map((t) => t.replace(/^\d\s*/, '').trim()).join(',') === 'Choose,Personalise,Preview & Share');
    await p.selectOption('#galOcc', 'all'); await p.waitForTimeout(300);
    ok(`${label}: 31 designs in All (4 cartoon couples, 1 premium artistic), 17 marked Premium animated`, (await p.locator('.design-tile').count()) === 31 && (await p.locator('.design-tile.premium').count()) === 17);
    await p.click('[data-gmotion]'); await p.waitForTimeout(300);
    ok(`${label}: Premium animated filter shows only the 17 premium designs`, (await p.locator('.design-tile').count()) === 17 && /17 designs/.test(await p.innerText('.gal-sum')));
    await p.selectOption('#galOcc', 'birthday'); await p.waitForTimeout(300);
    const bday = await p.locator('.design-tile [data-theme-pick]:not([data-pal-pick])').evaluateAll((els) => els.map((e) => e.dataset.themePick));
    ok(`${label}: occasion filter works with it (birthday)`, bday.includes('candy-celebration') && !bday.includes('palace-gold'), bday.join());
    await p.selectOption('#galOcc', 'all'); await p.waitForTimeout(300);
    if (!(await p.locator('[data-ganim=letter]').isVisible())) await p.click('#galMore');
    await p.click('[data-ganim=letter]'); await p.waitForTimeout(300);
    const letters = await p.locator('.design-tile [data-theme-pick]:not([data-pal-pick])').evaluateAll((els) => els.map((e) => e.dataset.themePick));
    ok(`${label}: Opening filter "Envelopes & letters"`, letters.sort().join() === 'cc-scooter,emerald-vows,lavender-letter,rose-envelope', letters.join());
    await p.click('#galClear'); await p.waitForTimeout(300);
    await p.click('[data-gmotion]'); await p.waitForTimeout(300);
    // InviteX 4.0: every premium tile shows its painting with the names (never a blank frame)
    const tiles = await p.evaluate(async () => { const els = [...document.querySelectorAll('.design-tile [data-v4-tile]')]; for (const e of els) { e.scrollIntoView(); const im = e.querySelector('.v4-tile-scene'); if (!im.complete) await new Promise((r) => { im.onload = im.onerror = r; setTimeout(r, 4000); }); } scrollTo(0, 0);
      return { n: els.length, painted: els.filter((e) => { const im = e.querySelector('.v4-tile-scene'); return im.complete && im.naturalWidth > 0; }).length, named: els.filter((e) => /\S/.test(e.querySelector('.v4-tile-words b').textContent)).length }; });
    ok(`${label}: all 16 premium tiles show their painting with the names`, tiles.n === 16 && tiles.painted === 16 && tiles.named === 16, JSON.stringify(tiles));
    await p.screenshot({ path: `${OUT}/${label}-premium-gallery.png` });
    // choose one: the live preview switches to it
    await p.locator('[data-theme-pick="midnight-gala"]').first().click(); await p.waitForTimeout(1200);
    const saved = await p.evaluate(async () => (await H.store.getInvitation(location.hash.split('/')[2])).theme);
    const fr = p.frameLocator('#pvIframe');
    ok(`${label}: choosing a premium design saves it and updates the preview`, saved === 'midnight-gala' && (await fr.locator('body').getAttribute('class')).includes('pm-d-midnight-gala'));
    if (label === 'desktop') {
      await p.click('#replayOpen'); await p.waitForTimeout(500);
      ok('desktop: Play opening shows the painted opening in the preview', (await fr.locator('#opener.v4-opener[data-v4="midnight-gala"]').count()) === 1);
      await fr.locator('#openBtn').click(); await p.waitForTimeout(3300);
      ok('desktop: …and it opens', (await fr.locator('#opener').count()) === 0);
    }
    ok(`${label}: no sideways scrolling`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await ctx.close();
  }
  ok('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  await b.close();
  const failed = res.filter((x) => !x).length;
  console.log(`\n${res.length - failed} passed, ${failed} failed (${BROWSER})`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
