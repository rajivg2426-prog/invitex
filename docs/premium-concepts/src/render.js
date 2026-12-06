// Usage: node render.js out_dir page1.html [page2.html ...]  (renders 390x844 at 2x)
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [out, ...pages] = process.argv.slice(2);
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  for (const p of pages) {
    const [f0, q] = p.split('?'); await pg.goto('file://' + path.resolve(f0) + (q ? '?' + q : ''));
    await pg.evaluate(() => document.fonts.ready);
    await pg.waitForTimeout(250);
    const name = path.basename(f0, '.html') + (q ? '-' + q.replace(/[^a-z0-9]/gi, '') : '');
    await pg.screenshot({ path: path.join(out, name + '.png') });
    console.log('ok', name);
  }
  await b.close();
})();
