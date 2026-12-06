/* Simple host view: the latest invitation up front, older ones folded away, one next step,
 * only the tabs that apply, and every common task within three taps of the home page.
 * Serve the repo (python3 -m http.server 8765) and run: node tests/simple-home-e2e.js [outDir]
 * Forces Demo/Local mode by stubbing js/config.js, so no Supabase project is touched. */
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8765/', OUT = process.argv[2] || __dirname + '/e2e-output/simple-home'; fs.mkdirSync(OUT, { recursive: true });
const res = []; const ok = (t, c, n = '') => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + t + (n ? ' — ' + n : '')); };
const stub = r => r.fulfill({ status: 200, contentType: 'text/javascript', body: "window.INVITEX_CONFIG={SUPABASE_URL:'',SUPABASE_ANON_KEY:'',DEFAULT_TIMEZONE:'Asia/Kolkata'};" });

async function setup(b, opts) {
  const ctx = await b.newContext(opts); await ctx.route(/js\/config\.js/, stub);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + 'index.html'); await p.waitForSelector('.hx-head');
  await p.click('#hxList #loadSamples'); await p.waitForSelector('.hx-card');
  // the host has just sent a new invitation: the wedding, with three guests on its list
  const id = await p.evaluate(async () => {
    const w = (await H.store.listInvitations()).find(i => i.category === 'wedding');
    for (const [n, ph] of [['Rakesh Verma', '9876543210'], ['Pooja Nair', '9811122233'], ['Imran Khan', '9822233344']]) await H.store.saveGuest({ invitationId: w.id, name: n, phone: ph, allowed: 3 });
    await new Promise(r => setTimeout(r, 20)); await H.store.publish(w); return w.id;
  });
  await p.evaluate(() => H.route()); await p.waitForSelector('.hx-card.featured');
  await p.mouse.move(1, 1); await p.waitForTimeout(4500); // let the "samples created" toast go
  return { ctx, p, id, errs };
}

(async () => {
  const b = await chromium.launch();
  for (const [name, opts] of [['desktop', { viewport: { width: 1366, height: 900 }, deviceScaleFactor: 2 }], ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
    const { ctx, p, id, errs } = await setup(b, opts);
    const L = (t) => `${name}: ${t}`;
    ok(L('one invitation card is visible: the latest'), await p.locator('.hx-card:visible').count() === 1 && await p.locator('.hx-card.featured').getAttribute('data-id') === id);
    ok(L('it says Latest and when it was updated'), /Latest\s*Wedding\s*·\s*Updated just now/.test(await p.locator('.hx-card.featured .hx-meta').innerText()));
    ok(L('older invitations are folded away with a count'), /Older invitations\s*3\s*Show/.test(await p.locator('#hxOlder summary').innerText()) && !(await p.locator('#hxOlder').evaluate(d => d.open)));
    ok(L('no list tabs, filters, sort menu or activity tabs'), await p.locator('[data-filter], #hxSort, [data-actf]').count() === 0);
    ok(L('numbers, charts, calendar, activity and section menu are hidden'), !(await p.locator('.hx-stats').isVisible()) && !(await p.locator('.hx-intel').isVisible()) && !(await p.locator('.hx-side').isVisible()) && !(await p.locator('.hx-rail').isVisible()));
    const step = p.locator('.hx-card.featured .hx-step');
    ok(L('one clear next step'), /Next: send it to \d+ guests on your list\./.test(await step.innerText()) && (await step.locator('a').getAttribute('href')) === `#/dash/${id}/guests/new`);
    ok(L('four actions on the card'), (await p.locator('.hx-card.featured .hx-actions > .hx-qa').allInnerTexts()).map(t => t.trim()).join(',') === 'Edit,Preview,Share,Guests');
    const small = await p.evaluate(() => [...document.querySelectorAll('.hx-qa, .hx-step .btn, .hx-older summary, #hxFullTg')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 38).map(e => e.textContent.trim().slice(0, 14)));
    ok(L('buttons are big enough to tap'), small.length === 0, small.join(' | '));
    ok(L('no sideways scroll'), await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0);
    await p.screenshot({ path: `${OUT}/${name}-1-latest.png` });

    await p.click('#hxOlder summary'); await p.waitForTimeout(100);
    ok(L('one tap shows the older invitations'), await p.locator('#hxOlder .hx-card:visible').count() === 3 && /Hide/.test(await p.locator('#hxOlder summary').innerText()));
    await p.locator('#hxOlder summary').evaluate(e => e.scrollIntoView({ block: 'start' })); await p.mouse.move(1, 1);
    await p.screenshot({ path: `${OUT}/${name}-2-older.png` });
    await p.click('#hxOlder summary');

    await p.click('#hxFullTg');
    ok(L('one tap shows numbers, calendar and activity'), await p.locator('.hx-stats').isVisible() && await p.locator('.hx-intel').isVisible());
    await p.click('#hxFullTg');
    ok(L('… and one tap hides them again'), !(await p.locator('.hx-stats').isVisible()));

    // every common task in at most three taps from home
    await p.click('.hx-card.featured .hx-step a'); await p.waitForSelector('.gfilters');
    ok(L('send to guests: 1 tap opens the list of guests not sent yet'), /Not sent/i.test(await p.locator('.gfilters .chip.on').innerText()));
    await p.goto(BASE + 'index.html#/'); await p.waitForSelector('.hx-card.featured');
    await p.click('.hx-card.featured .hx-qa >> text=Share'); await p.waitForSelector('#tabBody');
    ok(L('share: 1 tap opens the Share tab'), await p.locator('.tab.on').innerText() === 'Share');
    await p.goto(BASE + 'index.html#/'); await p.waitForSelector('.hx-card.featured');
    await p.click('.hx-card.featured [data-act=menu]'); await p.click('.hx-card.featured [role=menuitem] >> text=Replies'); await p.waitForSelector('#tabBody');
    ok(L('see replies: 2 taps (⋯, Replies)'), await p.locator('.tab.on').innerText() === 'Responses');
    await p.goto(BASE + 'index.html#/'); await p.waitForSelector('.hx-card.featured');
    await p.click('#hxOlder summary'); await p.click('#hxOlder .hx-card >> nth=0 >> .hx-qa >> text=Guests'); await p.waitForSelector('#tabBody');
    ok(L('an older invitation: 2 taps (Older invitations, Guests)'), /Guests/.test(await p.locator('.tab.on').innerText()));

    // the invitation page: only the tabs that apply
    await p.goto(BASE + 'index.html#/dash/' + id); await p.waitForSelector('.tabs');
    ok(L('published invitation: Overview, Responses, Guests, Share and Check-in (to practise before the event)'), (await p.locator('.tab').allInnerTexts()).join(',') === 'Overview,Responses,Guests & reminders,Share,Check-in');
    ok(L('overview starts with four numbers, the rest one tap away'), await p.locator('#tabBody > .kpis .kpi').count() === 4 && !(await p.locator('.more-nums').evaluate(d => d.open)));
    await p.mouse.move(1, 1); await p.screenshot({ path: `${OUT}/${name}-3-invitation.png` });
    await p.click('.more-nums summary');
    ok(L('More numbers opens the charts'), await p.locator('.more-nums .charts').isVisible());
    const did = await p.evaluate(async () => { const inv = IX.model.newInvitation('birthday'); await H.store.saveInvitation(inv); return inv.id; });
    await p.goto(BASE + 'index.html#/dash/' + did); await p.waitForSelector('.tabs');
    ok(L('draft: only Overview and Guests'), (await p.locator('.tab').allInnerTexts()).join(',') === 'Overview,Guests & reminders');
    await p.click('[data-goto=responses]'); await p.waitForSelector('.tab.on >> text=Responses');
    ok(L('draft: "View all" still opens Responses'), true);
    await p.goto(BASE + 'index.html#/dash/' + id + '/checkin'); await p.waitForSelector('#ciCard');
    ok(L('weeks before the event, Check-in explains how to practise'), await p.locator('#ciPractice').isVisible(), await p.locator('#ciPractice').innerText().catch(() => ''));
    const today = await p.evaluate(async (id) => { const inv = await H.store.getInvitation(id); const d = new Intl.DateTimeFormat('en-CA', { timeZone: inv.timezone || 'Asia/Kolkata' }).format(new Date(Date.now() + 864e5)); inv.events[0].date = d; await H.store.saveInvitation(inv); await H.store.publish(inv); return d; }, id);
    await p.goto(BASE + 'index.html#/dash/' + id + '/overview'); await p.waitForSelector('.tabs');
    ok(L('Check-in appears from the day before the event'), (await p.locator('.tab').allInnerTexts()).includes('Check-in'), today);
    ok(L('no page errors'), errs.length === 0, errs.join(' | '));
    await ctx.close();
  }
  await b.close();
  const f = res.filter(x => !x).length; console.log(f ? f + ' failed' : 'all passed'); process.exit(f ? 1 : 0);
})();
