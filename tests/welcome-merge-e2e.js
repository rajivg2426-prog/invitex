/* The guest page said the same thing twice: a "Welcome" section and then an "Invitation" section.
 * Now the welcome line opens the Invitation card. Checks every design, that the host's switches
 * are still respected, and that a welcome on its own (no invitation message) is still shown.
 * Serve the repo (python3 -m http.server 8765) and run: node tests/welcome-merge-e2e.js */
const pw = require('playwright'); const { devices } = pw; const chromium = pw[process.env.BROWSER || 'chromium'];
const PHONE = process.env.BROWSER === 'webkit' ? 'iPhone 13' : 'Pixel 7';
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8765/', OUT = process.argv[2] || __dirname + '/e2e-output/welcome-merge'; fs.mkdirSync(OUT, { recursive: true });
const res = []; const ok = (t, c, n = '') => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + t + (n ? ' — ' + n : '')); };
const STUB = "window.INVITEX_CONFIG={SUPABASE_URL:'',SUPABASE_ANON_KEY:'',DEFAULT_TIMEZONE:'Asia/Kolkata'};";
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices[PHONE] });
  await ctx.route(/js\/config\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
  const errs = []; ctx.on('page', (p) => p.on('pageerror', (e) => errs.push(e.message)));
  const host = await ctx.newPage();
  await host.goto(BASE + 'index.html'); await host.waitForFunction(() => window.H && H.store);
  await host.evaluate(() => IXSamples.create(H.store));
  const WEL = 'A warm welcome to every friend and relative joining the celebrations.';
  const setup = (opts) => host.evaluate(async ({ WEL, opts }) => {
    const inv = (await H.store.listInvitations()).find((i) => i.category === 'wedding');
    if (opts.theme) inv.theme = opts.theme;
    inv.text.en.welcome = WEL;
    inv.text.en.message = opts.noMessage ? '' : '<p>We humbly invite you and your family to be with us.</p>';
    inv.design.sections.welcome = !opts.welcomeOff;
    inv.design.sections.message = true;
    if (!inv.design.sectionOrder.includes('welcome')) inv.design.sectionOrder.splice(1, 0, 'welcome');
    await H.store.publish(inv);
    return inv.slug;
  }, { WEL, opts });
  const open = async (slug) => {
    const p = await ctx.newPage(); await p.goto(`${BASE}invite.html?i=${slug}`); await p.waitForSelector('#openBtn, #sec-rsvp, #sec-message');
    const ob = p.locator('#openBtn'); if (await ob.count()) { await ob.click(); await p.waitForTimeout(800); } return p;
  };
  const themes = await host.evaluate(() => Object.keys(IXT.THEMES));
  const bad = [];
  for (const theme of themes) {
    const p = await open(await setup({ theme }));
    const r = await p.evaluate((WEL) => {
      const count = (document.body.innerText.match(/A warm welcome to every friend/g) || []).length;
      const msg = document.querySelector('#sec-message');
      const lead = msg && msg.querySelector('.ix-welcome-line'), rich = msg && msg.querySelector('.ix-rich');
      const scroll = document.querySelector('.ix-scroll');
      return { welcomeSec: !!document.querySelector('#sec-welcome'), inCard: !!(lead && lead.textContent.includes(WEL.slice(0, 30))), count,
        target: !scroll || !!document.querySelector(scroll.getAttribute('href')),
        leadFirst: !!(lead && rich && (lead.compareDocumentPosition(rich) & 4)) };
    }, WEL);
    if (r.welcomeSec || !r.inCard || r.count !== 1 || !r.target || !r.leadFirst) bad.push(theme + ' ' + JSON.stringify(r));
    await p.close();
  }
  ok(`one Invitation card, welcome line first, no separate Welcome, scroll arrow lands, on all ${themes.length} designs`, !bad.length, bad.slice(0, 3).join(' | '));

  let p = await open(await setup({ noMessage: true }));
  ok('welcome alone (no invitation message) is still shown as Welcome', await p.locator('#sec-welcome').count() === 1 && await p.locator('#sec-message').count() === 0);
  await p.close();
  p = await open(await setup({ welcomeOff: true }));
  ok('welcome switched off by the host stays hidden', await p.locator('#sec-welcome').count() === 0 && !(await p.locator('#sec-message').innerText()).includes('A warm welcome'));
  await p.close();
  for (const theme of ['palace-gold', 'cc-varmala', 'ivory-heirloom']) {
    if (!themes.includes(theme)) continue;
    p = await open(await setup({ theme }));
    await p.locator('#sec-message').scrollIntoViewIfNeeded(); await p.waitForTimeout(900);
    await p.locator('#sec-message').screenshot({ path: `${OUT}/${theme}-invitation.png` });
    await p.close();
  }
  ok('no page errors', !errs.length, errs.slice(0, 2).join(' | '));
  await b.close();
  console.log(`\n${res.filter(Boolean).length} passed, ${res.filter((x) => !x).length} failed`);
  process.exit(res.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error('CRASH', e); process.exit(1); });
