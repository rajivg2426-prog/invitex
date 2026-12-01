/* Check-in QR scanner regression (camera, photo upload, decoders, Undo message).
 * Serve the repo (python3 -m http.server 8765) and run:  node tests/qr-checkin-e2e.js [outDir]
 *
 * Uses real InviteX passes: a guest RSVPs "yes" on invite.html and the QR on their confirmation
 * screen is screenshotted. Those screenshots are then
 *   1. distorted like a phone camera sees another phone (blur, tilt, glare, small, JPEG, inverted)
 *      and decoded by each engine (ZXing WebAssembly, jsQR) – a robustness table is written;
 *   2. turned into a fake camera video (Chromium's --use-file-for-fake-video-capture) and scanned
 *      through the real "Start scanning" button – continuous scanning, duplicate warning,
 *      auto-refresh not killing the camera, camera stopping on tab change;
 *   3. uploaded through "Scan from photo" – right pass, invitation-link QR, another event's pass;
 * plus the Undo message fix, manual reference check-in and invalid references.
 * BROWSER=webkit (Safari's engine) runs everything except the live-camera part, which needs Chromium's fake camera.
 * Forces Demo/Local mode (js/config.js stubbed): no database is touched. Needs python3 + Pillow and ffmpeg. */
const pw = require('playwright'); const { devices } = pw;
const BROWSER = process.env.BROWSER || 'chromium', engine = pw[BROWSER], CAM = BROWSER === 'chromium' && !process.env.NO_CAMERA; // fake camera video is Chromium-only
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const BASE = process.env.BASE || 'http://localhost:8765/';
const OUT = path.resolve(process.argv[2] || __dirname + '/e2e-output/qr-checkin'); fs.mkdirSync(OUT, { recursive: true });
const res = []; const ok = (t, c, n = '') => { res.push([t, !!c, n]); console.log((c ? 'PASS ' : 'FAIL ') + t + (n ? ' — ' + n : '')); };
const STUB = "window.INVITEX_CONFIG={ENV:'staging',SUPABASE_URL:'',SUPABASE_ANON_KEY:'',DEFAULT_TIMEZONE:'Asia/Kolkata'};";
const PHONE = devices[BROWSER === 'webkit' ? 'iPhone 13' : 'Pixel 7'];
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ivx-qr-'));
const errs = [];

async function launch(args = []) {
  const ctx = await engine.launchPersistentContext(profile, { ...PHONE, ...(CAM ? { args, permissions: ['camera'] } : {}), ignoreHTTPSErrors: true });
  await ctx.route(/js\/config\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
  await ctx.route(/wa\.me|calendar\.google|google\.com\/maps/, (r) => r.fulfill({ status: 200, body: 'stub' }));
  ctx.on('page', (p) => p.on('pageerror', (e) => errs.push(e.message)));
  return ctx;
}
const py = (code, ...a) => execFileSync('python3', ['-c', code, ...a], { stdio: ['ignore', 'pipe', 'inherit'] }).toString();

(async () => {
  /* ---------- phase 1: two events, guests reply yes, screenshot their real passes ---------- */
  let ctx = await launch();
  let host = ctx.pages()[0] || await ctx.newPage();
  await host.goto(BASE + 'index.html'); await host.waitForFunction(() => window.H && H.store);
  const info = await host.evaluate(async () => {
    const mk = async (slug, title) => {
      const inv = IX.model.newInvitation('wedding', 'palace-gold');
      inv.text.en.title = title; inv.slug = slug;
      Object.assign(inv.events[0], { date: '2027-02-14', start: '18:00', venue: 'Rambagh Palace', city: 'Jaipur' });
      await H.store.saveInvitation(inv); await H.store.publish(inv);
      return inv;
    };
    const a = await mk('qr-checkin-test', 'Aarav & Diya'), b = await mk('other-event-test', 'Other Event');
    for (const [n, p, k] of [['Meera Iyer', '98100 11111', 3], ['Rohit Bansal', '98100 22222', 2], ['Sana Khan', '98100 33333', 4]]) await H.store.saveGuest({ invitationId: a.id, name: n, phone: p, allowed: k });
    await H.store.saveGuest({ invitationId: b.id, name: 'Outsider', phone: '98100 44444', allowed: 1 });
    const ga = await H.store.listGuests(a.id), gb = await H.store.listGuests(b.id);
    return { id: a.id, slug: a.slug, other: b.id, otherSlug: b.slug, guests: ga.map((g) => ({ name: g.name, token: g.token })), outsider: gb[0].token };
  });
  const pass = async (slug, token, file) => {
    const p = await ctx.newPage();
    await p.goto(`${BASE}invite.html?i=${slug}&g=${token}`); await p.waitForSelector('#openBtn, #sec-rsvp');
    if (await p.locator('#openBtn').count()) { await p.click('#openBtn'); const sk = p.locator('.ix-op-skip'); if (await sk.count()) await sk.click().catch(() => {}); }
    await p.locator('.ix-yes').first().click(); await p.waitForSelector('#thanks .ix-qr svg');
    const ref = (await p.locator('[data-ref]').innerText()).trim();
    const qr = p.locator('#thanks .ix-qr');
    await qr.scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
    await qr.screenshot({ path: path.join(OUT, file + '-qr.png') });            // the QR exactly as rendered
    await p.screenshot({ path: path.join(OUT, file + '-screen.png') });          // the guest's whole phone screen
    const payload = await p.evaluate(() => document.querySelector('#thanks .ix-qr svg').outerHTML.length);
    await p.close();
    return { ref, payload };
  };
  const P = [];
  for (let i = 0; i < 3; i++) P.push(await pass(info.slug, info.guests[i].token, 'pass' + i));
  const POut = await pass(info.otherSlug, info.outsider, 'outsider');
  ok('guests got InviteX passes with references', P.every((x) => /^IVX-[A-Z0-9]{6}$/.test(x.ref)), P.map((x) => x.ref).join(' '));
  // the invitation-link QR from the Share tab (what guests scan to open the invite – not a pass)
  await host.goto(BASE + 'index.html#/dash/' + info.id + '/share'); await host.waitForSelector('#qr svg');
  await host.locator('#qr').screenshot({ path: path.join(OUT, 'invite-link-qr.png') });
  await ctx.close();

  /* ---------- build camera-like pictures and a fake camera video ---------- */
  const IMGS = path.join(OUT, 'distorted'); fs.mkdirSync(IMGS, { recursive: true });
  // a phone screen held in front of a camera: the screenshot placed on a background, tilted, blurred, with glare and noise
  py(String.raw`
import sys, os, random
from PIL import Image, ImageFilter, ImageEnhance, ImageOps, ImageDraw
random.seed(7)
out, qr, screen = sys.argv[1], sys.argv[2], sys.argv[3]
q = Image.open(qr).convert('RGB'); s = Image.open(screen).convert('RGB')
def save(im, name, **kw): im.save(os.path.join(out, name), **kw)
def scene(src, w=1280, h=720, frac=0.55, angle=8, blur=1.2, glare=True, bg=(92,80,70), noise=10):
    im = Image.new('RGB', (w, h), bg)
    k = frac*h/src.height; t = src.resize((max(1,int(src.width*k)), max(1,int(src.height*k))), Image.LANCZOS)
    t = t.rotate(angle, expand=True, resample=Image.BICUBIC, fillcolor=bg)
    im.paste(t, ((w-t.width)//2, (h-t.height)//2))
    # mild keystone, like a phone held at an angle
    im = im.transform((w, h), Image.PERSPECTIVE, (1.0, 0.04, -20, 0.01, 1.0, -10, 0.00002, 0.00005), Image.BICUBIC, fillcolor=bg)
    if glare:
        g = Image.new('L', (w, h), 0); d = ImageDraw.Draw(g)
        d.ellipse((w*0.45, h*0.05, w*0.85, h*0.55), fill=70); g = g.filter(ImageFilter.GaussianBlur(60))
        im = Image.composite(Image.new('RGB', (w, h), (255,255,255)), im, g)
    im = im.filter(ImageFilter.GaussianBlur(blur))
    if noise:
        px = im.load()
        for _ in range(w*h//6):
            x, y = random.randrange(w), random.randrange(h); r,g2,b = px[x,y]; n = random.randint(-noise, noise)
            px[x,y] = (max(0,min(255,r+n)), max(0,min(255,g2+n)), max(0,min(255,b+n)))
    return ImageEnhance.Contrast(im).enhance(0.8)
save(q, 'clean.png')
save(q.resize((q.width//3, q.height//3), Image.BILINEAR), 'small-2px-modules.png')
save(q.filter(ImageFilter.GaussianBlur(2.2)), 'blurred.png')
save(q.rotate(33, expand=True, fillcolor=(255,255,255)), 'rotated-33.png')
save(ImageEnhance.Contrast(q).enhance(0.35), 'low-contrast.png')
save(ImageOps.invert(q), 'inverted-dark-mode.png')
save(q, 'jpeg-q25.jpg', quality=25)
save(scene(s, frac=0.95, angle=6), 'phone-screen-photo.jpg', quality=70)
save(scene(q, frac=0.42, angle=-12, blur=1.6), 'qr-far-tilted-glare.jpg', quality=70)
save(scene(q, frac=0.30, angle=4, blur=1.0), 'qr-far-away.jpg', quality=75)
`, IMGS, path.join(OUT, 'pass0-qr.png'), path.join(OUT, 'pass0-screen.png'));
  // fake camera: guest 1's pass, then guest 2's, held up to the host's camera (the video loops)
  const VID = path.join(OUT, 'fake-camera.y4m');
  py(String.raw`
import sys
from PIL import Image, ImageFilter, ImageDraw
out, a, b = sys.argv[1], sys.argv[2], sys.argv[3]
def frame(src):
    w, h = 1280, 720
    im = Image.new('RGB', (w, h), (70, 64, 58))
    k = 0.5*h/src.height; t = src.resize((int(src.width*k), int(src.height*k)), Image.LANCZOS).rotate(7, expand=True, resample=Image.BICUBIC, fillcolor=(70,64,58))
    im.paste(t, ((w-t.width)//2, (h-t.height)//2))
    return im.filter(ImageFilter.GaussianBlur(1.1))
blank = Image.new('RGB', (1280, 720), (70, 64, 58))
blank.save(out + '/f0.png'); frame(Image.open(a).convert('RGB')).save(out + '/f1.png'); frame(Image.open(b).convert('RGB')).save(out + '/f2.png')
`, OUT, path.join(OUT, 'pass1-qr.png'), path.join(OUT, 'pass2-qr.png'));
  // 1.5 s empty, 8 s guest 1 (long enough for the 4 s "same code again" window), 4 s guest 2
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error',
    '-loop', '1', '-t', '1.5', '-i', path.join(OUT, 'f0.png'), '-loop', '1', '-t', '8', '-i', path.join(OUT, 'f1.png'), '-loop', '1', '-t', '4', '-i', path.join(OUT, 'f2.png'),
    '-filter_complex', '[0][1][2]concat=n=3:v=1:a=0,fps=15,format=yuv420p', '-f', 'yuv4mpegpipe', VID]);

  /* ---------- phase 2: decoders, camera, upload, Undo ---------- */
  ctx = await launch(['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + VID]);
  host = ctx.pages()[0] || await ctx.newPage();
  await host.goto(BASE + 'index.html'); await host.waitForFunction(() => window.H && H.store && IX.qrScan);

  // 1. robustness table: every distorted picture through each engine on its own
  const files = fs.readdirSync(IMGS).sort();
  const table = [];
  const engines = await host.evaluate(async () => { await IX.qrScan.ensureEngines(); IX.qrScan._E.jsqr = IX.qrScan._E.jsqr || await (async () => { await new Promise((r, j) => { const s = document.createElement('script'); s.src = 'js/vendor/jsQR.js'; s.onload = r; s.onerror = j; document.head.appendChild(s); }); return (img) => { const x = jsQR(img.data, img.width, img.height, { inversionAttempts: 'attemptBoth' }); return x && x.data; }; })(); return IX.qrScan.engineNames(); });
  ok('ZXing (WebAssembly) engine loads from this site', engines.includes('ZXing'), engines.join(', '));
  for (const f of files) {
    const b64 = fs.readFileSync(path.join(IMGS, f)).toString('base64');
    const r = await host.evaluate(async ([b64, mime]) => {
      const im = await IX.loadImage(`data:${mime};base64,${b64}`);
      const E = IX.qrScan._E, keep = { z: E.zxing, n: E.native, j: E.jsqr }, out = {};
      for (const [name, set] of [['ZXing', { zxing: keep.z }], ['jsQR', { jsqr: keep.j }]]) {
        E.zxing = set.zxing || null; E.native = null; E.jsqr = set.jsqr || null;
        const t0 = performance.now();
        const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0);
        const t = await IX.qrScan.decodeSource(c, c.width, c.height).catch(() => null);
        out[name] = { text: t, ms: Math.round(performance.now() - t0) };
      }
      Object.assign(E, { zxing: keep.z, native: keep.n, jsqr: keep.j });
      return out;
    }, [b64, f.endsWith('.png') ? 'image/png' : 'image/jpeg']);
    const want = 'IVX:' + info.slug + ':' + P[0].ref;
    table.push({ picture: f, zxing: r.ZXing.text === want, zxingMs: r.ZXing.ms, jsqr: r.jsQR.text === want, jsqrMs: r.jsQR.ms });
  }
  console.table(table);
  fs.writeFileSync(path.join(OUT, 'decoder-table.json'), JSON.stringify(table, null, 1));
  ok('ZXing reads every camera-like picture of a real pass', table.every((x) => x.zxing), table.filter((x) => !x.zxing).map((x) => x.picture).join(', ') || 'all ' + table.length);
  ok('every picture is read by the scanner (ZXing, with jsQR fallback)', table.every((x) => x.zxing || x.jsqr));

  if (CAM) {
    // 2. camera: continuous scanning through the real button
    const vids = [];
    await host.goto(BASE + 'index.html#/dash/' + info.id + '/checkin'); await host.waitForSelector('#scan');
    await host.click('#scan');
    await host.waitForSelector('#scanBox:not([hidden])');
    await host.waitForFunction(() => /Point the camera|Scanning|found|Done|Welcome/.test(document.querySelector('#scanStatus').textContent), null, { timeout: 15000 });
    await host.locator('#ciCard').screenshot({ path: path.join(OUT, '1-scanning.png') });
    await host.waitForFunction((n) => /Welcome/.test(document.querySelector('#cres').textContent) && document.querySelector('#cres').textContent.includes(n), info.guests[1].name, { timeout: 20000 });
    ok('camera: guest 1 checked in from the live camera', true, await host.locator('#cres').innerText());
    await host.locator('#ciCard').screenshot({ path: path.join(OUT, '2-camera-welcome.png') });
    const meta = await host.evaluate(() => ({ eng: document.querySelector('#scanBox').dataset.engines, live: !!document.querySelector('#scanV').srcObject }));
    ok('camera keeps running after a check-in (continuous scanning)', meta.live, 'engines: ' + meta.eng);
    // auto refresh / window focus (fires after the camera prompt on phones) must not kill the camera
    await host.evaluate(() => window.dispatchEvent(new Event('focus'))); await host.waitForTimeout(800);
    ok('window-focus refresh keeps the camera running', await host.evaluate(() => { const v = document.querySelector('#scanV'); return !!(v && v.srcObject && v.srcObject.active && !document.querySelector('#scanBox').hidden); }));
    // guest 2 comes up next in the video
    await host.waitForFunction((n) => document.querySelector('#cres').textContent.includes(n) && /Welcome/.test(document.querySelector('#cres').textContent), info.guests[2].name, { timeout: 25000 });
    ok('next guest scanned without restarting the camera', true, await host.locator('#cres').innerText());
    // the video loops, so guest 1 shows their pass again: "Already checked in", not counted twice
    await host.waitForFunction(() => /already checked in/i.test(document.querySelector('#cres').textContent), null, { timeout: 25000 });
    ok('a pass scanned a second time shows "Already checked in"', true, await host.locator('#cres').innerText());
    let st = await host.evaluate(async (id) => (await H.store.listRsvps(id)).filter((r) => r.checkedInAt).map((r) => r.name).sort(), info.id);
    ok('exactly the two scanned guests are checked in', st.length === 2 && st.includes(info.guests[1].name) && st.includes(info.guests[2].name), st.join(', '));
    await host.click('[data-tab=overview]'); await host.waitForTimeout(300);
    ok('leaving the Check-in tab turns the camera off', await host.evaluate(() => !document.querySelector('#scanV')));
    await host.click('[data-tab=checkin]'); await host.waitForSelector('#scan');
  } else {
    await host.goto(BASE + 'index.html#/dash/' + info.id + '/checkin'); await host.waitForSelector('#scan');
    // without a camera, check guests 1 and 2 in by typing, so the later steps see the same state
    // wait for THIS guest's result: guest 1's card is still on screen while guest 2's request is on its way
    for (const i of [1, 2]) { await host.fill('#cref', P[i].ref); await host.click('#cf button[type=submit]'); await host.waitForFunction((ref) => { const t = document.querySelector('#cres').textContent; return /Welcome/.test(t) && t.includes(ref); }, P[i].ref); }
  }

  // 3. upload a photo
  const upload = async (file) => { await host.evaluate(() => { document.querySelector('#cres').innerHTML = ''; }); await host.setInputFiles('#scanFile', file); await host.waitForFunction(() => document.querySelector('#cres').textContent || /No QR|Could not/.test(document.querySelector('#scanStatus').textContent), null, { timeout: 15000 }); return (await host.locator('#cres').innerText()) + ' | ' + (await host.locator('#scanStatus').innerText()); };
  let t = await upload(path.join(IMGS, 'phone-screen-photo.jpg'));
  ok('photo upload: photo of the guest phone checks guest 0 in', /Welcome/.test(t) && t.includes(info.guests[0].name), t);
  await host.screenshot({ path: path.join(OUT, '3-photo-upload.png') });
  t = await upload(path.join(OUT, 'invite-link-qr.png'));
  ok('photo upload: invitation-link QR is explained, nobody checked in', /invitation link QR/.test(t), t);
  t = await upload(path.join(OUT, 'outsider-qr.png'));
  ok('photo upload: another event\'s pass is rejected', /belongs to another event/.test(t), t);
  t = await upload(path.join(OUT, 'f0.png'));
  ok('photo upload: picture with no QR says so', /No QR code found/.test(t), t);

  // 4. Undo shows an undo message, never the old "Welcome"
  await host.locator(`[data-undo="${P[0].ref}"]`).click();
  await host.waitForSelector('#cres [data-result=undone]');
  t = await host.locator('#cres').innerText();
  ok('Undo shows "Check-in undone", not "Welcome"', /undone/.test(t) && !/Welcome/.test(t) && t.includes(info.guests[0].name), t);
  await host.screenshot({ path: path.join(OUT, '4-undo.png') });
  await host.locator(`[data-ci="${P[0].ref}"]`).click();
  await host.waitForFunction(() => /Welcome/.test(document.querySelector('#cres').textContent));
  ok('re-check-in after Undo works', true, await host.locator('#cres').innerText());
  // a slow earlier request can't overwrite a newer result
  await host.evaluate(() => { const real = H.store.checkIn.bind(H.store); let n = 0; H.store.checkIn = (...a) => (n++ === 0 ? new Promise((r) => setTimeout(() => r(real(...a)), 1200)) : real(...a)); window.__restore = () => { H.store.checkIn = real; }; });
  await host.fill('#cref', P[1].ref); await host.click('#cf button[type=submit]');   // slow: already checked in
  await host.locator(`[data-undo="${P[2].ref}"]`).click();                          // fast: undo guest 2
  await host.waitForTimeout(1700);
  t = await host.locator('#cres').innerText();
  ok('a slow earlier result never replaces the newest message', /undone/.test(t) && t.includes(info.guests[2].name), t);
  await host.evaluate(() => window.__restore());

  // 5. manual paths still work
  await host.fill('#cref', P[2].ref.toLowerCase()); await host.click('#cf button[type=submit]'); await host.waitForFunction(() => /Welcome/.test(document.querySelector('#cres').textContent));
  ok('manual reference (lower case) checks in', true);
  await host.fill('#cref', P[2].ref); await host.click('#cf button[type=submit]'); await host.waitForFunction(() => /already checked in/i.test(document.querySelector('#cres').textContent));
  ok('manual duplicate is refused with "Already checked in"', true);
  await host.fill('#cref', 'IVX-ZZZZZZ'); await host.click('#cf button[type=submit]'); await host.waitForFunction(() => /No confirmed guest with this reference/.test(document.querySelector('#cres').textContent));
  ok('invalid reference is rejected', true);
  await host.fill('#cref', 'IVX:' + info.slug + ':' + P[1].ref); await host.click('#cf button[type=submit]'); await host.waitForFunction(() => /already checked in|Welcome/i.test(document.querySelector('#cres').textContent));
  ok('full IVX:slug:REF text still accepted', true);
  st = await host.evaluate(async (id) => (await H.store.listRsvps(id)).map((r) => r.name + ':' + (r.checkedInAt ? 'in' : 'out')).sort(), info.id);
  ok('final state: all three guests checked in once, RSVPs intact', st.length === 3 && st.every((x) => x.endsWith(':in')), st.join(', '));
  const kpi = await host.locator('#ciKpis .kpi.hl .v').innerText();
  ok('check-in counter updates', /^9 \/ 9$/.test(kpi.trim()), kpi);

  // 6. camera blocked: clear message, other ways still offered
  await host.evaluate(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(Object.assign(new Error('denied'), { name: 'NotAllowedError' })); });
  await host.click('#scan'); await host.waitForFunction(() => /permission was blocked/.test(document.querySelector('#scanStatus').textContent));
  ok('blocked camera explains how to fix it and offers photo/reference', /upload a photo or type the reference/.test(await host.locator('#scanStatus').innerText()));
  await host.screenshot({ path: path.join(OUT, '5-camera-blocked.png') });

  ok('no page errors', errs.length === 0, errs.join(' | '));
  await ctx.close();
  try { fs.unlinkSync(VID); } catch (e) { /* large; not worth keeping */ }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ results: res, decoders: table }, null, 1));
  const failed = res.filter((r) => !r[1]).length;
  console.log(`\n${res.length - failed}/${res.length} checks passed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('CRASH', e); process.exit(1); });
