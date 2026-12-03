// Sample music & video library: pick a sample in the editor, publish, and check the guest page plays it.
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.env.OUT || __dirname + '/e2e-output/sample-library'; fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://localhost:8765/';
const results = []; const errs = [];
const ok = (t, cond, note = '') => { results.push([t, !!cond, note]); console.log((cond ? 'PASS ' : 'FAIL ') + t + (note ? ' — ' + note : '')); };
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { try { localStorage.setItem('ivx-alldetails', '1'); } catch (e) {} });   // this test drives the full form ("All details" open), not the Quick details card
  await ctx.route(/js\/config\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: "window.INVITEX_CONFIG={SUPABASE_URL:'',SUPABASE_ANON_KEY:'',DEFAULT_TIMEZONE:'Asia/Kolkata'};" }));
  const watch = (p, tag) => { p.on('pageerror', (e) => errs.push(tag + ' PAGEERR ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/maps|fonts|ERR_|403/.test(m.text())) errs.push(tag + ' ' + m.text()); }); };

  // every catalogue file exists and is small enough for phones
  const lib = await (async () => { const p = await ctx.newPage(); await p.goto(BASE + 'index.html'); const l = await p.evaluate(() => [...IXLibrary.MUSIC, ...IXLibrary.VIDEO].map((x) => [x.ref, x.poster || ''])); await p.close(); return l; })();
  const missing = lib.flatMap(([a, b]) => [a, b]).filter(Boolean).filter((f) => !fs.existsSync(__dirname + '/../' + f));
  const big = lib.filter(([a]) => fs.statSync(__dirname + '/../' + a).size > 1.5 * 1048576).map(([a]) => a);
  ok('LIB 1: every sample file exists and is under 1.5 MB', lib.length === 11 && !missing.length && !big.length, `items=${lib.length} missing=${missing} big=${big}`);

  const host = await ctx.newPage(); watch(host, 'host');
  await host.goto(BASE + 'index.html');
  await host.click('text=Create new invitation');
  await host.waitForSelector('.cat-grid');
  await host.click('[data-cat=wedding]');
  await host.click('#nextBtn');
  await host.waitForSelector('#tf-title');
  await host.fill('#tf-title', 'Kabir & Ananya');
  await host.fill('[data-ev="0.date"]', '2027-02-14');
  await host.fill('[data-ev="0.start"]', '19:00');
  await host.click('#fpPhotos > summary'); await host.waitForSelector('text=Audio & video');
  await host.locator('text=Audio & video').scrollIntoViewIfNeeded();
  await host.screenshot({ path: OUT + '/1-editor-before.png' });
  ok('LIB 1b: a new wedding invitation starts with Shehnai welcome', /Shehnai welcome/.test(await host.locator('.lib-chosen').first().innerText().catch(() => '')));

  // music picker
  await host.click('[data-lib=music]');
  await host.waitForSelector('.lib-list');
  const first = await host.locator('.lib-item b').first().innerText();
  const tag = await host.locator('.lib-item').first().locator('.lib-tag').count();
  ok('LIB 2: music picker lists 6 tracks, wedding tracks first', (await host.locator('.lib-item').count()) === 6 && tag === 1, `first=${first}`);
  await host.locator('[data-play]').first().click();
  await host.waitForTimeout(1200);
  const playing = await host.locator('[data-play].on').count();
  ok('LIB 3: ▶ plays a preview', playing === 1);
  await host.screenshot({ path: OUT + '/2-music-picker.png' });
  await host.locator('.lib-item').filter({ hasText: 'Sitar evening' }).locator('[data-use]').click();
  await host.waitForFunction(() => /Sitar evening/.test(document.querySelector('.lib-chosen').textContent));
  ok('LIB 4: chosen track shows on the card', /Sitar evening/.test(await host.locator('.lib-chosen').first().innerText()));

  // video picker
  await host.click('[data-lib=video]');
  await host.waitForSelector('.lib-vid');
  await host.waitForTimeout(800);
  ok('LIB 5: video picker lists 5 videos', (await host.locator('.lib-item').count()) === 5);
  await host.screenshot({ path: OUT + '/3-video-picker.png' });
  await host.locator('.lib-item').filter({ hasText: 'Golden sparkles' }).locator('[data-use]').click();
  await host.waitForFunction(() => document.querySelectorAll('.lib-chosen').length === 2);
  await host.locator('text=Audio & video').scrollIntoViewIfNeeded();
  await host.screenshot({ path: OUT + '/4-editor-after.png' });

  // publish
  await host.click('#nextBtn'); await host.waitForSelector('.pvs-pages'); await host.waitForSelector('#slug'); // step 3: Preview & Share
  await host.fill('#slug', 'sample-library-test');
  await host.waitForSelector('text=Available', { timeout: 5000 });
  await host.waitForTimeout(900);
  await host.click('#nextBtn');
  await host.waitForSelector('text=Guests are seeing the latest version', { timeout: 8000 });

  // guest on a phone
  // demo mode keeps invitations in this browser profile, so reuse the host's context for the guest view
  const g = await ctx.newPage(); watch(g, 'guest');
  await g.setViewportSize({ width: 390, height: 844 });
  await g.goto(BASE + 'invite.html?i=sample-library-test');
  await g.waitForSelector('#openBtn');
  await g.click('#openBtn'); await g.waitForTimeout(1500);
  const btn = await g.locator('#musicBtn').count();
  // music may already have started on "Open Invitation" (host setting); otherwise the guest taps ♪
  if (!(await g.locator('#musicBtn.on').count())) { await g.click('#musicBtn').catch(() => {}); await g.waitForTimeout(1200); }
  const musicOn = await g.locator('#musicBtn.on').count();
  ok('LIB 6: guest page has the music button and plays the sample', btn === 1 && musicOn === 1, `btn=${btn} on=${musicOn}`);
  await g.screenshot({ path: OUT + '/5-guest-hero.png' });
  await g.locator('#sec-media').scrollIntoViewIfNeeded();
  await g.waitForTimeout(1500);
  const vid = await g.evaluate(() => { const v = document.querySelector('.ix-video-lib video'); return v ? { src: v.getAttribute('src'), muted: v.muted, loop: v.loop, err: v.error && v.error.code } : null; });
  const over = await g.locator('.ix-vo-title').innerText().catch(() => '');
  ok('LIB 7: guest page shows the sample video with the title on it', vid && /golden-sparkles\.mp4$/.test(vid.src) && vid.muted && vid.loop && /Kabir/.test(over), JSON.stringify(vid) + ' ' + over);
  await g.screenshot({ path: OUT + '/6-guest-video.png' });

  // an invitation published before the library existed (music '') plays the occasion's track
  await host.evaluate(async () => {
    const inv = IX.model.newInvitation('birthday');
    inv.media.music = ''; inv.slug = 'old-birthday'; inv.text.en.title = 'Riya turns 5';
    await H.store.publish(inv);
  });
  const g2 = await ctx.newPage(); watch(g2, 'guest2');
  await g2.goto(BASE + 'invite.html?i=old-birthday'); await g2.waitForSelector('#openBtn');
  await g2.click('#openBtn'); await g2.waitForTimeout(1200);
  if (!(await g2.locator('#musicBtn.on').count())) { await g2.click('#musicBtn').catch(() => {}); await g2.waitForTimeout(1200); }
  ok('LIB 9: an older invitation with no music chosen plays the birthday sample', (await g2.locator('#musicBtn.on').count()) === 1);
  await g2.close();

  // a host who removes the music keeps it off for guests
  await host.evaluate(async () => {
    const inv = (await H.store.all('invitations')).find((i) => i.slug === 'sample-library-test');
    inv.media.music = 'none'; await H.store.publish(inv);
  });
  const g3 = await ctx.newPage(); watch(g3, 'guest3');
  await g3.goto(BASE + 'invite.html?i=sample-library-test'); await g3.waitForSelector('#openBtn');
  await g3.click('#openBtn'); await g3.waitForTimeout(1000);
  ok('LIB 10: music switched off stays off', (await g3.locator('#musicBtn').count()) === 0);
  await g3.close();

  ok('LIB 8: no page errors', !errs.length, errs.join(' | '));
  fs.writeFileSync(OUT + '/results.json', JSON.stringify({ results, errs }, null, 2));
  await browser.close();
  process.exit(results.every((r) => r[1]) ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
