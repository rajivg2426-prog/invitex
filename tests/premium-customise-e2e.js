/* InviteX 3.0: gallery search and host customisation of the premium animated designs.
 *  Part A, the editor on a phone (Pixel 7 in Chromium, iPhone 13 in WebKit):
 *    search finds designs by name, occasion, colour, animation and plural words; an unknown word
 *    shows a helpful empty state; Clear brings every design back. Then a host picks a premium
 *    design and changes the names and wording, uploads a cover photo, picks fonts and colours,
 *    and everything is saved and drawn on the guest card.
 *  Part B, the guest page for all 12 premium designs with a photo, custom wording, fonts and
 *    colours (background only, then all three): the choices show on the card and the opening,
 *    the words stay readable, nothing spills off a 360 px screen.
 * Usage: BASE=http://localhost:8765/ [BROWSER=webkit] node tests/premium-customise-e2e.js [outDir]
 * Forces Demo/Local mode (js/config.js stubbed): no database is touched. */
const pw = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8765/';
const BROWSER = process.env.BROWSER || 'chromium';
const OUT = process.argv[2] || __dirname + '/e2e-output/premium-customise-' + BROWSER; fs.mkdirSync(OUT, { recursive: true });
const res = []; const errs = [];
const ok = (t, c, n = '') => { res.push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + t + (n ? ' — ' + n : '')); };
const stub = (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: "window.INVITEX_CONFIG={ENV:'staging',SUPABASE_URL:'',SUPABASE_ANON_KEY:'',DEFAULT_TIMEZONE:'Asia/Kolkata'};" });
const PHONE = pw.devices[BROWSER === 'webkit' ? 'iPhone 13' : 'Pixel 7'];
const ACCENT = '#1f8a70', ACCENT_RGB = 'rgb(31, 138, 112)';
// InviteX 4.0: names use the host's accent, darkened or lightened only as far as needed to read at
// 4.5:1 (--accent-text). So the names must show that colour, and it must keep the chosen colour's hue.
const hue = (rgb) => { const [r, g, b] = rgb.match(/\d+/g).map((v) => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return 0; const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; };
const chosenColour = (colour, want) => !!colour && colour === want && Math.abs(hue(colour) - hue(ACCENT_RGB)) < 12;
const WORDS = { title: 'Zara & Kabir', subtitle: 'Request the pleasure of your company', familyName: 'With love from both families', message: 'Join us for dinner, music and dancing under the stars.' };

// contrast of two css colours, in the page
const CONTRAST_FN = `(a, b) => { const rgb = (c) => { const m = String(c).match(/\\d+(\\.\\d+)?/g).map(Number); return m.slice(0, 3); };
  const L = (v) => { v = v.map((x) => x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const x = L(rgb(a)), y = L(rgb(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }`;

(async () => {
  const b = await pw[BROWSER].launch();

  /* ---------------- Part A: the editor on a phone ---------------- */
  {
    const ctx = await b.newContext(PHONE); await ctx.route(/js\/config\.js/, stub);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push('editor: ' + e.message));
    await p.goto(BASE + 'index.html#/new/wedding'); await p.waitForSelector('#designCard'); await p.waitForTimeout(800);
    await p.selectOption('#galOcc', 'all'); await p.waitForTimeout(300);
    const tiles = () => p.locator('.design-tile [data-theme-pick]:not([data-pal-pick])').evaluateAll((els) => [...new Set(els.map((e) => e.dataset.themePick))]);
    const search = async (q) => { await p.fill('#galSearch', q); await p.waitForTimeout(350); return tiles(); };
    const all = await tiles();
    ok('gallery: every design listed before searching', all.length === 36, String(all.length));
    let r = await search('envelope');
    ok('search "envelope" finds the envelope designs (by animation)', r.includes('rose-envelope') && r.includes('lavender-letter') && !r.includes('palace-gold'), r.join());
    const env2 = await search('envelopes');
    ok('search works with plurals ("envelopes")', env2.join() === r.join(), env2.join());
    r = await search('birthday');
    ok('search "birthday" finds birthday designs (by occasion)', r.includes('candy-celebration') && !r.includes('palace-gold') && !r.includes('emerald-vows'), r.join());
    r = await search('gold wedding');
    ok('search "gold wedding": every word must match (colour + occasion)', r.includes('palace-gold') && !r.includes('candy-celebration') && !r.includes('stellar-launch'), r.join());
    r = await search('Palace');
    ok('search by design name, any letter case ("Palace")', r.includes('palace-gold'), r.join());
    r = await search('animated');
    ok('search "animated" lists the 22 animated designs (12 premium + 4 cartoon couple + 6 premium artistic)', r.length === 22 && (await p.locator('.design-tile.premium').count()) === 22, String(r.length));
    await search('xyzzy');
    const empty = await p.locator('.gal-empty').innerText().catch(() => '');
    ok('an unknown word shows a helpful empty state', /No designs match “xyzzy”/.test(empty) && /Try another word/.test(empty), empty.replace(/\s+/g, ' '));
    await p.screenshot({ path: `${OUT}/1-search-empty.png` });
    await p.click('#galClear2'); await p.waitForTimeout(350);
    ok('Show all designs clears the search', (await tiles()).length === 36 && (await p.inputValue('#galSearch')) === '');
    await search('envelope'); await p.screenshot({ path: `${OUT}/2-search-envelope.png` });
    await p.click('#galSearchClear'); await p.waitForTimeout(350);
    ok('the Clear button in the search box clears it', (await tiles()).length === 36);

    // choose a premium design
    await p.locator('[data-theme-pick="rose-envelope"]').first().click(); await p.waitForTimeout(800);
    const invId = await p.evaluate(() => location.hash.split('/')[2]);
    await p.click('#nextBtn'); await p.waitForSelector('#qk-title');
    // wording: names in Quick details, the rest under "All details"
    await p.fill('#qk-title', WORDS.title);
    if (!(await p.locator('#tf-subtitle').isVisible())) await p.click('#fpAll > summary');
    await p.waitForSelector('#tf-subtitle');
    await p.fill('#tf-subtitle', WORDS.subtitle);
    if (await p.locator('#tf-familyName').count()) await p.fill('#tf-familyName', WORDS.familyName);
    // photo
    const jpg = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 900; c.height = 1200; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 900, 1200); gr.addColorStop(0, '#7a3b52'); gr.addColorStop(1, '#f4d2b8'); g.fillStyle = gr; g.fillRect(0, 0, 900, 1200); g.fillStyle = '#fff'; g.beginPath(); g.arc(450, 520, 260, 0, 7); g.fill(); return c.toDataURL('image/jpeg', 0.85).split(',')[1]; });
    await p.click('#fpPhotos > summary'); await p.waitForSelector('input[data-slot=cover]', { state: 'attached' });
    await p.setInputFiles('input[data-slot=cover]', { name: 'couple.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(jpg, 'base64') });
    await p.waitForSelector('#stage'); await p.waitForTimeout(400);
    await p.click('.modal-f >> text=Apply');
    await p.waitForSelector('[data-recrop=cover]', { timeout: 15000 }).catch(async (e) => {
      await p.screenshot({ path: `${OUT}/x-photo-upload-failed.png` });
      throw new Error('cover photo was not added. On screen: ' + (await p.locator('#ix-toasts').innerText().catch(() => '')) + ' | page errors: ' + errs.join(' | '));
    });
    // look: fonts and colours
    await p.click('#fpLook > summary'); await p.waitForSelector('[data-font=script]');
    await p.locator('[data-font=script][data-f="Pacifico"]').click();
    await p.locator('[data-font=head][data-f="Merriweather"]').click();
    const setColour = (k, v) => p.evaluate(([k, v]) => { const i = document.querySelector(`[data-color=${k}]`); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }, [k, v]);
    await setColour('bgColor', '#fdf6e3');
    await p.waitForTimeout(300);
    const note = await p.locator('#colNote').innerText();
    ok('editor: a new background picks a readable text colour and says so', /chosen automatically/.test(note), note);
    await setColour('accentColor', '#f3ecd9');
    await p.waitForTimeout(300);
    const warn = await p.locator('#colNote').innerText();
    ok('editor: an accent that is hard to read on the background gets a gentle warning', /hard to read/.test(warn), warn);
    await p.locator('#colNote').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${OUT}/3-colour-warning.png` });
    await setColour('accentColor', ACCENT);
    await p.waitForTimeout(300);
    ok('editor: the warning goes away with a readable accent', !/hard to read/.test(await p.locator('#colNote').innerText()));
    await p.locator('[data-font=script]').first().scrollIntoViewIfNeeded(); await p.screenshot({ path: `${OUT}/4-fonts-colours.png` });
    await p.waitForTimeout(1500); // autosave
    const saved = await p.evaluate(async (id) => { const i = await H.store.getInvitation(id); return i; }, invId);
    ok('saved: premium design, wording, fonts, colours and photo', saved.theme === 'rose-envelope' && saved.text[saved.defaultLang].title === WORDS.title && saved.text[saved.defaultLang].subtitle === WORDS.subtitle
      && saved.design.fonts.script === 'Pacifico' && saved.design.fonts.head === 'Merriweather' && saved.design.bgColor === '#fdf6e3' && saved.design.accentColor === ACCENT && !!saved.media.cover,
      JSON.stringify({ theme: saved.theme, fonts: saved.design.fonts, bg: saved.design.bgColor, accent: saved.design.accentColor, cover: !!saved.media.cover }));
    ok('editor: no sideways scrolling on the phone', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

    // the guest sees it: the saved invitation drawn on the real guest page
    const g = await ctx.newPage(); g.on('pageerror', (e) => errs.push('guest: ' + e.message));
    await g.goto(BASE + 'invite.html?preview=1'); await g.waitForFunction(() => !!window.IXMotion && !!window.IXStore);
    const coverUrl = await p.evaluate(async (ref) => H.store.resolveMedia(ref), saved.media.cover);
    // InviteX 4.0: a new invitation shows the painted artwork. The host's font and photo are used on it;
    // the words on the painting keep the painting's own readable inks.
    await g.evaluate(([inv, url]) => { inv.media.cover = url; window.postMessage({ type: 'ix-preview', inv, opened: true, lang: inv.defaultLang }, location.origin); }, [saved, coverUrl]);
    await g.waitForSelector('#sec-opening.v4-hero'); await g.waitForTimeout(600);
    const painted = await g.evaluate(() => { const t = document.querySelector('#sec-opening .ix-title'), img = document.querySelector('#sec-opening .v4-photo img'); return { title: t.textContent.trim(), font: getComputedStyle(t).fontFamily, img: !!img && img.complete && img.naturalWidth > 0 }; });
    ok('guest card (painted 4.0): names in the chosen font, the uploaded photo in the painting', painted.title === WORDS.title && /^"?Pacifico/.test(painted.font) && painted.img, JSON.stringify(painted));
    // the same invitation on the artwork published before 4.0 (Artwork: Classic), with the host's colours
    await g.evaluate(([inv, url]) => { inv.media.cover = url; inv.design.artVersion = 3; window.postMessage({ type: 'ix-preview', inv, opened: false, lang: inv.defaultLang }, location.origin); }, [saved, coverUrl]);
    await g.waitForSelector('#opener[data-design="rose-envelope"]:not(.v4-opener)'); await g.waitForTimeout(500);
    await g.screenshot({ path: `${OUT}/5-guest-opening.png` });
    await g.click('#openBtn'); await g.waitForTimeout(250); await g.locator('.ix-op-skip').click({ force: true }); await g.waitForSelector('#opener', { state: 'detached' });
    await g.waitForTimeout(400);
    const card = await g.evaluate((fn) => { const C = eval(fn); const t = document.querySelector('#sec-opening .ix-title'), img = document.querySelector('.ix-hero-photo img'), cs = getComputedStyle(t);
      return { title: t.textContent.trim(), font: cs.fontFamily, colour: cs.color, want: (() => { const d = document.createElement('i'); d.style.color = 'var(--accent-text)'; document.body.append(d); const v = getComputedStyle(d).color; d.remove(); return v; })(), titleC: C(cs.color, getComputedStyle(document.body).backgroundColor), bg: getComputedStyle(document.body).backgroundColor, text: getComputedStyle(document.body).color,
        textC: C(getComputedStyle(document.body).color, getComputedStyle(document.body).backgroundColor), img: !!img && img.complete && img.naturalWidth > 0, sub: (document.querySelector('.ix-sub') || {}).textContent || '' }; }, CONTRAST_FN);
    ok('guest card: names in the chosen font and accent colour', card.title === WORDS.title && /^"?Pacifico/.test(card.font) && chosenColour(card.colour, card.want) && card.titleC >= 4.5, JSON.stringify(card));
    ok('guest card: the uploaded photo, the new wording and background', card.img && card.sub === WORDS.subtitle && card.bg === 'rgb(253, 246, 227)');
    ok('guest card: words stay readable on the new background (4.5:1)', card.textC >= 4.5, card.textC.toFixed(1));
    await g.screenshot({ path: `${OUT}/6-guest-card.png` });
    await ctx.close();
  }

  /* ---------------- Part B: all 12 premium designs on the guest page ---------------- */
  {
    const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    await ctx.route(/js\/config\.js/, stub);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push('guest: ' + e.message));
    await p.goto(BASE + 'invite.html?preview=1'); await p.waitForFunction(() => !!window.IXMotion && !!window.IXStore);
    const ids = await p.evaluate(() => IXMotion.list().filter((d) => !/^(cc|pa)-/.test(d.id)).map((d) => d.id));
    ok('12 premium designs to customise', ids.length === 12, ids.join(', '));
    const photo = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 600; c.height = 800; const g = c.getContext('2d'); g.fillStyle = '#8a5a44'; g.fillRect(0, 0, 600, 800); g.fillStyle = '#fff'; g.beginPath(); g.arc(300, 360, 180, 0, 7); g.fill(); return c.toDataURL('image/jpeg', 0.8); });
    const VARIANTS = [
      ['background only', { bgColor: '#fdf6e3' }],
      ['dark background only', { bgColor: '#141a2a' }],
      ['text, background and accent', { bgColor: '#fdf6e3', textColor: '#2b1d0e', accentColor: ACCENT }],
    ];
    for (const id of ids) {
      const problems = [];
      for (const [vName, colours] of VARIANTS) {
        await p.evaluate(([id, colours, words, photo]) => {
          const inv = IX.model.newInvitation('wedding', id); inv.design.artVersion = 3; // the artwork published before InviteX 4.0, which existing invitations keep; the painted 4.0 artwork is covered by tests/v4-design-e2e.js inv.id = 'cust-' + id;
          Object.assign(inv.design, { textColor: '', bgColor: '', accentColor: '' }, colours);
          inv.design.fonts = { script: 'Pacifico', head: 'Merriweather', body: 'Nunito' };
          Object.assign(inv.text.en, words); inv.media.cover = photo;
          window.postMessage({ type: 'ix-preview', inv, opened: false, lang: 'en' }, location.origin);
        }, [id, colours, WORDS, photo]);
        await p.waitForSelector(`#opener[data-design="${id}"]`); await p.waitForTimeout(250);
        const op = await p.evaluate((acc) => { const o = document.querySelector('#opener'); const r = document.documentElement.style;
          return { kicker: (o.querySelector('.pm-kicker') || {}).textContent || '', accentVar: r.getPropertyValue('--accent').trim(), fScript: r.getPropertyValue('--f-script'), wide: document.documentElement.scrollWidth > innerWidth + 1 }; });
        if (vName === VARIANTS[2][0]) await p.screenshot({ path: `${OUT}/b-${id}-1-opening.png` });
        await p.click('#openBtn'); await p.waitForTimeout(200); await p.locator('.ix-op-skip').click({ force: true }); await p.waitForSelector('#opener', { state: 'detached', timeout: 6000 });
        await p.waitForTimeout(200);
        const c = await p.evaluate((fn) => { const C = eval(fn); const q = (s) => document.querySelector(s); const t = q('#sec-opening .ix-title'), h2 = q('main h2'), msg = q('#sec-message'), img = q('.ix-hero-photo img');
          const bg = getComputedStyle(document.body).backgroundColor, root = getComputedStyle(document.documentElement);
          // the softer text colour, measured on a real element that uses it
          const small = q('main .ix-small, main .ix-muted, main .ix-kicker');
          return { title: t && t.textContent.trim(), tFont: t && getComputedStyle(t).fontFamily, tColour: t && getComputedStyle(t).color, want: (() => { const d = document.createElement('i'); d.style.color = 'var(--accent-text)'; document.body.append(d); const v = getComputedStyle(d).color; d.remove(); return v; })(), h2Font: h2 && getComputedStyle(h2).fontFamily,
            bodyFont: getComputedStyle(document.body).fontFamily, msg: !!msg && msg.innerText.includes('dinner, music and dancing'), img: !!img && img.complete && img.naturalWidth > 0,
            bg, textC: C(getComputedStyle(document.body).color, bg), mutedC: C(root.getPropertyValue('--muted').trim().startsWith('#') ? (() => { const d = document.createElement('i'); d.style.color = root.getPropertyValue('--muted'); document.body.appendChild(d); const v = getComputedStyle(d).color; d.remove(); return v; })() : getComputedStyle(small || document.body).color, bg),
            wide: document.documentElement.scrollWidth > innerWidth + 1 }; }, CONTRAST_FN);
        const want = colours.bgColor === '#fdf6e3' ? 'rgb(253, 246, 227)' : 'rgb(20, 26, 42)';
        const bad = [];
        if (op.kicker.trim() !== WORDS.familyName) bad.push('opening words: ' + op.kicker);
        if (!/Pacifico/.test(op.fScript)) bad.push('opening font');
        if (colours.accentColor && op.accentVar !== ACCENT) bad.push('opening accent ' + op.accentVar);
        if (c.title !== WORDS.title) bad.push('names: ' + c.title);
        if (!/^"?Pacifico/.test(c.tFont || '')) bad.push('names font: ' + c.tFont);
        if (!/^"?Merriweather/.test(c.h2Font || '')) bad.push('heading font: ' + c.h2Font);
        if (!/^"?Nunito/.test(c.bodyFont)) bad.push('body font: ' + c.bodyFont);
        if (colours.accentColor && !chosenColour(c.tColour, c.want)) bad.push('names colour: ' + c.tColour);
        if (!c.msg) bad.push('message wording missing');
        if (!c.img) bad.push('photo not shown');
        if (c.bg !== want) bad.push('background: ' + c.bg);
        if (c.textC < 4.5) bad.push('text contrast ' + c.textC.toFixed(1));
        if (c.mutedC < 4.5) bad.push('soft text contrast ' + c.mutedC.toFixed(1));
        if (op.wide || c.wide) bad.push('wider than the screen');
        if (bad.length) problems.push(vName + ': ' + bad.join('; '));
        if (vName === VARIANTS[0][0]) await p.screenshot({ path: `${OUT}/b-${id}-2-card-bg-only.png` });
        if (vName === VARIANTS[2][0]) await p.screenshot({ path: `${OUT}/b-${id}-3-card-all.png` });
      }
      ok(`${id}: photo, wording, fonts and colours all applied and readable (3 colour variants)`, !problems.length, problems.join(' | '));
    }
    await ctx.close();
  }

  ok('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  await b.close();
  const failed = res.filter((x) => !x).length;
  console.log(`\n${res.length - failed} passed, ${failed} failed (${BROWSER})`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
