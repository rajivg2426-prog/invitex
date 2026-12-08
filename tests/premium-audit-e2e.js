/* Premium design audit (Issue #57): all 12 premium designs on the real guest page at
 * 360, 390 and 768 px wide and on a computer (1366 px), with a couple photo, in English,
 * Hindi and Punjabi. For each: nothing wider than the screen, the names fit, the photo fills its
 * frame without stretching, the opening plays and Skip shows the card at once. Also reduced
 * motion and a slow connection (photo and fonts delayed by 4 s). Saves one screenshot per design
 * and width, plus contact sheets made by tools/contact-sheet.py.
 * Usage: BASE=http://localhost:8765/ [BROWSER=webkit] node tests/premium-audit-e2e.js [outDir]
 * Forces Demo/Local mode (js/config.js stubbed): no database is touched. */
const pw = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8765/';
const BROWSER = process.env.BROWSER || 'chromium';
const OUT = process.argv[2] || __dirname + '/e2e-output/premium-audit-' + BROWSER; fs.mkdirSync(OUT, { recursive: true });
const res = []; const errs = []; const defects = [];
const ok = (t, c, n = '') => { res.push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + t + (n ? ' — ' + n : '')); };
const stub = (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: "window.INVITEX_CONFIG={ENV:'staging',SUPABASE_URL:'',SUPABASE_ANON_KEY:'',DEFAULT_TIMEZONE:'Asia/Kolkata'};" });
const WIDTHS = [[360, 780, true], [390, 844, true], [768, 1024, true], [1366, 900, false]];
const WORDS = {
  en: { title: 'Simran & Harpreet', familyName: 'With the blessings of our elders', subtitle: 'invite you to celebrate their wedding', message: 'Your presence will make our day complete.' },
  hi: { title: 'आरव और दिया', familyName: 'बड़ों के आशीर्वाद से', subtitle: 'आपको विवाह समारोह में सादर आमंत्रित करते हैं', message: 'आपकी उपस्थिति हमारे लिए आशीर्वाद है।' },
  pa: { title: 'ਸਿਮਰਨ ਅਤੇ ਹਰਪ੍ਰੀਤ', familyName: 'ਵੱਡਿਆਂ ਦੇ ਆਸ਼ੀਰਵਾਦ ਨਾਲ', subtitle: 'ਤੁਹਾਨੂੰ ਵਿਆਹ ਦੇ ਜਸ਼ਨ ਵਿੱਚ ਸੱਦਾ ਦਿੰਦੇ ਹਨ', message: 'ਤੁਹਾਡੀ ਹਾਜ਼ਰੀ ਸਾਡੇ ਲਈ ਅਸੀਸ ਹੈ।' },
};
(async () => {
  const browser = await pw[BROWSER].launch();
  // a portrait and a landscape "photo" (drawn in the page), to check fitting without stretching
  const photo = async (p, w, h) => p.evaluate(([w, h]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#8a5a44'); gr.addColorStop(1, '#e9c9a8'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h / 2, Math.min(w, h) * 0.3, 0, 7); g.fill(); return c.toDataURL('image/jpeg', 0.8); }, [w, h]);
  const show = (p, id, lang, cover) => p.evaluate(([id, lang, words, cover]) => {
    const inv = IX.model.newInvitation('wedding', id); inv.design.artVersion = 3; // the artwork published before InviteX 4.0, which existing invitations keep; the painted 4.0 artwork is covered by tests/v4-design-e2e.js
    inv.id = 'audit-' + id; inv.languages = ['en', 'hi', 'pa']; inv.defaultLang = 'en';
    for (const l of ['en', 'hi', 'pa']) inv.text[l] = Object.assign({}, inv.text.en, words[l]);
    inv.media.cover = cover; inv.design.photoShape = 'arch';
    Object.assign(inv.events[0], { date: '2027-02-14', start: '19:00', venue: 'Gurdwara Sahib Sarabha Nagar', city: 'Ludhiana' });
    window.postMessage({ type: 'ix-preview', inv, opened: false, lang }, location.origin);
  }, [id, lang, WORDS, cover]);
  // everything on the page that sticks out past the right edge (decorations that are hidden or clipped don't count)
  // Measured against the phone's real width (the viewport the test asked for), not the page's own
  // width: a page that is wider than the phone makes the phone zoom out, so its own width grows too
  // and the old check (clientWidth) could never see the problem (design audit, 8 Dec 2026).
  const overflow = (p) => p.evaluate((vw) => {
    const W = vw, bad = [];
    if (document.documentElement.scrollWidth > W + 1) bad.push('page scrolls sideways (' + document.documentElement.scrollWidth + ' > ' + W + ')');
    document.querySelectorAll('main h1, main h2, main p, main .ix-title, main .ix-btn, main img, #opener .pm-title, #opener h1, #opener .ix-op-btn').forEach((el) => {
      const r = el.getBoundingClientRect(); if (!r.width || getComputedStyle(el).visibility === 'hidden') return;
      if (r.left < -1 || r.right > W + 1) bad.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} spans ${Math.round(r.left)}–${Math.round(r.right)}px`);
      if (/^H\d$/.test(el.tagName) || el.classList.contains('ix-title')) if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible') bad.push(`${el.tagName.toLowerCase()} text is cut off`);
    });
    return bad.slice(0, 4);
  }, p.viewportSize().width);
  const ids = await (async () => { const c = await browser.newContext(); await c.route(/js\/config\.js/, stub); const p = await c.newPage(); await p.goto(BASE + 'invite.html?preview=1'); await p.waitForFunction(() => !!window.IXMotion); const l = await p.evaluate(() => IXMotion.list().filter((d) => !/^(cc|pa)-/.test(d.id)).map((d) => d.id)); await c.close(); return l; })();
  ok('12 premium designs to audit', ids.length === 12, ids.join(', '));
  for (const [w, h, mobile] of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile && BROWSER !== 'firefox', hasTouch: mobile, deviceScaleFactor: 1 });
    await ctx.route(/js\/config\.js/, stub);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(`${w}px: ${e.message}`));
    await p.goto(BASE + 'invite.html?preview=1'); await p.waitForFunction(() => !!window.IXMotion && !!window.IXStore);
    const portrait = await photo(p, 600, 900), landscape = await photo(p, 1400, 700);
    for (const [n, id] of ids.entries()) {
      const langs = w === 360 ? ['en', 'hi', 'pa'] : ['en'];
      for (const lang of langs) {
        const cover = n % 2 ? landscape : portrait;
        await show(p, id, lang, cover);
        await p.waitForSelector(`#opener[data-design="${id}"]`); await p.waitForTimeout(350);
        const closedBad = await overflow(p);
        if (lang === 'en') await p.screenshot({ path: `${OUT}/${w}-${id}-1-closed.png` });
        // open, then Skip after a moment: the card must appear at once
        await p.click('#openBtn'); await p.waitForTimeout(250);
        const skip = p.locator('.ix-op-skip');
        const hasSkip = (await skip.count()) === 1;
        // the opening can finish (and hide Skip) between the count and the click on a slow runner: that is not a failure
        const t0 = Date.now(); if (hasSkip) await skip.click({ force: true, timeout: 3000 }).catch(async (e) => { if (await p.locator('#opener').count() && await skip.isVisible()) throw e; });
        await p.waitForSelector('#opener', { state: 'detached', timeout: 6000 }); const skipMs = Date.now() - t0;
        await p.evaluate(() => { scrollTo(0, 0); document.querySelectorAll('.pm-reveal, [class*="reveal"]').forEach((e) => e.classList.add('in', 'visible', 'shown')); });
        await p.waitForTimeout(450);
        const card = await p.evaluate((lang) => {
          const t = document.querySelector('#sec-opening .ix-title'), img = document.querySelector('.ix-hero-photo img'), box = document.querySelector('.ix-hero-photo');
          const ir = img && img.getBoundingClientRect(), br = box && box.getBoundingClientRect();
          // decorations drawn over words, and a big empty gap between the photo and the names
          const words = [...document.querySelectorAll('#sec-opening .ix-hero-text > *')].flatMap((e) => { const rg = document.createRange(); rg.selectNodeContents(e); return [...rg.getClientRects()]; }).filter((r) => r.width > 2 && r.height > 2);   // the letters themselves, not the whole line box
          const hit = (a, b) => a.left < b.right - 4 && b.left < a.right - 4 && a.top < b.bottom - 4 && b.top < a.bottom - 4;
          const overDeco = [...document.querySelectorAll('#sec-opening .ix-corner')].some((c) => words.some((w) => hit(c.getBoundingClientRect(), w)));
          const firstWord = words.length ? Math.min(...words.map((r) => r.top)) : 0;
          const gap = br ? Math.round(firstWord - br.bottom) : 0;
          return { overDeco, gap, lang: document.documentElement.lang, title: t ? t.textContent.trim() : '', titleH: t ? t.getBoundingClientRect().height : 0,
            photo: img ? { loaded: img.complete && img.naturalWidth > 0, fit: getComputedStyle(img).objectFit, fills: ir.width >= br.width - 16 && ir.height >= br.height - 16 } : null };
        }, lang);
        const cardBad = await overflow(p);
        if (lang === 'en' || w === 360) await p.screenshot({ path: `${OUT}/${w}-${id}-2-card${lang === 'en' ? '' : '-' + lang}.png` });
        const good = !closedBad.length && !cardBad.length && hasSkip && skipMs < 1500 && card.lang === lang && card.title === WORDS[lang].title && card.titleH > 10 && card.photo && card.photo.loaded && card.photo.fit === 'cover' && card.photo.fills && !card.overDeco && card.gap < 0.2 * h;
        if (!good) defects.push({ id, width: w, lang, closed: closedBad, card: cardBad, skip: hasSkip ? skipMs : 'missing', photo: card.photo, title: card.title, overDeco: card.overDeco, gap: card.gap });
        ok(`${id} at ${w}px (${lang}): fits the screen, names fit, photo fills its frame, Skip works`, good, good ? `skip ${skipMs} ms` : JSON.stringify({ closedBad, cardBad, hasSkip, skipMs, photo: card.photo, title: card.title, decorationOverWords: card.overDeco, gapUnderPhoto: card.gap }));
      }
    }
    await ctx.close();
  }
  // Reduced motion: the card shows at once, no particles
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }); await ctx.route(/js\/config\.js/, stub);
    const p = await ctx.newPage(); await p.goto(BASE + 'invite.html?preview=1'); await p.waitForFunction(() => !!window.IXMotion && !!window.IXStore);
    let worst = 0, parts = 0;
    for (const id of ids) {
      await show(p, id, 'en', ''); await p.waitForSelector(`#opener[data-design="${id}"]`);
      const t0 = Date.now(); await p.click('#openBtn'); await p.waitForSelector('#opener', { state: 'detached' }); worst = Math.max(worst, Date.now() - t0);
      parts += await p.locator('.pm-amb-page .pm-p').count();
    }
    ok('reduced motion: every design opens at once with no moving particles', worst < 900 && parts === 0, `slowest ${worst} ms`);
    await ctx.close();
  }
  // Slow connection: photo and web fonts take 4 s. The opening must show straight away and open.
  {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, isMobile: BROWSER !== 'firefox', hasTouch: true }); await ctx.route(/js\/config\.js/, stub);
    await ctx.route(/fonts\.(googleapis|gstatic)\.com|slow-photo/, async (r) => { await new Promise((s) => setTimeout(s, 4000)); if (/slow-photo/.test(r.request().url())) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900"><rect width="600" height="900" fill="#b87"/></svg>' }); r.abort(); });
    const p = await ctx.newPage(); await p.goto(BASE + 'invite.html?preview=1'); await p.waitForFunction(() => !!window.IXMotion && !!window.IXStore);
    const t0 = Date.now(); await show(p, 'palace-gold', 'hi', BASE + 'slow-photo.svg');
    await p.waitForSelector('#openBtn', { state: 'visible' }); const shownMs = Date.now() - t0;
    await p.click('#openBtn'); await p.waitForTimeout(300);
    // WebKit can report the Skip button as not scrollable-into-view while web fonts are still loading;
    // a tap on it is still a tap, so fall back to a direct click and record which path was used.
    let skipVia = 'tap';
    await p.locator('.ix-op-skip').click({ force: true, timeout: 3000 }).catch(async () => { skipVia = 'direct'; await p.evaluate(() => document.querySelector('.ix-op-skip')?.click()); });
    const tSkip = Date.now(); await p.waitForSelector('#opener', { state: 'detached', timeout: 6000 }); const slowSkipMs = Date.now() - tSkip;
    const before = await p.evaluate(() => ({ title: document.querySelector('#sec-opening .ix-title')?.textContent, wide: document.documentElement.scrollWidth > innerWidth + 1 }));
    await p.screenshot({ path: `${OUT}/slow-network-before-photo.png` });
    await p.waitForTimeout(4500);
    const after = await p.evaluate(() => { const i = document.querySelector('.ix-hero-photo img'); return !!i && i.complete && i.naturalWidth > 0; });
    ok('slow connection: opening shows at once (fallback fonts), opens, Skip works, then the photo arrives', shownMs < 2500 && slowSkipMs < 1500 && before.title && !before.wide && after, `opening visible after ${shownMs} ms, skip (${skipVia}) ${slowSkipMs} ms`);
    await ctx.close();
  }
  ok('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  fs.writeFileSync(OUT + '/defects.json', JSON.stringify(defects, null, 2));
  await browser.close();
  const failed = res.filter((x) => !x).length; console.log(`\n${res.length - failed} passed, ${failed} failed (${BROWSER})`); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('CRASH ' + e.stack); process.exit(1); });
