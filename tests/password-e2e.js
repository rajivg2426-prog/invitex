/* Host password: "Forgot password?" on the sign-in page, the reset-email link (PASSWORD_RECOVERY)
 * opening a "Choose a new password" screen, and "Change password" in Settings. Online mode with
 * real supabase-js against tests/support/fake-supabase.js (no real Supabase project).
 *   PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres node tests/password-e2e.js   (BROWSER=webkit too) */
const pw = require('playwright'); const { devices } = pw;
const path = require('path');
const F = require('./support/fake-supabase');
const BROWSER = process.env.BROWSER || 'chromium', engine = pw[BROWSER];
const PHONE = devices[BROWSER === 'webkit' ? 'iPhone 13' : 'Pixel 7'];
const ROOT = path.join(__dirname, '..');
const PORT = +(process.env.FAKE_PORT || 8768);
const res = []; const ok = (t, c, n = '') => { res.push([t, !!c]); console.log((c ? 'PASS ' : 'FAIL ') + t + (n ? ' — ' + String(n).slice(0, 200) : '')); };
const HOST = 'c3000000-0000-4000-8000-000000000003';
let SBJS = process.env.SUPABASE_JS;
if (!SBJS) { try { SBJS = require.resolve('@supabase/supabase-js/dist/umd/supabase.js', { paths: [ROOT, process.cwd()] }); } catch (e) { SBJS = ''; } }

(async () => {
  F.freshDb(ROOT);
  const fake = await F.start({ port: PORT, root: ROOT });
  await fake.sql(`insert into auth.users(id, email) values ('${HOST}', 'host3@example.com');`);
  const cfg = `window.INVITEX_CONFIG={ENV:'staging',SUPABASE_URL:'${fake.url}',SUPABASE_ANON_KEY:'${fake.anonKey}',MEDIA_BUCKET:'invite-media',PUBLIC_BASE_URL:'',DEFAULT_TIMEZONE:'Asia/Kolkata'};`;
  const b = await engine.launch();
  const errs = [];
  const newCtx = async (session) => {
    const ctx = await b.newContext({ ...PHONE });
    await ctx.route(/js\/config\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: cfg }));
    if (SBJS) await ctx.route(/supabase-js@2\.45\.4/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', path: SBJS }));
    await ctx.route(/fonts\.(googleapis|gstatic)/, (r) => r.fulfill({ status: 200, body: '' }));
    if (session) await ctx.addInitScript(([k, v]) => { try { if (!localStorage.getItem(k)) localStorage.setItem(k, v); } catch (e) { /* */ } }, ['sb-localhost-auth-token', JSON.stringify(session)]);
    ctx.on('page', (p) => p.on('pageerror', (e) => errs.push(e.message)));
    return ctx;
  };
  try {
    // 1. Forgot password on the sign-in page
    let ctx = await newCtx(), p = await ctx.newPage();
    await p.goto(fake.url + '/index.html#/login'); await p.waitForSelector('#fp', { timeout: 20000 });
    await p.click('#fp');
    ok('forgot password without an email asks for it', /Enter your email/.test(await p.locator('#lerr').innerText()));
    await p.fill('#le', 'host3@example.com'); await p.click('#fp');
    await p.waitForFunction(() => /new password/.test(document.body.innerText), null, { timeout: 10000 }).catch(() => {});
    const rec = fake.auth.find((a) => a.recover);
    ok('reset email requested for the typed address', rec && rec.recover.email === 'host3@example.com', JSON.stringify(rec));
    ok('reset link comes back to this same address', rec && rec.redirect_to && rec.redirect_to.startsWith(fake.url), rec && rec.redirect_to);
    await ctx.close();

    // 2. Opening the reset link: signed in for recovery, lands on "Choose a new password"
    const s = fake.sessionFor(HOST, { email: 'host3@example.com' });
    ctx = await newCtx(); p = await ctx.newPage();
    await p.goto(`${fake.url}/index.html#access_token=${s.access_token}&expires_at=${s.expires_at}&expires_in=86400&refresh_token=${s.refresh_token}&token_type=bearer&type=recovery`);
    await p.waitForSelector('#np1', { timeout: 20000 }).catch(() => {});
    ok('reset link opens the new-password screen', await p.locator('h1', { hasText: 'Choose a new password' }).count() === 1, p.url());
    ok('address no longer shows the sign-in token', !/access_token/.test(p.url()), p.url());
    await p.fill('#np1', 'newpass123'); await p.fill('#np2', 'newpass124'); await p.click('[data-pwform] button[type=submit]');
    ok('different passwords are refused', /different/.test(await p.locator('[data-pwerr]').innerText()));
    await p.fill('#np1', 'short'); await p.fill('#np2', 'short'); await p.click('[data-pwform] button[type=submit]');
    ok('short password is refused', !(await p.locator('[data-pwerr]').isHidden()));
    const before = fake.auth.filter((a) => a.update).length;
    await p.fill('#np1', 'newpass123'); await p.fill('#np2', 'newpass123'); await p.click('[data-pwform] button[type=submit]');
    await p.waitForFunction(() => !location.hash.includes('new-password'), null, { timeout: 10000 }).catch(() => {});
    const upd = fake.auth.filter((a) => a.update);
    ok('new password is saved on the account', upd.length === before + 1 && upd[upd.length - 1].update === HOST && upd[upd.length - 1].password === 'set(10)', JSON.stringify(upd));
    ok('then goes on to My invitations', !/new-password|login/.test(p.url()), p.url());
    await ctx.close();

    // 3. Change password from Settings
    ctx = await newCtx(fake.sessionFor(HOST, { email: 'host3@example.com' })); p = await ctx.newPage();
    await p.goto(fake.url + '/index.html#/settings'); await p.waitForSelector('#stPw #np1', { timeout: 20000 }).catch(() => {});
    ok('Settings has a Password section', await p.locator('#stPw h2', { hasText: 'Password' }).count() === 1);
    await p.fill('#stPw #np1', 'another-pass'); await p.fill('#stPw #np2', 'another-pass'); await p.click('#stPw button[type=submit]');
    await p.waitForFunction(() => /Password saved/.test(document.body.innerText), null, { timeout: 10000 }).catch(() => {});
    const u2 = fake.auth.filter((a) => a.update);
    ok('Settings saves the new password', u2.length === 2 && u2[1].password === 'set(12)', JSON.stringify(u2));
    ok('fields are cleared after saving', await p.inputValue('#stPw #np1') === '');
    await ctx.close();
  } catch (e) { ok('test run', false, e.stack); }
  ok('no page errors', errs.length === 0, errs.join(' | '));
  if (process.env.DEBUG) console.log(fake.log.filter((l) => l.includes('auth')).join('\n'));
  await b.close(); await fake.stop();
  const pass = res.filter((r) => r[1]).length;
  console.log(`${pass}/${res.length} passed`);
  process.exit(pass === res.length ? 0 : 1);
})();
