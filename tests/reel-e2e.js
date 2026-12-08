// Reel video (js/reel.js): the Share page makes a real 9:16 MP4 with sound, in the browser.
// Run: node tests/reel-e2e.js   (serves the site itself through Playwright, over https so WebCodecs is on)
// Checks the file with ffprobe when it is installed.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const OUT = process.env.OUT || path.join(__dirname, 'e2e-output', 'reel'); fs.mkdirSync(OUT, { recursive: true });
const BASE = 'https://app.test/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4' };
const results = [];
const ok = (t, c, note = '') => { results.push([t, !!c]); console.log((c ? 'PASS ' : 'FAIL ') + t + (note ? ' — ' + note : '')); };

async function serve(ctx) {
  await ctx.route(BASE + '**', (r) => {
    const u = new URL(r.request().url());
    if (u.pathname === '/js/config.js') return r.fulfill({ status: 200, contentType: 'text/javascript', body: "window.INVITEX_CONFIG={SUPABASE_URL:'',SUPABASE_ANON_KEY:'',DEFAULT_TIMEZONE:'Asia/Kolkata'};" });
    const f = path.join(ROOT, decodeURIComponent(u.pathname));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await ctx.route(/fonts\.googleapis|fonts\.gstatic/, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
}

async function openShare(p, which, theme) {
  await p.goto(BASE + 'index.html');
  await p.waitForFunction(() => window.H && H.store);
  const id = await p.evaluate(async ([which, theme]) => {
    let list = await H.store.listInvitations();
    if (!list.length) { await IXSamples.create(H.store); list = await H.store.listInvitations(); }
    const inv = list.find((i) => i.category === which) || list[0];
    if (theme) {   // switch to an InviteX 4.0 painted design
      inv.theme = theme; inv.paletteIndex = 0; inv.design.artVersion = 4; inv.design.fonts = { ...IXT.THEMES[theme].fonts };
      inv.published = JSON.parse(JSON.stringify(inv)); await H.store.saveInvitation(inv);
    }
    return inv.id;
  }, [which, theme]);
  await p.goto(BASE + 'index.html#/dash/' + id + '/share');
  await p.waitForSelector('#reelCard #reelPrev', { timeout: 20000 });
  await p.waitForTimeout(1500);
}

async function makeReel(p, tag, opts) {
  if (opts.len) await p.selectOption('#reelLen', String(opts.len));
  if (opts.style) await p.selectOption('#reelStyle', opts.style);
  await p.waitForTimeout(1200);
  await p.locator('#reelCard').screenshot({ path: path.join(OUT, tag + '-card.png') });
  const t0 = Date.now();
  await p.click('#reelMake');
  await p.waitForSelector('#reelDone:not([hidden])', { timeout: 180000 });
  const secs = (Date.now() - t0) / 1000;
  const status = await p.textContent('#reelStatus');
  const b64 = await p.evaluate(async () => { const b = await (await fetch(document.querySelector('#reelVid').src)).blob(); return [b.type, await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result.split(',')[1]); fr.readAsDataURL(b); })]; });
  const file = path.join(OUT, tag + '.mp4');
  fs.writeFileSync(file, Buffer.from(b64[1], 'base64'));
  ok(`${tag}: reel made in the browser (${secs.toFixed(0)} s)`, /is ready/.test(status), status.trim());
  ok(`${tag}: saved as MP4`, b64[0] === 'video/mp4');
  try {
    const j = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]).toString());
    const v = j.streams.find((s) => s.codec_type === 'video'), a = j.streams.find((s) => s.codec_type === 'audio');
    ok(`${tag}: H.264 1080×1920`, v && v.codec_name === 'h264' && v.width === 1080 && v.height === 1920, v && `${v.codec_name} ${v.width}×${v.height} ${v.r_frame_rate}`);
    ok(`${tag}: AAC music track`, a && a.codec_name === 'aac', a ? a.codec_name : 'no audio');
    const d = +j.format.duration;
    ok(`${tag}: ${opts.len} seconds long`, Math.abs(d - opts.len) < 0.6, d.toFixed(2) + ' s, ' + (+j.format.size / 1048576).toFixed(1) + ' MB');
    ok(`${tag}: under WhatsApp's 16 MB`, +j.format.size < 16 * 1048576);
    // stills from the reel for the report
    [1, opts.len * 0.35, opts.len * 0.7, opts.len - 1].forEach((t, i) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(t), '-i', file, '-frames:v', '1', '-vf', 'scale=360:-1', path.join(OUT, `${tag}-frame${i + 1}.jpg`)]));
  } catch (e) { console.log('(ffprobe not available or failed: ' + e.message + ')'); }
}

(async () => {
  const browser = await chromium.launch();
  const errs = [];
  // desktop
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1366, height: 900 } });
  await serve(ctx);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  await openShare(p, 'wedding');
  ok('Share page shows the Reel video card', await p.isVisible('#reelCard'));
  ok('Photo styles are offered for an invitation with photos', !(await p.locator('#reelStyle option[value=slideshow]').isDisabled()));
  await makeReel(p, 'wedding-slideshow-15', { len: 15, style: 'slideshow' });
  await makeReel(p, 'wedding-collage-30', { len: 30, style: 'collage' });
  // the painted (InviteX 4.0) Varmala design: painting, couple in front, words on a paper panel
  await openShare(p, 'wedding', 'cc-varmala');
  ok('Painted design: the reel uses the painting', await p.evaluate(() => [...document.scripts].some((x) => /reel\.js/.test(x.src)) && !!window.IXV4));
  await makeReel(p, 'varmala-painted-20', { len: 20, style: 'collage' });
  // a design-only reel for the birthday sample
  await openShare(p, 'birthday');
  await makeReel(p, 'birthday-design-20', { len: 20, style: 'design' });
  // phone layout
  const ph = await browser.newContext({ ...devices['Pixel 7'], ignoreHTTPSErrors: true });
  await serve(ph);
  const pp = await ph.newPage(); pp.on('pageerror', (e) => errs.push(e.message));
  await openShare(pp, 'wedding');
  await pp.locator('#reelCard').scrollIntoViewIfNeeded();
  await pp.locator('#reelCard').screenshot({ path: path.join(OUT, 'phone-card.png') });
  const over = await pp.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  ok('Phone: no sideways scrolling', !over);
  ok('No page errors', !errs.length, errs.join(' | '));
  await browser.close();
  const failed = results.filter((r) => !r[1]).length;
  console.log(`\n${results.length - failed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
