/* Royal Rajasthan phone covers: screenshots at common phone sizes, and where the names and date land.
   Usage: node tests/heritage-cover-shots.js [outDir]   (BROWSER=webkit for Safari's engine,
   ART=vector for the old vector artwork, which shows only in the host preview with &art=vector) */
const pw = require('playwright'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..'); const BASE = 'https://invitex.test/';
const BROWSER = process.env.BROWSER || 'chromium';
const ART = process.env.ART || '';
const CARD = process.env.CARD || ''; // floral | arch: the revision 4 card formats
const OUT = process.argv[2] || __dirname + '/e2e-output/heritage-covers-' + BROWSER + (ART ? '-' + ART : '') + (CARD ? '-' + CARD : ''); fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const WORDS = {
  en: { title: 'Aanya & Vihaan', subtitle: 'Together with their families, request the honour of your presence at their wedding', familyName: 'The Rathore & Singh families' },
  hi: { title: 'आन्या & विहान', subtitle: 'आपको हमारे विवाह में सादर आमंत्रित करते हैं', familyName: 'राठौड़ एवं सिंह परिवार' },
  pa: { title: 'ਆਨਿਆ ਅਤੇ ਵਿਹਾਨ', subtitle: 'ਤੁਹਾਨੂੰ ਸਾਡੇ ਵਿਆਹ ਵਿੱਚ ਸਤਿਕਾਰ ਸਹਿਤ ਸੱਦਾ ਦਿੰਦੇ ਹਾਂ', familyName: 'ਰਾਠੌਰ ਅਤੇ ਸਿੰਘ ਪਰਿਵਾਰ' },
};
(async () => {
  const b = await pw[BROWSER].launch(); const rows = [];
  const shots = [['390x664', 'en', 0], ['360x640', 'en', 0], ['412x780', 'en', 0], ['390x844', 'en', 0], ['390x664', 'hi', 0], ['390x664', 'pa', 0], ['390x664', 'en', 1], ['390x664', 'en', 2]];
  for (const [size, lang, pal] of shots) {
    const [w, h] = size.split('x').map(Number);
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: BROWSER !== 'firefox', hasTouch: true });
    await ctx.route(BASE + '**', (r) => { const f = path.join(ROOT, decodeURIComponent(new URL(r.request().url()).pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' }); return r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
    await ctx.route(/fonts\.googleapis\.com|fonts\.gstatic\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await ctx.route(/js\/config\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: "window.INVITEX_CONFIG={SUPABASE_URL:'',SUPABASE_ANON_KEY:'',DEFAULT_TIMEZONE:'Asia/Kolkata'};" }));
    const p = await ctx.newPage();
    await p.goto(BASE + 'invite.html?preview=1' + (ART ? '&art=' + ART : '') + (CARD ? '&card=' + CARD : '')); await p.waitForFunction(() => !!window.IXHeritage && !!window.IXStore);
    await p.evaluate((o) => {
      const inv = IX.model.newInvitation('wedding', 'pa-royal-rajasthan');
      inv.id = 'cover'; inv.languages = ['en', 'hi', 'pa']; inv.defaultLang = o.lang; inv.paletteIndex = o.pal;
      inv.text[o.lang] = Object.assign(inv.text[o.lang] || {}, o.words);
      Object.assign(inv.events[0], { date: '2027-02-13', start: '19:00', venue: 'Rajmahal Gardens', city: 'Jaipur' });
      window.postMessage({ type: 'ix-preview', inv, opened: true, lang: o.lang }, location.origin);
    }, { lang, pal, words: WORDS[lang] });
    await p.waitForSelector('.rr-title'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(4200);
    if (CARD && !(await p.$('.rr-card-' + CARD))) throw new Error('card not shown');
    if (!ART && !CARD && !(await p.$('.rr-painted image[href*="royal-rajasthan-painted/scene"]'))) throw new Error('painted layers not shown');
    const m = await p.evaluate(() => { const r = (s) => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().bottom) : null; }; return { names: r('.rr-title'), date: r('.rr-details .ix-datebar'), month: (document.querySelector('.ix-datebig small') || {}).textContent }; });
    const file = `cover-${size}-${lang}-${pal}.png`; await p.screenshot({ path: path.join(OUT, file) });
    if (size === '390x664' && pal === 0) await p.locator(CARD ? '.rr-card' : '.rr-words').screenshot({ path: path.join(OUT, `words-${lang}.png`) });
    rows.push({ size, lang, palette: pal, namesBottom: m.names, dateBottom: m.date, namesOnFirstScreen: m.names <= h, dateOnFirstScreen: m.date <= h, month: m.month, file });
    await ctx.close();
  }
  console.table(rows); fs.writeFileSync(path.join(OUT, 'covers.json'), JSON.stringify(rows, null, 1)); await b.close();
  process.exit(rows.every((r) => r.namesOnFirstScreen) ? 0 : 1);
})();
