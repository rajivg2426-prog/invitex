/* Share tab: the card preview, "Download image" and "Send card on WhatsApp" must work when the
 * cover photo lives on another site (in Production it is a Supabase storage URL).
 * Before the fix the photo "tainted" the canvas, so the WhatsApp preview image stayed empty.
 * Serve the repo (python3 -m http.server 8765) and run: node tests/share-card-photo-e2e.js
 * The photo is served by a tiny second server on another origin (port 8766), with and without CORS
 * (Playwright's own request routing would add CORS by itself, so it can't show the problem). */
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8765/', OUT = process.argv[2] || __dirname + '/e2e-output/share-card-photo'; fs.mkdirSync(OUT, { recursive: true });
const http = require('http');
let jpg = null;
const photoServer = http.createServer((req, r) => { r.writeHead(200, Object.assign({ 'content-type': 'image/jpeg', 'cache-control': 'no-store' }, req.url.includes('cors=1') ? { 'access-control-allow-origin': '*' } : {})); r.end(jpg); }).listen(8766);
const photoUrl = (cors) => `http://127.0.0.1:8766/storage/v1/object/public/media/cover.jpg?cors=${cors ? 1 : 0}`;
const res = []; const ok = (t, c, n = '') => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + t + (n ? ' — ' + n : '')); };
const STUB = "window.INVITEX_CONFIG={SUPABASE_URL:'',SUPABASE_ANON_KEY:'',DEFAULT_TIMEZONE:'Asia/Kolkata'};";
(async () => {
  const b = await chromium.launch();
  for (const cors of [true, false]) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
    await ctx.route(/wa\.me/, (r) => r.fulfill({ status: 200, body: 'stub' }));
    await ctx.route(/js\/config\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
    const host = await ctx.newPage();
    const errs = []; host.on('pageerror', (e) => errs.push(e.message));
    await host.goto(BASE + 'index.html'); await host.waitForFunction(() => window.H && H.store);
    if (!jpg) jpg = Buffer.from(await host.evaluate(() => { const c = document.createElement('canvas'); c.width = 800; c.height = 1000; const x = c.getContext('2d'); x.fillStyle = '#2a6'; x.fillRect(0, 0, 800, 1000); x.fillStyle = '#fff'; x.font = '200px sans-serif'; x.fillText('PHOTO', 60, 560); return c.toDataURL('image/jpeg').split(',')[1]; }), 'base64');
    const id = await host.evaluate(async (url) => {
      await IXSamples.create(H.store);
      const inv = (await H.store.listInvitations()).find((i) => i.category === 'wedding');
      inv.media.cover = url; await H.store.saveInvitation(inv); return inv.id;
    }, photoUrl(cors));
    await host.goto(BASE + `index.html#/dash/${id}/share`); await host.waitForSelector('#waImg');
    const tag = cors ? 'photo site allows sharing (like Supabase)' : 'photo site refuses sharing';
    const filled = await host.waitForFunction(() => (() => { const i = document.getElementById('waImg'); return /^blob:/.test(i.src) && i.complete && i.naturalWidth === 1200; })(), null, { timeout: 15000 }).then(() => true, () => false);
    ok(`${tag}: WhatsApp preview shows the card image`, filled);
    const natural = filled ? await host.evaluate(() => { const i = document.getElementById('waImg'); return i.complete && i.naturalWidth; }) : 0;
    ok(`${tag}: preview image is the 1200-wide link picture`, natural === 1200, String(natural));
    // Is the photo itself on the card? Sample the middle of the arch, where the photo is drawn.
    const px = await host.evaluate(() => Array.from(document.getElementById('cardCanvas').getContext('2d').getImageData(540, 400, 1, 1).data).slice(0, 3)).catch(() => null);
    const green = px && px[1] > 140 && px[0] < 100;
    if (cors) ok(`${tag}: the photo is on the card`, green, JSON.stringify(px));
    else ok(`${tag}: card is drawn without the photo instead of failing`, filled && px && !green, JSON.stringify(px));
    const [dl] = await Promise.all([host.waitForEvent('download', { timeout: 10000 }).catch(() => null), host.click('#dlImg')]);
    ok(`${tag}: Download image works`, !!dl && /\.png$/.test(dl.suggestedFilename()));
    await host.locator('.share-grid').screenshot({ path: OUT + `/${cors ? '1-cors' : '2-no-cors'}.png` });
    ok(`${tag}: no page errors`, !errs.length, errs.join(' | '));
    await ctx.close();
  }
  await b.close(); photoServer.close();
  console.log(res.every(Boolean) ? 'ALL PASS' : 'SOME FAILED'); process.exit(res.every(Boolean) ? 0 : 1);
})();
