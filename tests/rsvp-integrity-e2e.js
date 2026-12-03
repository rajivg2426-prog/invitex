/* One-tap RSVP integrity (Issue #57). Serve the repo (python3 -m http.server 8765) and run:
 *   node tests/rsvp-integrity-e2e.js [outDir]        BROWSER=webkit for Safari's engine
 * Direct link, no login. Identified guest: one tap, no required extra questions. General link:
 * only name + mobile. Then: double taps, family-size limits, children count, edit, a dropped
 * connection with retry, and the same family replying twice from another phone.
 * Forces Demo/Local mode (js/config.js stubbed): no database is touched. */
const pw = require('playwright'); const { devices } = pw; const engine = pw[process.env.BROWSER || 'chromium'];
const PHONE = process.env.BROWSER === 'webkit' ? 'iPhone 13' : 'Pixel 7';
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8765/', OUT = process.argv[2] || __dirname + '/e2e-output/rsvp-integrity'; fs.mkdirSync(OUT, { recursive: true });
const res = []; const ok = (t, c, n = '') => { res.push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + t + (n ? ' — ' + n : '')); };
(async () => {
  const b = await engine.launch();
  const ctx = await b.newContext({ ...devices[PHONE] });
  await ctx.route(/wa\.me/, (r) => r.fulfill({ status: 200, body: 'stub' }));
  await ctx.route(/js\/config\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: "window.INVITEX_CONFIG={ENV:'staging',SUPABASE_URL:'',SUPABASE_ANON_KEY:'',DEFAULT_TIMEZONE:'Asia/Kolkata'};" }));
  const errs = []; ctx.on('page', (p) => p.on('pageerror', (e) => errs.push(e.message)));
  const host = await ctx.newPage();
  await host.goto(BASE + 'index.html'); await host.waitForFunction(() => window.H && H.store);
  const info = await host.evaluate(async () => {
    const inv = IX.model.newInvitation('wedding', 'palace-gold');
    inv.text.en.title = 'Simran & Harpreet'; inv.slug = 'rsvp-integrity-test';
    Object.assign(inv.events[0], { date: '2027-03-01', start: '11:00', venue: 'Gurdwara Sahib', city: 'Ludhiana' });
    inv.contact = { name: 'Kaur family', phone: '+91 98111 22233' }; inv.settings.maxPerInvite = 5;
    await H.store.saveInvitation(inv); await H.store.publish(inv);
    await H.store.saveGuest({ invitationId: inv.id, name: 'Gurpreet Singh', phone: '98765 43210', allowed: 4 });
    await H.store.saveGuest({ invitationId: inv.id, name: 'Anjali Mehta', phone: '98100 00001', allowed: 2 });
    const gs = await H.store.listGuests(inv.id);
    return { id: inv.id, slug: inv.slug, g1: gs.find((g) => g.name === 'Gurpreet Singh').token, g2: gs.find((g) => g.name === 'Anjali Mehta').token };
  });
  const rsvps = () => host.evaluate(async (id) => (await H.store.listRsvps(id)).map((r) => ({ name: r.name, phone: r.phone, status: r.status, n: r.adults + r.children, kids: r.children })), info.id);
  const open = async (c, url) => { const p = await c.newPage(); await p.goto(url); await p.waitForSelector('#openBtn, #sec-rsvp'); if (await p.locator('#openBtn').count()) { await p.click('#openBtn'); const sk = p.locator('.ix-op-skip'); if (await sk.count()) await sk.click({ force: true }).catch(() => {}); } await p.waitForSelector('#opener', { state: 'detached' }).catch(() => {}); await p.locator('#sec-rsvp').scrollIntoViewIfNeeded(); await p.waitForTimeout(300); return p; };

  // 1. identified guest: direct link, no login, nothing to type, one tap
  let p = await open(ctx, `${BASE}invite.html?i=${info.slug}&g=${info.g1}`);
  ok('direct link opens without any sign-in', (await p.locator('input[type=password], #login, [href*="login"]').count()) === 0);
  const typed = await p.locator('#rsvpForm input:visible:not([type=hidden]):not([readonly])').evaluateAll((els) => els.filter((e) => e.required || e.getAttribute('aria-required') === 'true').length);
  ok('identified guest: no required boxes to fill', typed === 0, 'required visible boxes: ' + typed);
  await p.locator('#rsvpBox').screenshot({ path: OUT + '/1-identified.png' });
  // double tap must save once
  await p.locator('.ix-yes').dblclick(); await p.waitForSelector('#thanks');
  await p.waitForTimeout(400);
  let r = await rsvps();
  ok('one tap (even a double tap) saves exactly one reply, with the guest\'s family size', r.length === 1 && r[0].status === 'yes' && r[0].n === 4, JSON.stringify(r));
  ok('clear confirmation with a Change button', (await p.locator('#thanks').isVisible()) && (await p.locator('#changeBtn').count()) === 1);
  await p.locator('#rsvpBox').screenshot({ path: OUT + '/2-confirmed.png' });
  // 2. edit: fewer people, then decline; the same record changes
  await p.click('#changeBtn'); await p.fill('input[name=adults]', '2'); await p.click('.ix-yes'); await p.waitForSelector('#thanks');
  r = await rsvps(); ok('edit: count changes on the same reply', r.length === 1 && r[0].n === 2, JSON.stringify(r));
  // 3. family-size limit: a guest allowed 4 cannot say 6 (typed past the stepper)
  await p.click('#changeBtn'); await p.fill('input[name=adults]', '6'); await p.click('.ix-yes');
  await p.waitForSelector('#rsvpErr:not([hidden])'); const limitMsg = await p.locator('#rsvpErr').innerText();
  r = await rsvps(); ok('family-size limit: 6 refused for a guest allowed 4, reply unchanged', /4/.test(limitMsg) && r[0].n === 2, limitMsg);
  // stepper never goes past the limit
  await p.fill('input[name=adults]', '4'); const plus = p.locator('[data-step=adults][data-d="1"]');
  if (await plus.count()) { await plus.click(); await plus.click(); }
  ok('the + button stops at the family-size limit', (await p.inputValue('input[name=adults]')) === '4');
  // 4. dropped connection: error shown, buttons usable again, retry saves once
  await p.evaluate(async () => { const s = await window.IXStore; const real = s.submitRsvp.bind(s); let n = 0; s.submitRsvp = (...a) => (n++ === 0 ? Promise.reject(new TypeError('Failed to fetch')) : real(...a)); });
  await p.fill('input[name=adults]', '3'); await p.click('.ix-yes');
  await p.waitForSelector('#rsvpErr:not([hidden])'); const netMsg = await p.locator('#rsvpErr').innerText();
  const enabled = await p.locator('.ix-yes').isEnabled();
  await p.locator('#rsvpBox').screenshot({ path: OUT + '/3-connection-lost.png' });
  ok('dropped connection: plain message, Yes button works again', enabled && /connection|internet|again/i.test(netMsg) && !/Failed to fetch/.test(netMsg), netMsg);
  await p.click('.ix-yes'); await p.waitForSelector('#thanks');
  r = await rsvps(); ok('retry after a dropped connection saves once', r.length === 1 && r[0].n === 3, JSON.stringify(r));
  // 5. general link: only name + mobile are needed (Demo mode keeps data per browser profile, so the
  //    "other phone" is the same profile with this phone's remembered reply and details cleared)
  p = await open(ctx, `${BASE}invite.html?i=${info.slug}`);
  await p.evaluate(() => { try { localStorage.removeItem('ivx-me'); Object.keys(localStorage).filter((k) => k.startsWith('ivx-rsvp-')).forEach((k) => localStorage.removeItem(k)); } catch (e) {} });
  await p.reload(); await p.waitForSelector('#openBtn, #sec-rsvp'); if (await p.locator('#openBtn').count()) await p.click('#openBtn'); await p.waitForSelector('#opener', { state: 'detached' }).catch(() => {});
  await p.locator('#sec-rsvp').scrollIntoViewIfNeeded();
  const req = await p.locator('#rsvpForm [required]:visible, #rsvpForm [aria-required=true]:visible').evaluateAll((els) => els.map((e) => e.name));
  ok('general link: only name and mobile are required', req.sort().join(',') === 'name,phone', req.join(','));
  await p.locator('#rsvpBox').screenshot({ path: OUT + '/4-general-link.png' });
  await p.click('.ix-yes'); await p.waitForSelector('#rsvpErr:not([hidden])');
  ok('empty name is caught before sending', (await rsvps()).length === 1);
  await p.fill('#r-name', 'Rohit Bansal'); await p.fill('#r-phone', '98222 33344');
  await p.fill('input[name=adults]', '5'); await p.locator('.ix-yes').dblclick(); await p.waitForSelector('#thanks');
  r = await rsvps(); ok('general link: one reply saved for a family of 5 (the invitation limit)', r.length === 2 && r.some((x) => x.phone.includes('98222') && x.n === 5), JSON.stringify(r));
  // 7. same family again from "another phone" (no edit token on this browser): refused as a duplicate
  await p.evaluate(() => { Object.keys(localStorage).filter((k) => k.startsWith('ivx-rsvp-') || k === 'ivx-me').forEach((k) => localStorage.removeItem(k)); });
  await p.reload(); await p.waitForSelector('#openBtn, #sec-rsvp'); if (await p.locator('#openBtn').count()) await p.click('#openBtn'); await p.waitForSelector('#opener', { state: 'detached' }).catch(() => {});
  await p.fill('#r-name', 'Rohit B'); await p.fill('#r-phone', '+91 98222 33344'); await p.click('.ix-yes');
  await p.waitForSelector('#rsvpErr:not([hidden])'); const dupMsg = await p.locator('#rsvpErr').innerText();
  r = await rsvps(); ok('same mobile number replying again from another phone: told they already replied, no second reply', r.length === 2 && dupMsg.length > 5, dupMsg);
  // 8. over the invitation's family limit on the general link
  await p.fill('#r-name', 'Big Family'); await p.fill('#r-phone', '98333 44455'); await p.fill('input[name=adults]', '9'); await p.click('.ix-yes');
  await p.waitForSelector('#rsvpErr:not([hidden])');
  r = await rsvps(); ok('general link: 9 people refused when the limit is 5', r.length === 2);
  // 9. Hindi
  await p.goto(`${BASE}invite.html?i=${info.slug}&g=${info.g2}&lang=hi`); await p.waitForSelector('#openBtn, #sec-rsvp');
  if (await p.locator('#openBtn').count()) await p.click('#openBtn'); await p.waitForSelector('#opener', { state: 'detached' }).catch(() => {});
  await p.locator('#sec-rsvp').scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
  await p.locator('#rsvpBox').screenshot({ path: OUT + '/5-hindi.png' });
  await p.click('.ix-yes'); await p.waitForSelector('#thanks');
  r = await rsvps(); ok('Hindi personal link: one tap saves', r.length === 3 && r.some((x) => x.name === 'Anjali Mehta' && x.n === 2), JSON.stringify(r));
  ok('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close();
  const failed = res.filter((x) => !x).length; console.log(`\n${res.length - failed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('CRASH ' + e.stack); process.exit(1); });
