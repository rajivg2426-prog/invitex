/* "Send on WhatsApp" sends ONE message: the link, with the invitation card as its WhatsApp preview.
 * The Share tab makes a 1200×630 card picture, puts it online and records it on the published
 * invitation (shareCard), which functions/_middleware.js then gives WhatsApp as og:image.
 * Serve the repo (python3 -m http.server 8765) and run: node tests/share-link-card-e2e.js
 * Runs in Demo/Local mode with Production switched on in the page and the upload stubbed. */
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8765/', OUT = process.argv[2] || __dirname + '/e2e-output/share-link-card'; fs.mkdirSync(OUT, { recursive: true });
const res = []; const ok = (t, c, n = '') => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + t + (n ? ' — ' + n : '')); };
const STUB = "window.INVITEX_CONFIG={SUPABASE_URL:'',SUPABASE_ANON_KEY:'',DEFAULT_TIMEZONE:'Asia/Kolkata'};";
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route(/wa\.me/, (r) => r.fulfill({ status: 200, body: 'stub' }));
  await ctx.route(/js\/config\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
  const host = await ctx.newPage(); const errs = []; host.on('pageerror', (e) => errs.push(e.message));
  await host.goto(BASE + 'index.html'); await host.waitForFunction(() => window.H && H.store);
  const id = await host.evaluate(async () => {
    await IXSamples.create(H.store);
    const inv = (await H.store.listInvitations()).find((i) => i.category === 'wedding' && i.status === 'published') || (await H.store.listInvitations()).find((i) => i.status === 'published');
    // pretend to be Production: uploads are recorded instead of sent
    IX.isProduction = true; window.__uploads = [];
    H.store.putShareCard = async (invId, blob, v, old) => {
      const img = await createImageBitmap(blob);
      window.__uploads.push({ invId, type: blob.type, size: blob.size, w: img.width, h: img.height, v, old: old || '' });
      return 'https://x.supabase.co/storage/v1/object/public/invite-media/u/' + invId + '/share-card-' + v + '.jpg';
    };
    return inv.id;
  });
  await host.goto(BASE + `index.html#/dash/${id}/share`); await host.waitForSelector('#waAll');
  await host.waitForFunction(() => window.__uploads.length === 1, null, { timeout: 15000 }).catch(() => {});
  const up = await host.evaluate(() => window.__uploads);
  ok('card picture is put online once', up.length === 1, JSON.stringify(up));
  ok('it is a 1200×630 JPEG under 300 KB (what WhatsApp shows large)', up[0] && up[0].type === 'image/jpeg' && up[0].w === 1200 && up[0].h === 630 && up[0].size < 300000, up[0] && `${up[0].w}×${up[0].h}, ${Math.round(up[0].size / 1024)} KB`);
  await host.waitForTimeout(500);
  const saved = await host.evaluate(async (id) => { const i = await H.store.getInvitation(id); return { own: i.shareCard, pub: i.published && i.published.shareCard }; }, id);
  ok('published invitation carries the card link (what the WhatsApp preview reads)', saved.pub && /share-card-[0-9a-f]{8}\.jpg$/.test(saved.pub.url) && saved.own && saved.own.url === saved.pub.url, JSON.stringify(saved));
  ok('preview mock shows the wide card picture', await host.evaluate(() => { const i = document.getElementById('waImg'); return i.complete && i.naturalWidth === 1200 && i.naturalHeight === 630; }));
  ok('button says Send on WhatsApp, and the note explains one message with music', (await host.innerText('#waAll')) === 'Send on WhatsApp' && /one message/.test(await host.innerText('#waCardNote')) && /music/.test(await host.innerText('#waCardNote')));
  const [pop] = await Promise.all([host.waitForEvent('popup'), host.click('#waAll')]);
  await pop.waitForURL(/wa\.me/).catch(() => {});
  const u = decodeURIComponent(pop.url());
  ok('one click opens WhatsApp with the message and the RSVP link', /wa\.me\/\?text=/.test(u) && /RSVP here: https?:\/\/\S+invite\.html\?i=/.test(u), u.slice(0, 120));
  ok('the link carries the card version, so WhatsApp makes a fresh preview for a new card', u.includes('&c=' + up[0].v) && (await host.inputValue('#lnk')).endsWith('&c=' + up[0].v) && (await host.inputValue('#msgPrev')).includes('&c=' + up[0].v), u.slice(-40));
  await pop.close();
  // Visiting again with nothing changed does not upload again.
  await host.goto(BASE + `index.html#/dash/${id}/overview`); await host.waitForTimeout(300);
  await host.goto(BASE + `index.html#/dash/${id}/share`); await host.waitForSelector('#waAll'); await host.waitForTimeout(2500);
  ok('unchanged card is not uploaded again', (await host.evaluate(() => window.__uploads.length)) === 1);
  // Another language on the Share tab does not replace the main-language preview.
  await host.click('label:has([name=msgLang][value=hi])').catch(() => {}); await host.waitForTimeout(2500);
  ok('Hindi view does not replace the main preview card', (await host.evaluate(() => window.__uploads.length)) === 1);
  await host.locator('.share-grid > .card').first().screenshot({ path: OUT + '/1-share.png' });
  fs.writeFileSync(OUT + '/2-whatsapp-picture.jpg', Buffer.from(await host.evaluate(async () => { const r = await fetch(document.getElementById('waImg').src); const a = new Uint8Array(await r.arrayBuffer()); let s = ''; a.forEach((c) => (s += String.fromCharCode(c))); return btoa(s); }), 'base64'));
  ok('no page errors', !errs.length, errs.join(' | '));
  await b.close();

  /* ---- guest: music starts by itself, on a phone-like browser that needs a tap before any sound ---- */
  const g = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] });
  const WAV = Buffer.alloc(44 + 16000); WAV.write('RIFF', 0); WAV.writeUInt32LE(36 + 16000, 4); WAV.write('WAVEfmt ', 8); WAV.writeUInt32LE(16, 16); WAV.writeUInt16LE(1, 20); WAV.writeUInt16LE(1, 22); WAV.writeUInt32LE(8000, 24); WAV.writeUInt32LE(16000, 28); WAV.writeUInt16LE(2, 32); WAV.writeUInt16LE(16, 34); WAV.write('data', 36); WAV.writeUInt32LE(16000, 40);
  for (let i = 0; i < 8000; i++) WAV.writeInt16LE(Math.round(3000 * Math.sin(i / 5)), 44 + i * 2);
  for (const opening of [true, false]) {
    const gc = await g.newContext({ viewport: { width: 400, height: 800 } });
    await gc.route(/js\/config\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
    await gc.route(/song\.wav/, (r) => r.fulfill({ status: 200, contentType: 'audio/wav', body: WAV }));
    const p = await gc.newPage();
    await p.goto(BASE + 'index.html'); await p.waitForFunction(() => window.H && H.store);
    const slug = await p.evaluate(async ([opening, base]) => {
      await IXSamples.create(H.store);
      const inv = (await H.store.listInvitations()).find((i) => i.status === 'published');
      inv.media.music = base + 'song.wav'; inv.design.musicAutoplay = true; inv.design.sections.opening = opening;
      await H.store.saveInvitation(inv); await H.store.publish(inv); return inv.slug;
    }, [opening, BASE]);
    await p.goto(BASE + 'invite.html?i=' + slug); await p.waitForSelector('#musicBtn');
    const playing = () => p.evaluate(() => !!document.querySelector('#musicBtn.on'));
    const before = await playing();
    if (opening) await p.click('#openBtn'); else await p.mouse.click(200, 400);
    await p.waitForTimeout(800);
    const tag = opening ? 'with the "open" screen' : 'without the "open" screen';
    ok(`guest ${tag}: no sound before a tap (browser rule), music plays after the first tap`, !before && await playing());
    await p.click('#musicBtn'); await p.waitForTimeout(300); await p.mouse.click(200, 500); await p.waitForTimeout(300);
    ok(`guest ${tag}: switching music off with the ♪ button keeps it off`, !(await playing()));
    await gc.close();
  }
  await g.close();
  console.log(res.every(Boolean) ? 'ALL PASS' : 'SOME FAILED'); process.exit(res.every(Boolean) ? 0 : 1);
})();
