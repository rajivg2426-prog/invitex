/* Guest check-in in ONLINE mode: real supabase-js, the real js/store.js SupabaseStore, and the real
 * database rules (supabase/*.sql with Row Level Security) in a throwaway local PostgreSQL, served by
 * tests/support/fake-supabase.js. No real Supabase project is used.
 *
 * Why: the first scanner fix (PR #59) was only tested in Demo/Local mode, where a check-in is
 * instant. On a phone against Supabase each request takes hundreds of milliseconds; the guest's pass
 * stayed in front of the camera, was read again after the 4-second repeat window, and the screen
 * changed from "Welcome" to "Already checked in". This suite runs the scanner with network delay.
 *
 *   PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres node tests/checkin-online-e2e.js [outDir]
 *   BROWSER=webkit …   (everything except the live camera, which needs Chromium's fake camera)
 * Needs: psql to a local PostgreSQL superuser, python3 + Pillow, ffmpeg (Chromium camera part),
 * and @supabase/supabase-js 2.45.4 (node_modules, or SUPABASE_JS=path/to/dist/umd/supabase.js).
 *
 * Covers: 1 real pass from a real RSVP · 2 live camera + automatic check-in · 3 photo · 4 manual ·
 * 5 adults/children/total · 6 invalid QR · 7 malformed reference · 8 other event's pass ·
 * 9 duplicate · 10 Undo · 11 re-check-in · 12 expired sign-in · 13 network failure + Retry ·
 * 14 another host · 15 rapid repeated callbacks · 16 staging/production (diagnostics, no secrets). */
const pw = require('playwright'); const { devices } = pw;
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const F = require('./support/fake-supabase');
const BROWSER = process.env.BROWSER || 'chromium', engine = pw[BROWSER], CAM = BROWSER === 'chromium';
const PHONE = devices[BROWSER === 'webkit' ? 'iPhone 13' : 'Pixel 7'];
const ROOT = path.join(__dirname, '..');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, 'e2e-output', 'checkin-online-' + BROWSER)); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.FAKE_PORT || 8767);
const res = []; const ok = (t, c, n = '') => { res.push([t, !!c, n]); console.log((c ? 'PASS ' : 'FAIL ') + t + (n ? ' — ' + String(n).replace(/\s+/g, ' ').slice(0, 220) : '')); };
const HOST1 = 'a1000000-0000-4000-8000-000000000001', HOST2 = 'b2000000-0000-4000-8000-000000000002';
let SBJS = process.env.SUPABASE_JS;
if (!SBJS) { try { SBJS = require.resolve('@supabase/supabase-js/dist/umd/supabase.js', { paths: [ROOT, process.cwd()] }); } catch (e) { SBJS = ''; } }
const errs = [];

(async () => {
  F.freshDb(ROOT);
  const fake = await F.start({ port: PORT, root: ROOT });
  await fake.sql(`insert into auth.users(id, email) values ('${HOST1}', 'host1@example.com'), ('${HOST2}', 'host2@example.com');`);
  const cfg = (env = 'staging') => `window.INVITEX_CONFIG={ENV:'${env}',SUPABASE_URL:'${fake.url}',SUPABASE_ANON_KEY:'${fake.anonKey}',MEDIA_BUCKET:'invite-media',PUBLIC_BASE_URL:'',DEFAULT_TIMEZONE:'Asia/Kolkata'};`;
  const browsers = [];
  const newCtx = async ({ camera = '', uid = '', env = 'staging' } = {}) => {
    const b = await engine.launch(camera ? { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + camera] } : {});
    browsers.push(b);
    const ctx = await b.newContext({ ...PHONE, ...(camera ? { permissions: ['camera'] } : {}) });
    await ctx.route(/js\/config\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: cfg(env) }));
    if (SBJS) await ctx.route(/supabase-js@2\.45\.4/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', path: SBJS }));
    await ctx.route(/wa\.me|calendar\.google|google\.com\/maps|fonts\.(googleapis|gstatic)/, (r) => r.fulfill({ status: 200, body: '' }));
    if (uid) await ctx.addInitScript(([k, v]) => { try { if (!localStorage.getItem(k)) localStorage.setItem(k, v); } catch (e) { /* about:blank */ } }, ['sb-localhost-auth-token', JSON.stringify(fake.sessionFor(uid))]);
    ctx.on('page', (p) => p.on('pageerror', (e) => errs.push(e.message)));
    return ctx;
  };
  const dbRow = async (ref) => (await fake.sql(`select '@@' || coalesce((select row_to_json(r)::text from public.rsvps r where ref = '${ref}'), 'null');`)).data;
  const patches = () => fake.log.filter((l) => l.startsWith('PATCH /rest/v1/rsvps')).length;

  /* ---------- seed: host 1 makes two events, guests reply "yes" on the real guest page ---------- */
  let ctx = await newCtx({ uid: HOST1 });
  let host = await ctx.newPage();
  await host.goto(fake.url + '/index.html');
  await host.waitForFunction(() => window.H && H.store && H.store.mode === 'supabase' && H.user, null, { timeout: 20000 });
  const info = await host.evaluate(async () => {
    const mk = async (slug, title) => {
      const inv = IX.model.newInvitation('wedding', 'palace-gold');
      inv.text.en.title = title; inv.slug = slug;
      Object.assign(inv.events[0], { name: 'Reception', date: '2027-02-14', start: '18:00', venue: 'Rambagh Palace', city: 'Jaipur' });
      const saved = await H.store.saveInvitation(inv); return H.store.publish(saved);
    };
    const a = await mk('online-a', 'Aarav & Diya'), b = await mk('online-b', 'Other Event');
    for (const [n, p, k] of [['Meera Iyer', '98100 11111', 4], ['Rohit Bansal', '98100 22222', 2], ['Sana Khan', '98100 33333', 3], ['Kabir Rao', '98100 55555', 1]]) await H.store.saveGuest({ invitationId: a.id, name: n, phone: p, allowed: k });
    await H.store.saveGuest({ invitationId: b.id, name: 'Outsider', phone: '98100 44444', allowed: 1 });
    const ga = await H.store.listGuests(a.id), gb = await H.store.listGuests(b.id);
    return { a: a.id, b: b.id, tok: Object.fromEntries(ga.map((g) => [g.name.split(' ')[0], g.token])), outsider: gb[0].token };
  });
  // the invitation-link QR (what the Share tab shows guests to open the invitation)
  fs.writeFileSync(path.join(OUT, 'invite-link-qr.png'), Buffer.from(await host.evaluate(async () => { const b = await IX.qrPNG(IX.inviteUrl('online-a'), 500); return btoa(String.fromCharCode(...new Uint8Array(await b.arrayBuffer()))); }), 'base64'));
  const gctx = await newCtx();
  const pass = async (slug, token, file, kids = 0) => {
    const p = await gctx.newPage();
    await p.goto(`${fake.url}/invite.html?i=${slug}&g=${token}`); await p.waitForSelector('#openBtn, #sec-rsvp', { timeout: 20000 });
    if (await p.locator('#openBtn').count()) { await p.click('#openBtn'); const sk = p.locator('.ix-op-skip'); if (await sk.count()) await sk.click().catch(() => {}); }
    if (kids) { await p.fill('input[name=adults]', '2').catch(() => {}); await p.fill('input[name=children]', String(kids)).catch(() => {}); }
    await p.locator('.ix-yes').first().click(); await p.waitForSelector('#thanks .ix-qr svg', { timeout: 20000 });
    const ref = (await p.locator('[data-ref]').innerText()).trim();
    const qr = p.locator('#thanks .ix-qr'); await qr.scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
    await qr.screenshot({ path: path.join(OUT, file + '.png') });
    await p.close();
    return ref;
  };
  const R = { meera: await pass('online-a', info.tok.Meera, 'pass-meera', 1), rohit: await pass('online-a', info.tok.Rohit, 'pass-rohit'), sana: await pass('online-a', info.tok.Sana, 'pass-sana'), kabir: await pass('online-a', info.tok.Kabir, 'pass-kabir'), other: await pass('online-b', info.outsider, 'pass-other') };
  // Meera's family: 2 adults + 1 child (set in the database if the form on this screen didn't show a children box)
  if (!(await dbRow(R.meera)).children) await fake.sql(`update public.rsvps set adults = 2, children = 1 where ref = '${R.meera}';`);
  const meeraRow = await dbRow(R.meera);
  ok('1. real passes from real RSVPs (guest page → submit_rsvp → database reference)', Object.values(R).every((x) => /^IVX-[A-Z0-9]{6}$/.test(x)) && meeraRow && meeraRow.status === 'yes', Object.values(R).join(' '));
  const decoded = await host.evaluate(async (b64) => { const im = await IX.loadImage('data:image/png;base64,' + b64); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); return IX.qrScan.decodeSource(c, c.width, c.height); }, fs.readFileSync(path.join(OUT, 'pass-meera.png')).toString('base64'));
  ok('1. the pass QR holds IVX:<link name>:<reference>', decoded === 'IVX:online-a:' + R.meera, decoded);
  // a QR that is not InviteX at all
  fs.writeFileSync(path.join(OUT, 'qr-not-invitex.png'), Buffer.from(await host.evaluate(async () => { const b = await IX.qrPNG('hello from another app', 500); return btoa(String.fromCharCode(...new Uint8Array(await b.arrayBuffer()))); }), 'base64'));
  fs.writeFileSync(path.join(OUT, 'qr-malformed.png'), Buffer.from(await host.evaluate(async () => { const b = await IX.qrPNG('IVX:online-a:IVX-!!', 500); return btoa(String.fromCharCode(...new Uint8Array(await b.arrayBuffer()))); }), 'base64'));
  // a photo of a phone showing Meera's pass (blurred, tilted, glare)
  execFileSync('python3', ['-c', String.raw`
import sys
from PIL import Image, ImageFilter, ImageEnhance, ImageDraw
q = Image.open(sys.argv[1]).convert('RGB'); w, h = 1600, 1200
im = Image.new('RGB', (w, h), (88, 76, 66)); k = 0.55*h/q.height
t = q.resize((int(q.width*k), int(q.height*k)), Image.LANCZOS).rotate(-9, expand=True, resample=Image.BICUBIC, fillcolor=(88,76,66))
im.paste(t, ((w-t.width)//2, (h-t.height)//2))
g = Image.new('L', (w, h), 0); ImageDraw.Draw(g).ellipse((w*0.5, h*0.05, w*0.9, h*0.5), fill=60); g = g.filter(ImageFilter.GaussianBlur(80))
im = Image.composite(Image.new('RGB', (w, h), (255,255,255)), im, g).filter(ImageFilter.GaussianBlur(1.4))
ImageEnhance.Contrast(im).enhance(0.85).save(sys.argv[2], quality=72)`, path.join(OUT, 'pass-meera.png'), path.join(OUT, 'photo-meera.jpg')]);
  await ctx.close();

  /* ---------- 2 + 15: live camera with a realistic network delay ---------- */
  const verdict = (p) => p.evaluate(() => { const e = document.querySelector('#cres [data-result]'); return e ? e.getAttribute('data-result') : null; }).catch(() => null);
  const openCheckin = async (p, id = info.a) => { await p.goto('about:blank'); await p.goto(fake.url + '/index.html#/dash/' + id + '/checkin'); try { await p.waitForSelector('#scan', { timeout: 20000 }); } catch (e) { await p.screenshot({ path: path.join(OUT, 'fail-open.png') }); console.log('URL', p.url(), (await p.locator('#view, main, body').first().innerText()).slice(0, 400)); throw e; } };
  if (CAM) {
    const VID = path.join(OUT, 'camera.y4m');
    execFileSync('python3', ['-c', String.raw`
import sys
from PIL import Image, ImageFilter
out = sys.argv[1]
def frame(src):
    w, h = 1280, 720; im = Image.new('RGB', (w, h), (70, 64, 58))
    k = 0.5*h/src.height; t = src.resize((int(src.width*k), int(src.height*k)), Image.LANCZOS).rotate(7, expand=True, resample=Image.BICUBIC, fillcolor=(70,64,58))
    im.paste(t, ((w-t.width)//2, (h-t.height)//2)); return im.filter(ImageFilter.GaussianBlur(1.1))
Image.new('RGB', (1280, 720), (70, 64, 58)).save(out + '/cam0.png')
frame(Image.open(sys.argv[2]).convert('RGB')).save(out + '/cam1.png'); frame(Image.open(sys.argv[3]).convert('RGB')).save(out + '/cam2.png')`, OUT, path.join(OUT, 'pass-rohit.png'), path.join(OUT, 'pass-sana.png')]);
    // 2 s nothing, 9 s Rohit's pass held up (well past the old 4 s repeat window), 2 s nothing, 6 s Sana's pass
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-t', '2', '-i', path.join(OUT, 'cam0.png'), '-loop', '1', '-t', '9', '-i', path.join(OUT, 'cam1.png'), '-loop', '1', '-t', '2', '-i', path.join(OUT, 'cam0.png'), '-loop', '1', '-t', '6', '-i', path.join(OUT, 'cam2.png'),
      '-filter_complex', '[0][1][2][3]concat=n=4:v=1:a=0,fps=15,format=yuv420p', '-f', 'yuv4mpegpipe', VID]);
    ctx = await newCtx({ uid: HOST1, camera: VID });
    host = await ctx.newPage();
    await host.goto(fake.url + '/index.html'); await host.waitForFunction(() => window.H && H.user, null, { timeout: 20000 });
    await openCheckin(host);
    fake.delay(700);                       // each request to the database takes 0.7 s, like a phone on 4G
    const p0 = patches();
    await host.click('#scan');
    const t0 = Date.now(); const timeline = [];
    let lastV = '';
    while (Date.now() - t0 < 19000) {
      // verdict and name read in one step: the app draws them together, and two separate reads could
      // straddle a redraw and report a name with no verdict
      const k = await host.evaluate(() => { const r = document.querySelector('#cres [data-result]'), e = document.querySelector('#cres [data-ci-name]') || document.querySelector('#cres b'); return (r ? r.getAttribute('data-result') : '') + ':' + (e ? e.textContent : ''); }).catch(() => ':'); if (k !== lastV) { timeline.push(((Date.now() - t0) / 1000).toFixed(1) + 's ' + k); lastV = k; }
      await host.waitForTimeout(150);
    }
    fake.delay(0);
    console.log('   camera timeline: ' + timeline.join(' → '));
    const rohitRows = timeline.filter((x) => x.includes('Rohit'));
    ok('2. live camera: Rohit checked in automatically from his real pass', rohitRows.some((x) => x.includes('checked_in:Rohit')), timeline.join(' → '));
    ok('2. root-cause regression: while the pass stays in view, "checked in" is never replaced by "already checked in"', rohitRows.length && rohitRows.every((x) => x.includes('checked_in:')), rohitRows.join(' → '));
    ok('2. next guest (Sana) checked in without restarting the camera', timeline.some((x) => x.includes('checked_in:Sana')));
    ok('15. a pass decoded ~10 times a second writes to the database once per guest', patches() - p0 === 2, `PATCH requests: ${patches() - p0}`);
    const rr = await dbRow(R.rohit), sr = await dbRow(R.sana);
    ok('2. database: both scanned guests have a check-in time', rr.checked_in_at && sr.checked_in_at);
    await host.locator('#ciCard').screenshot({ path: path.join(OUT, '1-camera-checked-in.png') });
    // diagnostics (staging)
    await host.click('#ciDiag summary');
    const dt = await host.locator('#ciDiagText').innerText();
    ok('16. staging diagnostics show browser, decoder, camera size, detection and server answer', /Decoder used\s+(ZXing|BarcodeDetector|jsQR)/.test(dt) && /Camera\s+\d+×\d+/.test(dt) && /QR detected\s+yes/.test(dt) && /Server answer\s+checked_in/.test(dt), dt.split('\n').slice(0, 14).join(' | '));
    await host.locator('#ciDiag').screenshot({ path: path.join(OUT, '6-diagnostics.png') });
    const s1 = await fake.sessionFor(HOST1).access_token;
    ok('16. the diagnostic report has no tokens or keys', !/eyJ|access_token|refresh|apikey|Bearer/i.test(dt) && !dt.includes(fake.anonKey.slice(0, 20)) && !dt.includes(s1.slice(0, 20)));
    ok('camera keeps running for the next guest (continuous scanning)', await host.evaluate(() => !!(document.querySelector('#scanV').srcObject && document.querySelector('#scanV').srcObject.active)));
    await host.click('#scanStop');
    await ctx.close();
  } else {
    // WebKit has no fake camera: check Rohit and Sana in from their passes as text, like a scan would
    ctx = await newCtx({ uid: HOST1 }); host = await ctx.newPage();
    await host.goto(fake.url + '/index.html'); await host.waitForFunction(() => window.H && H.user, null, { timeout: 20000 });
    await openCheckin(host);
    for (const r of [R.rohit, R.sana]) { await host.fill('#cref', 'IVX:online-a:' + r); await host.click('#cf button[type=submit]'); await host.waitForFunction((x) => document.querySelector('#cres code') && document.querySelector('#cres code').textContent === x, r); }
    await ctx.close();
  }

  /* ---------- photo, manual, wrong codes, Undo, failures ---------- */
  ctx = await newCtx({ uid: HOST1 }); host = await ctx.newPage();
  await host.goto(fake.url + '/index.html'); await host.waitForFunction(() => window.H && H.user, null, { timeout: 20000 });
  await openCheckin(host);
  const clear = () => host.evaluate(() => { document.querySelector('#cres').innerHTML = ''; });
  const waitVerdict = async () => { await host.waitForSelector('#cres [data-result]', { timeout: 20000 }); return verdict(host); };
  const upload = async (f) => { await clear(); await host.setInputFiles('#scanFile', f); return waitVerdict(); };
  const typed = async (t) => { await clear(); await host.fill('#cref', t); await host.click('#cf button[type=submit]'); return waitVerdict(); };
  const card = async () => host.locator('#cres').innerText();

  let v = await upload(path.join(OUT, 'photo-meera.jpg'));
  let c = await card();
  ok('3. photo of the guest\'s phone: decoded and checked in', v === 'checked_in' && c.includes('Meera Iyer'), c);
  const n = { a: await host.locator('#cres [data-ci-adults]').innerText(), k: await host.locator('#cres [data-ci-children]').innerText(), t: await host.locator('#cres [data-ci-total]').innerText() };
  const mrow = await dbRow(R.meera);
  ok('5. confirmation shows the database\'s adults, children and total', +n.a === mrow.adults && +n.k === mrow.children && +n.t === mrow.adults + mrow.children && mrow.children >= 1, JSON.stringify(n) + ' db ' + mrow.adults + '+' + mrow.children);
  ok('6. confirmation shows name, reference, event, status, time and an Undo button', /Aarav & Diya · Reception/.test(c) && c.includes(R.meera) && /Checked in/.test(c) && /Check-in time/.test(c) && await host.locator('#cres [data-res-undo]').count() === 1);
  await host.locator('#ciCard').screenshot({ path: path.join(OUT, '2-photo-confirmation.png') });
  const kpi = await host.locator('#ciKpis .kpi.hl .v').innerText();
  ok('dashboard counter updated without a page reload', new RegExp('^' + (2 + 3 + mrow.adults + mrow.children) + ' / ').test(kpi.trim()), kpi);

  v = await typed('  ' + R.kabir.toLowerCase() + ' ');
  ok('4. manual reference (lower case, spaces) uses the same engine and checks in', v === 'checked_in' && (await card()).includes('Kabir Rao'));
  v = await typed(R.kabir.replace('-', ''));
  ok('9. duplicate: the same guest again is "already checked in", nothing rewritten', v === 'already');

  v = await upload(path.join(OUT, 'qr-not-invitex.png'));
  ok('6. QR from another app: "Invalid QR code", no request sent', v === 'invalid' && /Invalid QR code/.test(await card()));
  v = await upload(path.join(OUT, 'invite-link-qr.png'));
  ok('6. invitation-link QR is explained', v === 'invite_link', await card());
  v = await upload(path.join(OUT, 'qr-malformed.png'));
  ok('7. pass with a broken reference: "Invalid confirmation reference"', v === 'malformed', await card());
  v = await typed('IVX-12');
  ok('7. typed malformed reference refused', v === 'malformed' || v === 'not_found', v);
  const before = patches();
  v = await upload(path.join(OUT, 'pass-other.png'));
  ok('8. pass for another event: "QR code belongs to another event", nothing written', v === 'other_event' && patches() === before && !(await dbRow(R.other)).checked_in_at, await card());
  v = await typed('IVX:online-a:IVX-ZZZZZZ');
  ok('unknown reference: "No confirmed guest with this reference", reference shown for manual use', v === 'not_found' && await host.locator('#cres [data-ci-ref]').count() === 1);

  // 10 + 11: Undo from the confirmation, then check in again
  await typed(R.meera);
  await clear(); await host.click(`[data-undo="${R.meera}"]`); v = await waitVerdict();
  c = await card();
  ok('10. Undo: "Check-in undone" with the guest\'s details, never a welcome', v === 'undone' && /Check-in undone/.test(c) && c.includes('Meera Iyer') && !/Welcome|checked in successfully/i.test(c) && !(await dbRow(R.meera)).checked_in_at, c);
  await host.locator('#ciCard').screenshot({ path: path.join(OUT, '3-undo.png') });
  v = await upload(path.join(OUT, 'photo-meera.jpg'));
  ok('11. re-check-in after Undo', v === 'checked_in' && !!(await dbRow(R.meera)).checked_in_at);
  await host.click('#cres [data-res-undo]'); await host.waitForSelector('#cres [data-result=undone]'); v = await verdict(host);
  ok('10. Undo from the confirmation card works too', v === 'undone');
  await typed(R.meera);

  // 15 (engine level, every browser): five callbacks for the same pass at once → one database write
  const p1 = patches();
  await host.click(`[data-undo="${R.kabir}"]`); await host.waitForFunction(() => document.querySelector('#cres [data-result=undone]'));
  const p2 = patches();
  const kinds = await host.evaluate(async (t) => (await Promise.all([1, 2, 3, 4, 5].map(() => IX.checkin.run({ store: H.store, inv: { id: location.hash.split('/')[2], slug: 'online-a' }, input: t, source: 'camera' })))).map((o) => o.kind), 'IVX:online-a:' + R.kabir);
  ok('15. five simultaneous callbacks for one pass: one write, all report checked in', patches() - p2 === 1 && kinds.every((k) => k === 'checked_in'), kinds.join(',') + ` writes=${patches() - p2} (undo ${p2 - p1})`);

  await typed(R.kabir); // the list shows the engine-level check-in
  // 13: connection lost → "Network error — please retry"; Retry works once back
  await ctx.setOffline(true);   // the phone loses its connection (browser-level, like airplane mode)
  await clear(); await host.click(`[data-undo="${R.kabir}"]`); v = await waitVerdict();
  c = await card();
  ok('13. connection lost: "Network error — please retry", reference kept, nothing changed', v === 'network' && /Network error/.test(c) && c.includes(R.kabir) && !!(await dbRow(R.kabir)).checked_in_at, c);
  await host.locator('#ciCard').screenshot({ path: path.join(OUT, '4-network-error.png') });
  await ctx.setOffline(false);
  await host.click('#cres [data-res-retry]'); await host.waitForFunction(() => document.querySelector('#cres [data-result=undone]'), null, { timeout: 30000 });
  ok('13. Retry after the connection is back completes the action', !(await dbRow(R.kabir)).checked_in_at);
  await typed(R.kabir);

  // 12: signed out / expired token → "sign-in has expired", nothing written
  const p3 = patches();
  await host.evaluate(async (s) => { try { await H.store.sb.auth.setSession({ access_token: s.access_token, refresh_token: s.refresh_token }); } catch (e) { /* refresh refused → signed out */ } }, fake.sessionFor(HOST1, { expired: true }));
  v = await typed(R.sana);
  c = await card();
  ok('12. expired sign-in: "Your sign-in has expired", Sign in + Retry offered, nothing written', v === 'auth' && /sign-in has expired/.test(c) && await host.locator('#cres a[href="#/login"]').count() === 1 && patches() === p3, c);
  await host.locator('#ciCard').screenshot({ path: path.join(OUT, '5-session-expired.png') });
  await ctx.close();

  // 14: another host can't check in host 1's guests (database rules), and can't open the dashboard
  ctx = await newCtx({ uid: HOST2 }); host = await ctx.newPage();
  await host.goto(fake.url + '/index.html'); await host.waitForFunction(() => window.H && H.user, null, { timeout: 20000 });
  await fake.sql(`update public.rsvps set checked_in_at = null where ref = '${R.sana}';`);
  const o14 = await host.evaluate(async ([id, t]) => IX.checkin.run({ store: H.store, inv: { id, slug: 'online-a' }, input: t }), [info.a, 'IVX:online-a:' + R.sana]);
  ok('14. another host: not found (Row Level Security), guest not checked in', o14.kind === 'not_found' && !(await dbRow(R.sana)).checked_in_at, o14.kind);
  await host.goto(fake.url + '/index.html#/dash/' + info.a + '/checkin'); await host.waitForSelector('text=Invitation not found', { timeout: 15000 });
  ok('14. another host cannot open the check-in page of the event', true);
  await ctx.close();

  // 16: production build has no diagnostics panel
  ctx = await newCtx({ uid: HOST1, env: 'production' }); host = await ctx.newPage();
  await host.goto(fake.url + '/index.html'); await host.waitForFunction(() => window.H && H.user, null, { timeout: 20000 });
  await openCheckin(host);
  ok('16. production: no diagnostics panel', (await host.locator('#ciDiag').count()) === 0);
  await ctx.close();

  ok('no page errors', errs.length === 0, errs.join(' | '));
  for (const b of browsers) await b.close().catch(() => {});
  await fake.stop();
  try { fs.unlinkSync(path.join(OUT, 'camera.y4m')); } catch (e) { /* */ }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1));
  const failed = res.filter((r) => !r[1]).length;
  console.log(`\n${res.length - failed}/${res.length} checks passed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('CRASH', e); console.log('page errors:', errs.join(' | ')); process.exit(1); });
