/* Editor: a first-time host can see which line comes first on the Invitation card.
 * "1. Opening line" and "2. Main message" sit together, in guest order, with a small live preview.
 * Serve the repo (python3 -m http.server 8765) and run: node tests/invite-order-e2e.js */
const pw = require('playwright'); const { devices } = pw; const chromium = pw[process.env.BROWSER || 'chromium'];
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8765/', OUT = process.argv[2] || __dirname + '/e2e-output/invite-order'; fs.mkdirSync(OUT, { recursive: true });
const res = []; const ok = (t, c, n = '') => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + t + (n ? ' — ' + n : '')); };
const STUB = "window.INVITEX_CONFIG={SUPABASE_URL:'',SUPABASE_ANON_KEY:'',DEFAULT_TIMEZONE:'Asia/Kolkata'};";
(async () => {
  const b = await chromium.launch();
  for (const [name, opts] of [['desktop', { viewport: { width: 1366, height: 900 } }], ['phone', { ...devices['Pixel 7'] }]]) {
    const ctx = await b.newContext(opts);
    await ctx.addInitScript(() => { try { localStorage.setItem('ivx-alldetails', '1'); } catch (e) {} });
    await ctx.route(/js\/config\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
    await ctx.route(/fonts\.(googleapis|gstatic)/, (r) => r.fulfill({ status: 200, body: '' }));
    const errs = []; const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(BASE + 'index.html');
    await p.click('text=Create new invitation');
    await p.waitForSelector('[data-cat=wedding]');
    await p.click('#nextBtn'); await p.waitForSelector('#ioBox');

    const labels = await p.locator('#ioBox .io-n').allTextContents();
    const order = await p.evaluate(() => {
      const box = document.querySelector('#ioBox'), host = document.querySelector('#tf-hostName');
      return { hostBefore: !!(host && (host.compareDocumentPosition(box) & 4)), text: box.innerText };
    });
    ok(`${name}: "1 Opening line" then "2 Main message", in one Invitation card box`, labels.join('') === '12' && /Opening line[\s\S]*Main message/.test(order.text), labels.join(','));
    ok(`${name}: the box comes after the host names, where guests see it`, order.hostBefore);

    await p.fill('#tf-welcome', 'A warm welcome to every friend and relative.');
    await p.waitForTimeout(150);
    const pv = await p.locator('#ioPv').innerText();
    ok(`${name}: preview updates as you type, opening line first`, /A warm welcome to every friend/.test(pv) && pv.indexOf('A warm welcome') < pv.lastIndexOf('2'), pv.slice(0, 120));
    ok(`${name}: preview also shows the main message second`, (await p.locator('#ioPv .io-pv-2').count()) === 1);
    await p.locator('#ioBox').scrollIntoViewIfNeeded();
    await p.locator('#ioBox').screenshot({ path: `${OUT}/${name}-1-order-box.png` });

    await p.click('#ioEditMsg'); await p.waitForSelector('#rte', { state: 'visible' });
    ok(`${name}: "Write or change the main message" opens the message editor`, await p.locator('#fpMessage[open]').count() === 1);
    await p.locator('#rte').click();
    await p.keyboard.press('Control+A'); await p.keyboard.type('We humbly invite you and your family.');
    await p.waitForTimeout(200);
    const pv4 = await p.locator('#ioPv4').innerText(), pv1 = await p.locator('#ioPv').innerText();
    ok(`${name}: message editor shows the same preview, both previews follow the new message`, /We humbly invite you and your family/.test(pv4) && /We humbly invite you and your family/.test(pv1) && pv4.indexOf('A warm welcome') < pv4.indexOf('We humbly'));
    ok(`${name}: message editor says it is part 2, after the opening line`, /2\s*Main message/.test(await p.locator('#fpMessage h2').innerText()));
    await p.locator('#fpMessage .card').first().screenshot({ path: `${OUT}/${name}-2-message.png` });
    ok(`${name}: no page errors`, !errs.length, errs.slice(0, 2).join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(`\n${res.filter(Boolean).length} passed, ${res.filter((x) => !x).length} failed`);
  process.exit(res.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error('CRASH', e); process.exit(1); });
