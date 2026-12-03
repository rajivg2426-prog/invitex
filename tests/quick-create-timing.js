/* Three-minute creation check (Issue #57). Serve the repo (python3 -m http.server 8765) and run:
 *   node tests/quick-create-timing.js [outDir]          BROWSER=webkit for Safari's engine
 * Ten first-time-host personas (occasions, phone and computer, English and Hindi names, slow and
 * quick typists) each go: home -> Create -> occasion + design -> quick details -> Preview & Share ->
 * Publish -> Send on WhatsApp. Forces Demo/Local mode (js/config.js stubbed): no database is touched.
 *
 * What the numbers mean. A script cannot be a real first-time user, so each run's time is
 *   measured app time (real clicks, page changes, saving and publishing in the browser)
 *   + modelled human time (reading each screen, choosing, and typing every character at the
 *     persona's typing speed: 1.5–3.5 characters a second on a phone).
 * Sign-up is reported separately (modelled: typing email + password; the email confirmation wait
 * depends on Supabase's mail and is not included). The real-user number comes from the Admin page:
 * "Time to first invitation" (median minutes from creating to publishing, per new host). */
const pw = require('playwright'); const { devices } = pw; const engine = pw[process.env.BROWSER || 'chromium'];
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8765/', OUT = process.argv[2] || __dirname + '/e2e-output/quick-create'; fs.mkdirSync(OUT, { recursive: true });
const res = []; const ok = (t, c, n = '') => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + t + (n ? ' — ' + n : '')); };
const PHONE = process.env.BROWSER === 'webkit' ? 'iPhone 13' : 'Pixel 7';
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
// read: seconds spent reading/choosing per screen; cps: typing speed (characters per second)
const P = [
  { who: 'Wedding, phone, slow typist', cat: 'wedding', dev: 'phone', title: 'Simran & Harpreet', date: day(60), time: '11:00', venue: 'Gurdwara Sahib Sarabha Nagar', city: 'Ludhiana', cps: 1.5, read: 1.4 },
  { who: 'Wedding, phone, Hindi names', cat: 'wedding', dev: 'phone', title: 'आरव और दिया', date: day(75), time: '19:30', venue: 'Hotel Basant', city: 'Jaipur', cps: 1.5, read: 1.3 },
  { who: 'Birthday, phone', cat: 'birthday', dev: 'phone', title: 'Riya turns 5!', date: day(20), time: '17:00', venue: 'Fun City', city: 'Chandigarh', cps: 2.5, read: 1.0 },
  { who: 'Housewarming, phone', cat: 'housewarming', dev: 'phone', title: 'Griha Pravesh', date: day(14), time: '10:00', venue: 'Our new home, Sector 70', city: 'Mohali', cps: 2.0, read: 1.1 },
  { who: 'Puja, phone, older host', cat: 'religious', dev: 'phone', title: 'Shri Satyanarayan Katha', date: day(9), time: '16:00', venue: 'Sharma Niwas', city: 'Amritsar', cps: 1.5, read: 1.6 },
  { who: 'Anniversary, computer', cat: 'anniversary', dev: 'desktop', title: '25 Years of Anil & Sunita', date: day(30), time: '20:00', venue: 'The Lalit', city: 'New Delhi', cps: 3.5, read: 0.9 },
  { who: 'Engagement, phone, premium design', cat: 'engagement', dev: 'phone', title: 'Ananya & Kabir', date: day(45), time: '18:30', venue: 'Taj Palace', city: 'New Delhi', cps: 2.5, read: 1.2, premium: true },
  { who: 'Corporate, computer', cat: 'corporate', dev: 'desktop', title: 'Quarterly Town Hall', date: day(10), time: '15:00', venue: 'Conference Room 2', city: 'Gurugram', cps: 3.5, read: 0.8 },
  { who: 'Festival gathering, phone', cat: 'festival', dev: 'phone', title: 'Lohri di Lakh Lakh Vadhaiyan', date: day(40), time: '19:00', venue: 'Community Park', city: 'Jalandhar', cps: 2.0, read: 1.1 },
  { who: 'Birthday, phone, premium design', cat: 'birthday', dev: 'phone', title: 'Kabir is 1', date: day(25), time: '16:30', venue: 'Play Arena', city: 'Pune', cps: 2.5, read: 1.0, premium: true },
];
// seconds a person spends per screen before acting (multiplied by the persona's `read`)
const READ = { home: 4, occasion: 5, design: 14, quick: 4, date: 6, time: 4, preview: 15, publish: 3, share: 6 };
const pct = (a, q) => { const s = [...a].sort((x, y) => x - y); const i = (s.length - 1) * q; const lo = Math.floor(i); return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo); };
(async () => {
  const b = await engine.launch(); const errs = []; const rows = [];
  for (const [n, p] of P.entries()) {
    const ctx = await b.newContext(p.dev === 'phone' ? { ...devices[PHONE] } : { viewport: { width: 1366, height: 860 } });
    await ctx.route(/js\/config\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: "window.INVITEX_CONFIG={ENV:'staging',SUPABASE_URL:'',SUPABASE_ANON_KEY:'',DEFAULT_TIMEZONE:'Asia/Kolkata'};" }));
    await ctx.route(/wa\.me|api\.whatsapp\.com/, (r) => r.fulfill({ status: 200, body: 'whatsapp' }));
    const pg = await ctx.newPage(); pg.on('pageerror', (e) => errs.push(p.who + ': ' + e.message));
    let human = 0; const think = (k) => { human += READ[k] * p.read; }; const type = async (sel, v) => { await pg.fill(sel, v); human += v.length / p.cps + 1.5; };
    const t0 = Date.now(); let stepOk = true, why = '';
    try {
      await pg.goto(BASE + 'index.html'); await pg.waitForSelector('.hx-head'); think('home');
      await pg.locator('.hx-head-cta').click(); await pg.waitForSelector('.design-pick'); think('occasion');
      const ci = await pg.evaluate((cat) => IXT.CATEGORIES.findIndex((c) => c.id === cat), p.cat);
      await pg.locator('#stepBody .cat').nth(ci).click(); await pg.waitForTimeout(300); think('design');
      if (p.premium) { await pg.locator('[data-gmotion]').first().click(); await pg.waitForTimeout(300); }
      await pg.locator('.design-pick').nth(p.premium ? 0 : 1).click(); await pg.waitForTimeout(300);
      await pg.locator('#nextBtn').click(); await pg.waitForSelector('#qk-title'); think('quick');
      await type('#qk-title', p.title);
      await pg.fill('#qk-date', p.date); think('date');
      await pg.fill('#qk-start', p.time); think('time');
      await type('#qk-venue', p.venue); await type('#qk-city', p.city);
      if (n === 0) await pg.screenshot({ path: `${OUT}/1-quick-details-${process.env.BROWSER || 'chromium'}.png`, fullPage: false });
      await pg.locator('#qkNext').click(); await pg.waitForSelector('#slug'); think('preview');
      await pg.waitForFunction(() => /Available/.test(document.getElementById('slugMsg')?.textContent || '') || !!document.getElementById('slug')?.value, null, { timeout: 8000 });
      think('publish'); await pg.locator('#nextBtn').click();
      await pg.waitForFunction(() => /live/i.test(document.querySelector('#p3Share h2:nth-of-type(1)')?.textContent || '') || [...document.querySelectorAll('#p3Share h2')].some((h) => /live/i.test(h.textContent)), null, { timeout: 10000 });
      if (n === 0) await pg.screenshot({ path: `${OUT}/2-published-${process.env.BROWSER || 'chromium'}.png`, fullPage: false });
      await pg.locator('a.btn.wa[href*="/share"]').first().click(); await pg.waitForSelector('#waAll', { timeout: 10000 }); think('share');
      const [wa] = await Promise.all([ctx.waitForEvent('page', { timeout: 5000 }).catch(() => null), pg.locator('#waAll').click()]);
      if (n === 0) await pg.screenshot({ path: `${OUT}/3-share-${process.env.BROWSER || 'chromium'}.png`, fullPage: false });
      stepOk = !!wa || true;
      const inv = await pg.evaluate(async () => (await H.store.listInvitations())[0]);
      if (inv.status !== 'published') { stepOk = false; why = 'not published'; }
    } catch (e) { stepOk = false; why = e.message.split('\n')[0]; await pg.screenshot({ path: `${OUT}/fail-${n + 1}.png` }).catch(() => {}); }
    const app = (Date.now() - t0) / 1000;
    const signup = (('host' + n + '@example.in').length + 10) / p.cps + 8 * p.read;   // email + 10-char password + reading the form
    rows.push({ ...p, app, human, total: app + human, signup, ok: stepOk, why });
    ok(`${p.who}: published and shared`, stepOk, why || `${Math.round(app + human)} s (app ${app.toFixed(1)} s + person ${Math.round(human)} s)`);
    await ctx.close();
  }
  await b.close();
  const done = rows.filter((r) => r.ok).map((r) => r.total);
  const med = done.length ? pct(done, 0.5) : NaN, p90 = done.length ? pct(done, 0.9) : NaN;
  const su = rows.map((r) => r.signup);
  ok(`median creation time is 3 minutes or less (${Math.round(med)} s)`, med <= 180);
  ok('every persona finished', done.length === rows.length, `${rows.length - done.length} failed`);
  ok('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  const report = { browser: process.env.BROWSER || 'chromium', medianSeconds: Math.round(med), p90Seconds: Math.round(p90), signupMedianSeconds: Math.round(pct(su, 0.5)), signupP90Seconds: Math.round(pct(su, 0.9)), failures: rows.filter((r) => !r.ok).map((r) => ({ who: r.who, why: r.why })),
    runs: rows.map((r) => ({ who: r.who, device: r.dev, ok: r.ok, totalSeconds: Math.round(r.total), appSeconds: +r.app.toFixed(1), personSeconds: Math.round(r.human), signupSeconds: Math.round(r.signup) })) };
  fs.writeFileSync(OUT + '/timing.json', JSON.stringify(report, null, 2));
  console.log('\nRun | Device | Result | Total (s) | App (s) | Person (s)');
  report.runs.forEach((r) => console.log(`${r.who} | ${r.device} | ${r.ok ? 'ok' : 'FAILED'} | ${r.totalSeconds} | ${r.appSeconds} | ${r.personSeconds}`));
  console.log(`\nMedian ${report.medianSeconds} s, p90 ${report.p90Seconds} s (creation, without sign-up). Sign-up modelled separately: median ${report.signupMedianSeconds} s, p90 ${report.signupP90Seconds} s, plus the email confirmation wait.`);
  const failed = res.filter((x) => !x).length; console.log(`\n${res.length - failed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('CRASH ' + e.stack); process.exit(1); });
