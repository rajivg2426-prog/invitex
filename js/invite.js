/* InviteX – guest invitation microsite.
 * URL params: i=<slug>  g=<personal guest token>  e=<RSVP edit token>
 *             lang=en|hi|pa  preview=1 (host live preview)  print=1 */
(function () {
  'use strict';
  const IX = window.IX, M = IX.model;
  const params = new URLSearchParams(location.search);
  const slug = (params.get('i') || '').toLowerCase();
  const isPreview = params.get('preview') === '1';
  const isPrint = params.get('print') === '1';
  const app = document.getElementById('app');
  const esc = IX.esc;

  const S = {
    store: null, inv: null, guest: null, lang: 'en', password: '', guestToken: params.get('g') || '',
    editToken: params.get('e') || '', existing: null, opened: isPrint, timers: [], music: null, mediaUrls: {}, lastRsvp: null,
  };
  const t = (k, v) => window.ixT(S.lang, k, v);
  const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } };

  /* ---------------- boot ---------------- */
  async function boot() {
    try { S.store = await window.IXStore; } catch (e) { return fatal('Could not connect to the invitation service.', e.message); }
    if (isPreview) {
      window.addEventListener('message', (ev) => {
        if (ev.origin !== location.origin || !ev.data || ev.data.type !== 'ix-preview') return;
        S.inv = ev.data.inv;
        S.samples = ev.data.samples || [];
        if (ev.data.lang) S.lang = ev.data.lang;
        if (ev.data.opened !== undefined) S.opened = ev.data.opened;
        render(true);
      });
      // Editor preview controls: jump to a page of the card, zoom, and report which page is in view.
      window.addEventListener('message', (ev) => {
        if (ev.origin !== location.origin || !ev.data) return;
        if (ev.data.type === 'ix-preview-goto') {
          const el = (ev.data.ids || []).map((id) => document.getElementById('sec-' + id)).find(Boolean);
          if (ev.data.ids && ev.data.ids[0] === 'opening' && !el) window.scrollTo({ top: 0, behavior: 'smooth' });
          else if (el) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
          parent.postMessage({ type: 'ix-preview-goto-done', found: !!el || ev.data.ids[0] === 'opening' }, location.origin);
        }
        if (ev.data.type === 'ix-preview-zoom') document.documentElement.style.zoom = String(Math.min(1.6, Math.max(0.5, +ev.data.zoom || 1)));
      });
      let pageTick = 0;
      window.addEventListener('scroll', () => {
        clearTimeout(pageTick);
        pageTick = setTimeout(() => {
          const secs = [...document.querySelectorAll('main > [id^="sec-"]')];
          const line = innerHeight * 0.35;
          const cur = secs.filter((s) => s.getBoundingClientRect().top <= line).pop() || secs[0];
          if (cur) parent.postMessage({ type: 'ix-preview-page', id: cur.id.slice(4) }, location.origin);
        }, 120);
      }, { passive: true });
      parent.postMessage({ type: 'ix-preview-ready' }, location.origin);
      return;
    }
    if (!slug) return fatal('Invitation not found', 'This link is incomplete. Please ask the host to share it again.');
    await load();
  }

  async function load() {
    let res;
    try { res = await S.store.getPublic(slug, { password: S.password, guestToken: S.guestToken }); } catch (e) { return fatal('Could not load invitation', e.message); }
    if (res.status === 'not_found') {
      const local = S.store.mode === 'local';
      return fatal(t('notFound'), local
        ? 'This app is running in Demo/Local mode, so invitations exist only in the browser where they were created. Open this link in that same browser, or ask the host to set up Production mode (Supabase) so guests on other devices can view and RSVP.'
        : 'The link may be mistyped, or the invitation has been unpublished or deleted by the host.');
    }
    if (res.status === 'expired') return fatal(res.title || '', t('expired'));
    if (res.status === 'not_open') return fatal(res.title || t('notFound'), t('notOpen'));
    if (res.status === 'password_required' || res.status === 'wrong_password') return passwordGate(res.status === 'wrong_password');
    S.inv = res.invitation;
    S.guest = res.guest;
    const remembered = lsGet('ivx-rsvp-' + slug);
    if (!S.editToken && remembered && remembered.editToken) S.editToken = remembered.editToken;
    if (S.editToken) {
      try { S.existing = await S.store.getRsvpByEditToken(slug, S.editToken); } catch (e) { S.existing = null; }
      // A personal link belongs to one guest: ignore a reply saved on this phone by someone else
      if (S.existing && S.guest && S.guest.phone && IX.normPhone(S.existing.phone) !== IX.normPhone(S.guest.phone)) S.existing = null;
      if (!S.existing) S.editToken = '';
    }
    const want = params.get('lang') || lsGet('ivx-lang-' + slug);
    S.lang = (S.inv.languages || ['en']).includes(want) ? want : S.inv.defaultLang || 'en';
    // Deep link to the reply form (reminders use it): skip the opening animation and land on RSVP.
    const toRsvp = location.hash === '#rsvp' || params.get('to') === 'rsvp';
    if (toRsvp && S.inv.settings.rsvpEnabled && S.inv.design.sections.rsvp !== false) S.opened = true;
    await render(false);
    if (toRsvp) {
      const box = document.getElementById('sec-rsvp');
      if (box) {
        box.scrollIntoView({ block: 'start', behavior: 'instant' }); box.querySelector('.ix-yes, #thanks')?.focus({ preventScroll: true });
        // Fonts and pictures above the form can still change size after this (Safari often lays the page
        // out again once web fonts arrive), which would leave the guest looking at the wrong place.
        // Keep the reply form in view until the page settles, unless the guest starts scrolling themselves.
        let moved = false; const stop = () => { moved = true; };
        ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((e) => addEventListener(e, stop, { once: true, passive: true }));
        const again = () => { if (!moved && box.isConnected && Math.abs(box.getBoundingClientRect().top) > 4) box.scrollIntoView({ block: 'start', behavior: 'instant' }); };
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(again);
        addEventListener('load', again, { once: true });
        [150, 400, 900, 1600].forEach((t) => setTimeout(again, t));
      }
    }
  }

  function fatal(title, msg) {
    document.title = title || 'Invitation';
    app.innerHTML = `<main class="ix-fatal" id="main"><div class="ix-fatal-card"><div class="ix-fatal-icon" aria-hidden="true">💌</div><h1>${esc(title)}</h1><p>${esc(msg)}</p></div></main>`;
  }

  function passwordGate(wrong) {
    app.innerHTML = `<main class="ix-fatal" id="main"><form class="ix-fatal-card" id="pwForm">
      <div class="ix-fatal-icon" aria-hidden="true">🔒</div>
      <p>${esc(t('password'))}</p>
      <label class="sr-only" for="pw">Password</label>
      <input id="pw" type="password" autocomplete="off" required class="ix-input" autofocus>
      ${wrong ? `<p class="ix-error" role="alert">${esc(t('wrongPassword'))}</p>` : ''}
      <button class="ix-btn ix-btn-primary" type="submit">${esc(t('unlock'))}</button></form></main>`;
    document.getElementById('pwForm').onsubmit = (e) => { e.preventDefault(); S.password = document.getElementById('pw').value; load(); };
  }

  /* ---------------- theme ---------------- */
  let fontsLoaded = false;
  function applyTheme(inv) {
    if (!fontsLoaded) {
      const l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = IXT.FONT_URL;
      document.head.appendChild(l);
      fontsLoaded = true;
    }
    const p = M.palette(inv), d = inv.design, root = document.documentElement;
    const set = (k, v) => root.style.setProperty(k, v);
    set('--bg', p.bg); set('--bg2', p.bg2); set('--surface', p.surface); set('--text', p.text); set('--muted', p.muted);
    set('--accent', p.accent); set('--accent2', p.accent2); set('--gold', p.gold || p.accent); set('--on-accent', p.onAccent || '#fff');
    // InviteX 4.0: text-only accent shades that read at 4.5:1 (artwork keeps the original colours)
    if (window.IXDS) Object.entries(IXDS.tokens(p)).forEach(([k, v]) => set(k, v));
    set('--f-script', IXT.fontStack(d.fonts.script, 'script')); set('--f-head', IXT.fontStack(d.fonts.head, 'head')); set('--f-body', IXT.fontStack(d.fonts.body, 'body'));
    set('--scale', d.fontScale || 1);
    set('--gap', { compact: '2.2rem', comfortable: '3.4rem', airy: '4.8rem' }[d.spacing] || '3.4rem');
    const b = document.body;
    b.className = ['ix-guest', 'layout-' + (inv.layout || 'portrait'), 'border-' + (d.border || 'thin'), 'anim-' + (d.animation || 'gentle'), 'shape-' + (d.photoShape || 'rounded'), 'motif-' + IXT.THEMES[inv.theme]?.motif, isPreview ? 'is-preview' : '', isPrint ? 'is-print' : '', 'lang-' + S.lang].concat(window.IXMotion ? IXMotion.bodyClasses(inv.theme) : []).concat(window.IXV4 && IXV4.active(inv) ? ['v4-design', 'v4-d-' + inv.theme] : []).join(' ');
    document.querySelector('meta[name=theme-color]').setAttribute('content', p.bg);
    document.documentElement.lang = S.lang;
  }

  async function resolveAll(inv) {
    const refs = M.mediaRefs(inv);
    await Promise.all(refs.map(async (r) => { if (!(r in S.mediaUrls)) S.mediaUrls[r] = r === 'none' ? '' : await S.store.resolveMedia(r).catch(() => ''); }));
  }
  const url = (ref) => (ref ? S.mediaUrls[ref] || '' : '');

  /* ---------------- render ---------------- */
  /* Click-to-type on the card (editor preview only). Plain lines become editable in
   * place; every change is sent to the editor, which saves it without re-drawing the
   * preview, so the cursor stays where the host is typing. The rich main message is
   * edited in the editor's own box instead (a click jumps there). */
  function wireInlineEdit() {
    const ce = (() => { const d = document.createElement('div'); d.contentEditable = 'plaintext-only'; return d.contentEditable === 'plaintext-only' ? 'plaintext-only' : 'true'; })();
    document.querySelectorAll('[data-edit]').forEach((el) => {
      const key = el.dataset.edit;
      el.title = 'Click to edit';
      if (el.dataset.editRich) { el.onclick = () => parent.postMessage({ type: 'ix-edit-focus', key, lang: S.lang }, location.origin); return; }
      el.contentEditable = ce;
      el.spellcheck = true;
      if (!el.textContent.trim()) el.dataset.empty = '1';
      // sample words shown before the host types their own: clear them on the first click
      if ((S.samples || []).includes(key)) { el.dataset.sample = '1'; el.addEventListener('focus', () => { if (el.dataset.sample) { el.textContent = ''; el.dataset.empty = '1'; delete el.dataset.sample; } }); }
      el.addEventListener('focus', () => parent.postMessage({ type: 'ix-edit-focus', key, lang: S.lang, inline: true }, location.origin));
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && ['title', 'subtitle', 'familyName', 'hostName'].includes(key)) { e.preventDefault(); el.blur(); } });
      el.addEventListener('input', () => {
        const value = el.innerText.replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').replace(/\n$/, '');
        el.dataset.empty = value.trim() ? '' : '1';
        if (S.inv.text && S.inv.text[S.lang]) S.inv.text[S.lang][key] = value;
        parent.postMessage({ type: 'ix-edit', key, lang: S.lang, value }, location.origin);
      });
    });
  }

  async function render(keepScroll) {
    const inv = S.inv;
    // No music chosen (e.g. published before the sample library existed): play the occasion's
    // sample track. A host who turned music off has 'none' saved, which stays silent.
    if (inv.media && !inv.media.music && window.IXLibrary && IXLibrary.defaultMusic) inv.media.music = IXLibrary.defaultMusic(inv.category);
    const scrollY = window.scrollY;
    await resolveAll(inv);
    applyTheme(inv);
    S.timers.forEach(clearInterval); S.timers = [];
    const title = M.txt(inv, S.lang, 'title') || 'Invitation';
    document.title = title;
    const pal = M.palette(inv);
    const motif = IXT.motif(IXT.THEMES[inv.theme]?.motif || 'minimal', pal);
    const order = inv.design.sectionOrder.filter((id) => inv.design.sections[id]);
    // Calligraphy Studio designs replace the opening section with the drawn card
    S.callig = window.IXC && inv.calligraphy && inv.calligraphy.active !== false ? await IXC.render(inv, { lang: S.lang, uid: 'ixg' }).catch((e) => { console.error(e); return null; }) : null;
    const ctx = { inv, motif, pal, title };
    const html = order.map((id) => (SECTIONS[id] ? SECTIONS[id](ctx) : '')).filter(Boolean).join('');
    const bg = url(inv.media.background);
    // "full" (default): the uploaded background IS the card's background; "soft": faint texture.
    document.body.classList.toggle('bg-full', !!bg && inv.design.bgMode !== 'soft');
    document.documentElement.style.setProperty('--bgimg', bg ? `url("${bg.replace(/["\\]/g, '')}")` : 'none');
    app.innerHTML = `
      ${topBar(inv)}
      ${bg ? `<div class="ix-bgimg ${inv.design.bgMode === 'soft' ? '' : 'full'}" style="background-image:url('${esc(bg)}')" aria-hidden="true"></div>` : ''}
      ${motif.top ? `<div class="ix-toran" aria-hidden="true">${motif.top}</div>` : ''}
      <main id="main" class="ix-page ${S.opened ? 'opened' : ''}">${updatedBanner(inv)}${html}
        <footer class="ix-foot">${S.store && S.store.mode === 'local' && !isPreview ? `<p class="ix-demo">${esc(t('demoNote'))}</p>` : ''}<p>Made with InviteX</p></footer>
      </main>
      ${rsvpFab(inv)}
      ${S.opened || !inv.design.sections.opening || isPrint ? '' : openerOverlay(inv)}
      <div class="ix-lightbox" id="lightbox" hidden role="dialog" aria-modal="true" aria-label="Photo viewer"></div>`;
    wire(ctx);
    if (window.IXV4 && IXV4.active(inv)) IXV4.warm(inv.theme);
    // Premium designs: a light ambient layer (petals, sparkles, snow…) behind the card.
    if (window.IXMotion) {
      const key = [inv.theme, inv.paletteIndex, inv.design.animation, isPrint, !!(window.IXV4 && IXV4.active(inv))].join('|');
      if (S.ambKey !== key) { S.ambKey = key; if (S.ambStop) S.ambStop(); S.ambStop = IXMotion.ambient(document.body, inv.theme, pal, { off: isPrint || inv.design.animation === 'none' || !!(window.IXV4 && IXV4.active(inv)) }); }
    }
    // InviteX 4.0: decorative loops stop after 8 s, or once the guest scrolls past the opening screen
    if (window.IXDS && !isPrint) IXDS.calm();
    if (keepScroll) window.scrollTo(0, scrollY);
    if (isPrint) setTimeout(() => window.print(), 900);
  }

  /* "Updated" notice after the host republishes with changes. The note is the host's own
   * words; without one, a general line asks guests to check the details again. A guest can
   * close it, and it stays closed on this phone until the next update. */
  function updatedBanner(inv) {
    const u = inv.lastUpdate;
    if (!u || !u.at || isPrint || isPreview) return '';
    if (lsGet('ivx-upd-' + slug) === u.at) return '';
    const day = new Date(u.at);
    const date = isNaN(day) ? '' : IX.fmtDate(day, inv.timezone, S.lang, { day: 'numeric', month: 'long', timeZone: inv.timezone || 'Asia/Kolkata' });
    return `<div class="ix-updated" id="ixUpdated" role="status">
      <p><b>${esc(t('updatedOn', { date }))}</b><br>${esc(u.note || t('updatedGeneric'))}</p>
      <button type="button" class="ix-updated-x" id="ixUpdatedX" aria-label="${esc(t('close'))}">×</button></div>`;
  }

  function topBar(inv) {
    const langs = inv.languages || ['en'];
    const hasMusic = !!url(inv.media.music);
    if (isPrint) return '';
    return `<div class="ix-topbar">
      ${langs.length > 1 ? `<div class="ix-langs" role="group" aria-label="Language">${langs.map((l) => `<button type="button" class="ix-lang ${l === S.lang ? 'on' : ''}" data-lang="${l}" aria-pressed="${l === S.lang}" lang="${l}">${esc(window.IX_LANGS[l] || l)}</button>`).join('')}</div>` : '<span></span>'}
      ${hasMusic ? `<button type="button" class="ix-music" id="musicBtn" aria-pressed="false" aria-label="${esc(t('music'))}: play"><span class="ix-eq" aria-hidden="true"><i></i><i></i><i></i></span><span class="ix-music-ic" aria-hidden="true">♪</span></button>` : ''}
    </div>`;
  }

  // A small "Reply" button that floats at the bottom on phones until the guest
  // reaches the RSVP section or has replied. It is a plain link to the section.
  function rsvpFab(inv) {
    if (isPreview || isPrint || !shown(inv, 'rsvp') || !inv.settings.rsvpEnabled) return '';
    return `<a class="ix-fab" id="rsvpFab" href="#sec-rsvp" hidden>${ICON.check}<span>${esc(t('rsvpNow'))}</span></a>`;
  }
  function wireFab() {
    const fab = document.getElementById('rsvpFab'), hero = document.getElementById('sec-opening'), box = document.getElementById('sec-rsvp');
    if (!fab || !box || !('IntersectionObserver' in window)) return;
    const vis = { hero: !!hero, box: false };
    const sync = () => { fab.hidden = !!(S.existing || S.lastRsvp) || vis.hero || vis.box || !S.opened && !!document.getElementById('opener'); };
    const io = new IntersectionObserver((ents) => { ents.forEach((en) => { vis[en.target === box ? 'box' : 'hero'] = en.isIntersecting; }); sync(); }, { threshold: 0.05 });
    if (hero) io.observe(hero);
    io.observe(box);
    S.fabSync = sync;
    fab.onclick = (e) => { e.preventDefault(); box.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); setTimeout(() => box.querySelector('.ix-yes, #changeBtn')?.focus({ preventScroll: true }), 500); };
  }

  // What the guest sees before tapping Open: names, the date and the place (audit 8 Dec 2026, item 4).
  function closedFacts(inv) {
    const ev = firstEvent(inv), tz = inv.timezone;
    const names = M.txt(inv, S.lang, 'title') || '';
    const when = ev && ev.date ? IX.fmtDate(ev.date, tz, S.lang, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: tz || 'Asia/Kolkata' }) : '';
    const place = ev ? [ev.venue, ev.city].filter(Boolean).join(', ') : '';
    return { names, when, place };
  }
  const closedFactsHTML = (f) => `${f.names ? `<p class="ix-op-names">${esc(f.names)}</p>` : ''}${f.when || f.place ? `<p class="ix-op-facts">${f.when ? `<span>${esc(f.when)}</span>` : ''}${f.place ? `<span>${esc(f.place)}</span>` : ''}</p>` : ''}`;
  function openerOverlay(inv) {
    const th = IXT.THEMES[inv.theme] || {};
    const greet = S.guest ? `<p class="ix-op-greet">${esc(t('dear'))} ${esc(S.guest.name)},</p>` : '';
    const facts = closedFacts(inv);
    if (window.IXV4 && IXV4.active(inv)) {
      return IXV4.openerHTML(inv.theme, { palette: M.palette(inv), lang: S.lang, kicker: M.txt(inv, S.lang, 'familyName'), facts: closedFactsHTML(facts), greet, openLabel: t('openInvite'), hint: t('tapToOpen'), photo: url(inv.media.cover) });
    }
    // Premium animated designs: the Motion Engine draws the design's own opening scene.
    if (window.IXMotion && IXMotion.isPremium(inv.theme)) {
      return IXMotion.openerHTML(inv.theme, { palette: M.palette(inv), title: M.txt(inv, S.lang, 'title') || 'Invitation', kicker: M.txt(inv, S.lang, 'familyName'), facts: closedFactsHTML(facts), greet, openLabel: t('openInvite'), hint: t('tapToOpen'), ambient: inv.design.animation !== 'none' });
    }
    return `<div class="ix-opener op-${th.opener || 'fade'}" id="opener">
      <div class="ix-op-left" aria-hidden="true"></div><div class="ix-op-right" aria-hidden="true"></div>
      <div class="ix-op-center">
        ${greet}
        ${th.opener === 'envelope' ? `<div class="ix-motion-envelope" aria-hidden="true"><div class="ix-motion-letter">${esc(M.txt(inv, S.lang, 'title') || 'Invitation')}</div><div class="ix-motion-pocket"></div><div class="ix-motion-flap"></div></div>` : ''}
        <div class="ix-seal" aria-hidden="true">${esc((M.txt(inv, S.lang, 'title') || 'I').trim().charAt(0))}</div>
        ${closedFactsHTML(facts)}
        <button type="button" class="ix-btn ix-btn-primary ix-op-btn" id="openBtn">${esc(t('openInvite'))}</button>
        <p class="ix-op-hint">${esc(t('tapToOpen'))}</p>
      </div></div>`;
  }

  // Fine line icons drawn in the card's accent colour (instead of emoji), so the
  // calendar and directions links look like part of the invitation.
  const ICON = {
    cal: '<svg class="ix-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="12" cy="15" r="1.3" class="f"/></svg>',
    pin: '<svg class="ix-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21z"/><circle cx="12" cy="9.8" r="2.4"/></svg>',
    down: '<svg class="ix-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>',
    phone: '<svg class="ix-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3.5h2.6l1.3 4.2-1.9 1.4a11 11 0 0 0 6.3 6.3l1.4-1.9 4.2 1.3v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z"/></svg>',
    chat: '<svg class="ix-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19.5l1.3-3.8A8 8 0 1 1 8.6 19z"/></svg>',
    mobile: '<svg class="ix-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2.2"/><path d="M11 17.5h2"/></svg>',
    check: '<svg class="ix-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    yes: '<svg class="ix-ic ix-ic-lg" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20"/><path d="M15 24.5l6.5 6.5L34 18"/></svg>',
    no: '<svg class="ix-ic ix-ic-lg" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20"/><path d="M17 27c2 2.4 4.4 3.5 7 3.5s5-1.1 7-3.5M18 19.5h.01M30 19.5h.01"/></svg>',
    maybe: '<svg class="ix-ic ix-ic-lg" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20"/><path d="M24 13v11l7 4.5"/></svg>',
  };
  // In the editor's preview, lines of text are tagged so the host can click and type on the card itself.
  const ed = (key) => (isPreview ? ` data-edit="${key}"` : '');
  const firstEvent = (inv) => (inv.events || []).find((e) => e.id === inv.mainEventId && e.date) || (inv.events || []).filter((e) => e.date).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))[0];
  const deco = (ctx) => (ctx.inv.design.decorations && ctx.motif.corner ? `<div class="ix-corner tl" aria-hidden="true">${ctx.motif.corner}</div><div class="ix-corner tr" aria-hidden="true">${ctx.motif.corner}</div>` : '');
  const decoB = (ctx) => (ctx.inv.design.decorations && ctx.motif.corner ? `<div class="ix-corner bl" aria-hidden="true">${ctx.motif.corner}</div><div class="ix-corner br" aria-hidden="true">${ctx.motif.corner}</div>` : '');
  const divider = (ctx) => `<div class="ix-divider" aria-hidden="true">${ctx.motif.divider}</div>`;
  // A sample-library video is a silent moving background: it loops on its own with the title and first date on top.
  function libVideo(ctx, v) {
    const lib = window.IXLibrary && IXLibrary.find(ctx.inv.media.video);
    if (!lib) return '';
    const inv = ctx.inv, ev = firstEvent(inv);
    const date = ev ? IX.fmtDate(ev.date, inv.timezone, S.lang) : '';
    return `<div class="ix-video ix-video-lib"><video autoplay muted loop playsinline preload="metadata" poster="${esc(lib.poster)}" src="${esc(v)}" aria-hidden="true"></video>
      <div class="ix-video-over"><p class="ix-vo-title">${esc(M.txt(inv, S.lang, 'title') || '')}</p>${date ? `<p class="ix-vo-date">${esc(date)}</p>` : ''}</div></div>`;
  }
  const sec = (id, inner, cls = '') => `<section class="ix-sec ix-sec-${id} reveal ${cls}" id="sec-${id}" aria-labelledby="h-${id}">${inner}</section>`;
  const h2 = (id, text) => `<h2 class="ix-h2" id="h-${id}">${esc(text)}</h2>`;

  const shown = (inv, id) => !!inv.design.sections[id] && inv.design.sectionOrder.includes(id);
  // The welcome line and the main invitation said the same thing twice, one after the other.
  // When both are on and filled in, the welcome line becomes the opening line of the Invitation card.
  // A ready-made picture card may already print the welcome line on the opening screen.
  const welcomeInHero = (inv) => !!(inv.design.market && inv.design.market.image
    && (inv.design.market.zones || []).some((z) => z.key === 'message'));
  const mergedWelcome = (inv) => !welcomeInHero(inv) && shown(inv, 'welcome') && shown(inv, 'message')
    && !!M.txt(inv, S.lang, 'welcome') && !!M.txt(inv, S.lang, 'message');
  // The first section below the opening screen (what the scroll arrow points to)
  const firstSec = (inv) => inv.design.sectionOrder.find((x) => x !== 'opening' && inv.design.sections[x]
    && !(x === 'welcome' && (mergedWelcome(inv) || welcomeInHero(inv)))) || 'rsvp';
  const schedEvents = (inv) => (inv.events || []).filter((e) => e.name || e.date);
  const venueEvent = (inv) => firstEvent(inv) || (inv.events || [])[0];
  // "Save the date" and "Get directions" appear once on the card. With a single
  // event they sit in the Venue section as big buttons; with several events each
  // event in the Schedule keeps its own links, and the Venue section just shows
  // the address. If one of the two sections is switched off, the other has them.
  const venueHasButtons = (inv) => {
    const ev = venueEvent(inv);
    if (!shown(inv, 'venue') || !ev || !(ev.venue || ev.address)) return false;
    const evs = schedEvents(inv);
    return !shown(inv, 'schedule') || !evs.length || (evs.length === 1 && evs[0] === ev);
  };

  /* Quick actions right under the names, date and venue (audit item 3): Reply, Directions and
   * Contact the host, so no guest has to scroll 4 to 8 screens for them. Contact opens a small
   * menu with Call and WhatsApp. Each button only shows when it has somewhere to go. */
  function quickActions(inv) {
    if (isPrint) return '';
    const ev = venueEvent(inv), c = inv.contact || {};
    const reply = inv.settings.rsvpEnabled && shown(inv, 'rsvp');
    const dir = ev && (ev.venue || ev.address || ev.mapUrl);
    const tel = IX.normPhone(c.phone || '');
    const items = [];
    if (reply) items.push(`<a class="ix-qa ix-qa-reply" href="#sec-rsvp" data-qa="reply">${ICON.check}<span>${esc(t('rsvpNow'))}</span></a>`);
    if (dir) items.push(`<a class="ix-qa" target="_blank" rel="noopener" href="${isPreview ? '#' : esc(IX.mapsDirectionsUrl(ev))}" data-qa="directions">${ICON.pin}<span>${esc(t('qaDirections'))}</span></a>`);
    if (tel) items.push(`<details class="ix-qa-menu" data-qa="contact"><summary class="ix-qa">${ICON.phone}<span>${esc(t('qaContact'))}</span></summary>
      <div class="ix-qa-pop" role="group" aria-label="${esc(t('qaContact'))}${c.name ? ': ' + esc(c.name) : ''}">${c.name ? `<p class="ix-small">${esc(c.name)}</p>` : ''}
        <a class="ix-chip" href="tel:+${esc(tel)}">${ICON.phone}${esc(t('call'))}</a><a class="ix-chip" target="_blank" rel="noopener" href="${esc(IX.whatsappUrl('', c.phone))}">${ICON.chat}WhatsApp</a></div></details>`);
    return items.length ? `<nav class="ix-quick n${items.length}" aria-label="${esc(t('qaLabel'))}">${items.join('')}</nav>` : '';
  }
  // Adds the quick actions to the end of an opening section drawn by a design module (picture cards, calligraphy).
  const withQuick = (html, inv) => html.replace(/(<a [^>]*class="ix-scroll"[\s\S]*?<\/a>)?\s*<\/section>\s*$/, (m, arrow) => `${quickActions(inv)}${arrow || ''}</section>`);

  const v4Date = (ev, tz) => {
    const d = IX.zonedToUtc(ev.date, ev.start || '12:00', tz);
    const f = (kind) => (IX.dateBit ? IX.dateBit(d, S.lang, tz, kind) : new Intl.DateTimeFormat(IX.locale(S.lang), { [kind]: kind === 'month' ? 'long' : kind === 'weekday' ? 'long' : 'numeric', timeZone: tz }).format(d));
    return `<span class="v4-wd">${esc(f('weekday'))}</span><span class="v4-dm"><b>${esc(f('day'))}</b> ${esc(f('month'))} ${esc(f('year'))}</span>${ev.start ? `<span class="v4-tm">${esc(IX.fmtTime(ev.date, ev.start, tz, S.lang))}</span>` : ''}`;
  };
  /* One calendar control instead of three links per event (audit item 7): "Add to calendar"
   * opens Google Calendar for each event, and one phone/Apple/Outlook file with every event. */
  function calendarMenu(inv, evs, link) {
    if (isPrint || !evs.length) return '';
    const g = evs.map((ev) => `<a class="ix-chip" target="_blank" rel="noopener" href="${esc(IX.googleCalendarUrl(inv, ev, link))}">${esc(t('googleCal'))}${evs.length > 1 ? ' · ' + esc(ev.name || IX.fmtDate(ev.date, inv.timezone, S.lang)) : ''}</a>`).join('');
    return `<details class="ix-calmenu"><summary class="ix-btn ix-btn-ghost" id="gcalBtn">${ICON.cal}${esc(t('addCalendar'))}${evs.length > 1 ? ` · ${evs.length}` : ''}</summary>
      <div class="ix-calmenu-pop"><button type="button" class="ix-chip" data-ics="${evs.length > 1 ? 'all' : esc(evs[0].id)}">${ICON.down}${esc(t('icsFile'))}${evs.length > 1 ? ` · ${esc(t('allEvents'))}` : ''}</button>${g}</div></details>`;
  }
  const SECTIONS = {
    opening(ctx) {
      const { inv, motif } = ctx;
      const ev = firstEvent(inv);
      const tz = inv.timezone;
      const sub = M.txt(inv, S.lang, 'subtitle');
      const host = M.txt(inv, S.lang, 'familyName');
      const cover = url(inv.media.cover);
      const logo = url(inv.media.logo);
      const dateBlock = ev ? (() => {
        const d = IX.zonedToUtc(ev.date, ev.start || '12:00', tz);
        const f = (kind) => IX.dateBit(d, S.lang, tz, kind);
        return `<div class="ix-datebar"><span>${esc(f('weekday'))}</span><span class="ix-datebig"><small>${esc(f('month'))}</small><b>${esc(f('day'))}</b><small>${esc(f('year'))}</small></span><span>${esc(ev.start ? IX.fmtTime(ev.date, ev.start, tz, S.lang) : '')}</span></div>`;
      })() : '';
      const mk = inv.design && inv.design.market && inv.design.market.image ? inv.design.market : null;
      if (mk) return withQuick(marketCard(ctx, mk, ev), inv);
      if (S.callig) return withQuick(`<section class="ix-hero ix-callig" id="sec-opening" aria-label="${esc(ctx.title)}"><div class="ix-callig-card">${S.callig.svg}</div>${isPrint ? '' : `<a href="#sec-${firstSec(inv)}" class="ix-scroll" aria-label="Scroll down"><span aria-hidden="true">⌄</span></a>`}</section>`, inv);
      // Premium artistic templates (InviteX 3.2): layered illustrated scene, words stay editable text
      if (window.IXHeritage && IXHeritage.is(inv.theme)) {
        return IXHeritage.heroHTML({
          themeId: inv.theme, palette: ctx.pal, lang: S.lang, photo: cover, card: (inv.design && inv.design.card) || undefined,
          title: isPreview ? M.txt(inv, S.lang, 'title') : ctx.title, edTitle: ed('title'),
          line: M.txt(inv, S.lang, 'coupleLine'), edLine: ed('coupleLine'),
          sub, edSub: isPreview ? ed('subtitle') : '',
          greet: S.guest ? `<p class="ix-greet">${esc(t('dear'))} ${esc(S.guest.name)},</p>` : '',
          details: `${host || isPreview ? `<p class="ix-kicker"${ed('familyName')}>${esc(host)}</p>` : ''}${dateBlock}
            ${ev && ev.venue ? `<p class="ix-hero-venue">${esc(ev.venue)}${ev.city ? `<br><small>${esc(ev.city)}</small>` : ''}</p>` : ''}
            ${url(inv.media.voice) && !isPrint ? `<button type="button" class="ix-btn ix-btn-ghost ix-voice-btn" data-voice>▶ ${esc(t('playVoice'))}</button>` : ''}
            ${quickActions(inv)}`,
          scroll: isPrint ? '' : `<a href="#sec-${firstSec(inv)}" class="ix-scroll" aria-label="Scroll down"><span aria-hidden="true">⌄</span></a>`,
        });
      }
      // InviteX 4.0 painted templates (js/motion/v4.js): text-free artwork layers, all words live text
      if (window.IXV4 && IXV4.active(inv)) {
        return IXV4.heroHTML({
          themeId: inv.theme, palette: ctx.pal, lang: S.lang, photo: cover,
          title: isPreview ? M.txt(inv, S.lang, 'title') : ctx.title, edTitle: ed('title'),
          kicker: host, edKicker: ed('familyName'), sub, edSub: ed('subtitle'), preview: isPreview,
          greet: S.guest ? `<p class="ix-greet">${esc(t('dear'))} ${esc(S.guest.name)},</p>` : '',
          date: ev ? v4Date(ev, tz) : '', venue: ev && ev.venue ? `${esc(ev.venue)}${ev.city ? `<small>${esc(ev.city)}</small>` : ''}` : '',
          after: `${url(inv.media.voice) && !isPrint ? `<button type="button" class="ix-btn ix-btn-ghost ix-voice-btn" data-voice>▶ ${esc(t('playVoice'))}</button>` : ''}${quickActions(inv)}`,
          scroll: isPrint ? '' : `<a href="#sec-${firstSec(inv)}" class="ix-scroll" aria-label="Scroll down"><span aria-hidden="true">⌄</span></a>`,
        });
      }
      // Cartoon Couple designs: the animated scene with the couple and the names in big letters
      if (window.IXCaricature && IXCaricature.is(inv.theme)) {
        const cp = inv.design.couple || {};
        return IXCaricature.heroHTML({
          themeId: inv.theme, palette: ctx.pal, lang: S.lang, couple: cp,
          photo: cp.look === 'own' ? url(inv.media.couple) : '',
          title: isPreview ? M.txt(inv, S.lang, 'title') : ctx.title, edTitle: ed('title'),
          line: M.txt(inv, S.lang, 'coupleLine'), edLine: ed('coupleLine'),
          sub, edSub: ed('subtitle'),
          greet: S.guest ? `<p class="ix-greet">${esc(t('dear'))} ${esc(S.guest.name)},</p>` : '',
          details: `${host || isPreview ? `<p class="ix-kicker"${ed('familyName')}>${esc(host)}</p>` : ''}${dateBlock}
            ${ev && ev.venue ? `<p class="ix-hero-venue">${esc(ev.venue)}${ev.city ? `<br><small>${esc(ev.city)}</small>` : ''}</p>` : ''}
            ${url(inv.media.voice) && !isPrint ? `<button type="button" class="ix-btn ix-btn-ghost ix-voice-btn" data-voice>▶ ${esc(t('playVoice'))}</button>` : ''}
            ${quickActions(inv)}`,
          scroll: isPrint ? '' : `<a href="#sec-${firstSec(inv)}" class="ix-scroll" aria-label="Scroll down"><span aria-hidden="true">⌄</span></a>`,
        });
      }
      return `<section class="ix-hero" id="sec-opening" aria-label="${esc(ctx.title)}">
        ${deco(ctx)}
        ${motif.hero && !cover ? `<div class="ix-hero-art" aria-hidden="true">${motif.hero}</div>` : ''}
        ${cover ? `<div class="ix-hero-photo"><img src="${esc(cover)}" alt="" loading="eager" fetchpriority="high" decoding="async" data-fb="parent"></div>` : ''}
        <div class="ix-hero-text">
          ${logo ? `<div class="ix-logo-wrap"><img class="ix-logo" src="${esc(logo)}" alt="" data-fb="self"></div>` : ''}
          ${S.guest ? `<p class="ix-greet">${esc(t('dear'))} ${esc(S.guest.name)},</p>` : ''}
          ${host || isPreview ? `<p class="ix-kicker"${ed('familyName')}>${esc(host)}</p>` : ''}
          <h1 class="ix-title"${ed('title')}>${esc(isPreview ? M.txt(inv, S.lang, 'title') : ctx.title)}</h1>
          ${sub || isPreview ? `<p class="ix-sub"${ed('subtitle')}>${esc(sub)}</p>` : ''}
          ${dateBlock}
          ${ev && ev.venue ? `<p class="ix-hero-venue">${esc(ev.venue)}${ev.city ? `<br><small>${esc(ev.city)}</small>` : ''}</p>` : ''}
          ${url(inv.media.voice) && !isPrint ? `<button type="button" class="ix-btn ix-btn-ghost ix-voice-btn" data-voice>▶ ${esc(t('playVoice'))}</button>` : ''}
          ${quickActions(inv)}
        </div>
        ${decoB(ctx)}
        ${isPrint ? '' : `<a href="#sec-${firstSec(inv)}" class="ix-scroll" aria-label="Scroll down"><span aria-hidden="true">⌄</span></a>`}
      </section>`;
    },
    welcome(ctx) {
      const w = M.txt(ctx.inv, S.lang, 'welcome');
      if (!w || mergedWelcome(ctx.inv) || welcomeInHero(ctx.inv)) return '';
      return sec('welcome', `${h2('welcome', t('welcome'))}${divider(ctx)}<p class="ix-lead"${ed('welcome')}>${IX.nl2br(w)}</p>`);
    },
    hosts(ctx) {
      const { inv } = ctx;
      const list = (inv.hostsList || []).filter((h) => url(h.ref) || h.name);
      const hn = M.txt(inv, S.lang, 'hostName'), fam = M.txt(inv, S.lang, 'familyName');
      if (!list.length && !hn) return '';
      return sec('hosts', `${h2('hosts', t('hosts'))}${divider(ctx)}
        ${list.length ? `<div class="ix-people n${Math.min(list.length, 4)}">${list.map((h) => `<figure class="ix-person">${url(h.ref) ? `<div class="ix-photo"><img src="${esc(url(h.ref))}" alt="${esc(h.name || '')}" loading="lazy" data-fb="missing"></div>` : `<div class="ix-photo missing" aria-hidden="true"></div>`}<figcaption><b>${esc(h.name || '')}</b>${h.role ? `<span>${esc(h.role)}</span>` : ''}</figcaption></figure>`).join('')}</div>` : ''}
        ${hn ? `<p class="ix-hostname"${ed('hostName')}>${esc(hn)}</p>` : ''}${fam ? `<p class="ix-muted">${esc(fam)}</p>` : ''}`);
    },
    message(ctx) {
      const m = M.txt(ctx.inv, S.lang, 'message');
      if (!m) return '';
      const w = mergedWelcome(ctx.inv) ? M.txt(ctx.inv, S.lang, 'welcome') : '';
      return sec('message', `${h2('message', t('invitation'))}${divider(ctx)}${w ? `<p class="ix-lead ix-welcome-line"${ed('welcome')}>${IX.nl2br(w)}</p>` : ''}<div class="ix-rich"${isPreview ? ' data-edit="message" data-edit-rich="1"' : ''}>${IX.sanitizeHTML(m)}</div>`, 'ix-card');
    },
    countdown(ctx) {
      const ev = firstEvent(ctx.inv);
      if (!ev) return '';
      const tz = ctx.inv.timezone;
      return sec('countdown', `${h2('countdown', t('countdown'))}
        <p class="ix-bigdate">${esc(IX.fmtDate(ev.date, tz, S.lang))}</p>
        ${ev.start ? `<p class="ix-muted">${esc(IX.fmtTime(ev.date, ev.start, tz, S.lang))}${ev.end ? ' – ' + esc(IX.fmtTime(ev.endDate || ev.date, ev.end, tz, S.lang)) : ''} · ${esc(IX.tzLabel(tz, IX.zonedToUtc(ev.date, ev.start, tz)))}</p>` : ''}
        <div class="ix-countdown" data-target="${IX.zonedToUtc(ev.date, ev.start || '00:00', tz).getTime()}" role="timer" aria-live="off">
          ${['days', 'hours', 'minutes', 'seconds'].map((k) => `<div><b data-k="${k}">00</b><span>${esc(t(k))}</span></div>`).join('')}
        </div>`);
    },
    schedule(ctx) {
      const { inv } = ctx;
      const evs = schedEvents(inv);
      if (!evs.length) return '';
      const tz = inv.timezone, vtz = IX.viewerTz();
      const noLinks = isPrint || venueHasButtons(inv);
      const link = isPreview ? '' : location.href.split('#')[0];
      return sec('schedule', `${h2('schedule', t('schedule'))}${divider(ctx)}
        <ol class="ix-events">${evs.map((ev, i) => {
          // Only show "your local time" when it really differs (browsers may name India's zone Asia/Calcutta).
          const lf = (z) => new Intl.DateTimeFormat(IX.locale(S.lang), { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZone: z }).format(IX.zonedToUtc(ev.date, ev.start, tz));
          const local = ev.date && ev.start && vtz !== tz && lf(vtz) !== lf(tz) ? lf(vtz) : '';
          return `<li class="ix-event">
            <div class="ix-event-dot" aria-hidden="true">${i + 1}</div>
            <div class="ix-event-body">
              <h3>${esc(ev.name || t('invitation'))}</h3>
              ${ev.date ? `<p class="ix-when"><b>${esc(IX.fmtDate(ev.date, tz, S.lang, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: tz }))}</b>${ev.start ? ` · ${esc(IX.fmtTime(ev.date, ev.start, tz, S.lang))}${ev.end ? ' – ' + esc(IX.fmtTime(ev.endDate || ev.date, ev.end, tz, S.lang)) : ''}` : ''}</p>` : ''}
              ${local ? `<p class="ix-small">${esc(t('yourTime'))}: ${esc(local)} (${esc(IX.tzLabel(vtz))})</p>` : ''}
              ${ev.venue || ev.address ? `<p class="ix-where">${ICON.pin}${esc(IX.venueText(ev))}</p>` : ''}
              ${ev.dressCode ? `<p class="ix-small">${esc(t('dressCode'))}: ${esc(ev.dressCode)}</p>` : ''}
              ${ev.notes ? `<p class="ix-small">${esc(ev.notes)}</p>` : ''}
              ${noLinks || !(ev.venue || ev.address || ev.mapUrl) ? '' : `<div class="ix-evlinks">
                <a class="ix-link" target="_blank" rel="noopener" href="${esc(IX.mapsDirectionsUrl(ev))}">${ICON.pin}<span>${esc(t('directions'))}</span></a>
              </div>`}
            </div></li>`;
        }).join('')}</ol>
        ${noLinks ? '' : calendarMenu(inv, evs.filter((e) => e.date), link)}`);
    },
    venue(ctx) {
      const { inv } = ctx;
      const ev = venueEvent(inv);
      if (!ev || !(ev.venue || ev.address)) return '';
      const addr = IX.addressText(ev, ' – ');
      return sec('venue', `${h2('venue', t('venue'))}${divider(ctx)}
        ${ev.venue ? `<p class="ix-venue-name">${esc(ev.venue)}</p>` : ''}
        ${addr ? `<p class="ix-muted">${esc(addr)}</p>` : ''}
        ${isPrint || !venueHasButtons(inv) ? '' : `<div class="ix-actions center"><a class="ix-btn ix-btn-primary" id="directionsBtn" target="_blank" rel="noopener" href="${esc(IX.mapsDirectionsUrl(ev))}">${ICON.pin}${esc(t('directions'))}</a></div>
        ${ev.date ? calendarMenu(inv, [ev], isPreview ? '' : location.href.split('#')[0]) : ''}`}`, 'ix-card');
    },
    highlights(ctx) {
      const list = (ctx.inv.highlights || []).filter((h) => h.title);
      if (!list.length) return '';
      return sec('highlights', `${h2('highlights', ctx.inv.highlightsTitle || t('highlights'))}${divider(ctx)}
        <div class="ix-highlights">${list.map((h) => `<div class="ix-hl"><span class="ix-hl-ic" aria-hidden="true">${esc(h.icon || '✦')}</span><b>${esc(h.title)}</b>${h.desc ? `<span>${esc(h.desc)}</span>` : ''}</div>`).join('')}</div>`);
    },
    gallery(ctx) {
      const g = (ctx.inv.media.gallery || []).filter((x) => url(x.ref));
      if (!g.length) return '';
      return sec('gallery', `${h2('gallery', t('gallery'))}${divider(ctx)}
        <div class="ix-gallery">${g.map((x, i) => `<button type="button" class="ix-gitem" data-lb="${i}" aria-label="Open photo ${i + 1}${x.caption ? ': ' + esc(x.caption) : ''}"><img src="${esc(url(x.ref))}" alt="${esc(x.caption || '')}" loading="lazy" decoding="async" data-fb="parent"></button>`).join('')}</div>`);
    },
    media(ctx) {
      const v = url(ctx.inv.media.video), a = url(ctx.inv.media.voice);
      if (!v && !a) return '';
      return sec('media', `${h2('media', t('message'))}${divider(ctx)}
        ${v ? libVideo(ctx, v) || `<div class="ix-video"><video controls playsinline preload="metadata" src="${esc(v)}"></video></div>` : ''}
        ${a ? `<div class="ix-audio"><p>${esc(t('playVoice'))}</p><audio controls preload="none" src="${esc(a)}" data-voice-audio></audio></div>` : ''}`, 'ix-card');
    },
    rsvp(ctx) {
      const { inv } = ctx;
      if (!inv.settings.rsvpEnabled || isPrint) return '';
      return sec('rsvp', `${h2('rsvp', t('rsvp'))}${divider(ctx)}<div id="rsvpBox">${rsvpInner(inv)}</div>`, 'ix-card');
    },
    instructions(ctx) {
      const { inv } = ctx;
      const ins = M.txt(inv, S.lang, 'instructions'), extra = M.txt(inv, S.lang, 'extraInfo');
      const dress = inv.dressCode || '';
      const c = inv.contact || {};
      if (!ins && !extra && !dress && !c.name && !c.phone) return '';
      return sec('instructions', `${h2('instructions', t('instructions'))}${divider(ctx)}
        ${dress ? `<p><b>${esc(t('dressCode'))}:</b> ${esc(dress)}</p>` : ''}
        ${ins ? `<p>${IX.nl2br(ins)}</p>` : ''}${extra ? `<p class="ix-muted">${IX.nl2br(extra)}</p>` : ''}
        ${c.name || c.phone ? `<div class="ix-contact"><span>${esc(t('contact'))}: <b>${esc(c.name || '')}</b></span>${c.phone && !isPrint ? `<a class="ix-chip" href="tel:${esc(IX.normPhone(c.phone) ? '+' + IX.normPhone(c.phone) : '')}">${ICON.phone}${esc(t('call'))}</a><a class="ix-chip" target="_blank" rel="noopener" href="${esc(IX.whatsappUrl('', c.phone))}">${ICON.chat}WhatsApp</a>` : ''}</div>` : ''}`);
    },
    thankyou(ctx) {
      const msg = M.txt(ctx.inv, S.lang, 'thankyou') || t('thankyouMsg');
      return `<section class="ix-closing reveal" id="sec-thankyou" aria-labelledby="h-thankyou">${deco(ctx)}<h2 class="ix-title small" id="h-thankyou">${esc(t('thankyou'))}</h2>${divider(ctx)}<p class="ix-lead"${ed('thankyou')}>${IX.nl2br(msg)}</p>
        ${M.txt(ctx.inv, S.lang, 'hostName') ? `<p class="ix-hostname">— ${esc(M.txt(ctx.inv, S.lang, 'hostName'))}</p>` : ''}${decoB(ctx)}</section>`;
    },
  };

  /* ---------------- RSVP (one tap) ----------------
   * A web page cannot read a visitor's phone number from WhatsApp or the phone.
   * So the number comes from (1) the host's guest list, via the personal link the
   * host sent on WhatsApp, (2) the guest's earlier reply, or (3) what this phone
   * remembered last time. Only when none of these exist do we ask, and then the
   * phone's own autofill offers the number with one tap. */
  function knownGuest() {
    const ex = S.existing || {}, g = S.guest || {}, me = lsGet('ivx-me') || {};
    const pick = (k) => (S.guest ? g[k] || ex[k] : ex[k] || g[k]) || me[k] || '';
    return { name: pick('name'), phone: pick('phone'), email: pick('email') };
  }
  function rsvpInner(inv) {
    const s = inv.settings;
    if (s.rsvpDeadline && new Date(s.rsvpDeadline + 'T23:59:59') < new Date()) return `<p class="ix-notice">${esc(t('rsvpClosed'))}</p>`;
    if (S.lastRsvp) return thanksHTML(S.lastRsvp);
    const ex = S.existing || {};
    const who = knownGuest();
    const known = !S.editWho && who.name.trim().length >= 2 && IX.validPhone(who.phone);
    const limit = (S.guest && S.guest.allowed) || s.maxPerInvite || 0;
    const heads = ex.status && ex.status !== 'no' ? (ex.adults || 0) + (ex.children || 0) || 1 : (S.guest && S.guest.allowed) || 1;
    const c = inv.contact || {};
    const host = String(M.txt(inv, S.lang, 'hostName') || c.name || '').trim().replace(/[.。।]+$/, '');
    const waYes = c.phone && !known && !isPreview
      ? IX.whatsappUrl(t('waYesMsg', { title: M.txt(inv, S.lang, 'title') || M.txt(inv, 'en', 'title') }), c.phone) : '';
    return `
      ${s.rsvpDeadline ? `<p class="ix-muted center">${esc(t('rsvpBy'))}: <b>${esc(IX.fmtDate(s.rsvpDeadline, inv.timezone, S.lang))}</b></p>` : ''}
      <form class="ix-form ix-onetap" id="rsvpForm" novalidate autocomplete="on">
        ${known ? `
          <div class="ix-who">
            <p class="ix-who-name">${esc(t('dear'))} <b>${esc(who.name)}</b></p>
            <p class="ix-small">${ICON.mobile}${esc(IX.maskPhone(who.phone))} · <button type="button" class="ix-link" id="notMe">${esc(t('notYou'))}</button></p>
            <input type="hidden" name="name" value="${esc(who.name)}"><input type="hidden" name="phone" value="${esc(who.phone)}">
          </div>` : `
          <div class="ix-field"><label for="r-name">${esc(t('name'))}</label><input class="ix-input" id="r-name" name="name" autocomplete="name" required maxlength="120" enterkeyhint="next" value="${esc(who.name)}"></div>
          <div class="ix-field"><label for="r-phone">${esc(t('mobile'))}</label><input class="ix-input" id="r-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="20" placeholder="+91 98765 43210" enterkeyhint="done" value="${esc(who.phone)}"><span class="ix-small">${esc(t('autofillHint'))}</span></div>`}
        <input type="hidden" name="email" value="${esc(who.email)}">
        ${S.existing ? `<p class="ix-notice">${ICON.check} ${esc(t('youReplied'))}: <b>${esc(t(ex.status === 'yes' ? 'yesShort' : ex.status === 'no' ? 'noShort' : 'maybe'))}</b></p>` : ''}
        ${limit === 1 ? '<input type="hidden" name="adults" value="1">' : `
          <div class="ix-howmany"><span id="lbl-adults">${esc(t('howMany'))}</span>
            <div class="ix-stepper" role="group" aria-labelledby="lbl-adults"><button type="button" data-step="adults" data-d="-1" aria-label="−">−</button><input class="ix-input" type="number" inputmode="numeric" min="1" max="${limit || 50}" name="adults" value="${esc(limit ? Math.min(heads, limit) : heads)}" aria-labelledby="lbl-adults"><button type="button" data-step="adults" data-d="1" aria-label="+">+</button></div></div>`}
        ${questionsHTML(inv, ex, true)}
        ${detailsHTML(inv, ex, limit)}
        <p class="ix-error" id="rsvpErr" role="alert" hidden></p>
        <button class="ix-btn ix-btn-primary ix-submit ix-yes" type="button" data-status="yes" ${isPreview ? 'disabled title="RSVP is disabled in preview"' : ''}>${ICON.check}${esc(t('confirmYes'))}</button>
        <div class="ix-alt">
          <button class="ix-btn ix-btn-ghost ix-maybe" type="button" data-status="maybe" ${isPreview ? 'disabled' : ''}>${esc(t('confirmMaybe'))}</button>
          <button class="ix-btn ix-btn-ghost ix-no" type="button" data-status="no" ${isPreview ? 'disabled' : ''}>${esc(t('confirmNo'))}</button>
        </div>
        <p class="ix-small center ix-privacy">${esc(t('privacyNote', { host: host || t('theHost') }))}</p>
        ${waYes ? `<p class="ix-small center ix-wa-alt">${esc(t('orWhatsApp'))} <a target="_blank" rel="noopener" href="${esc(waYes)}">${esc(t('replyWhatsApp'))}</a></p>` : ''}
        ${isPreview ? '<p class="ix-small center">Preview – RSVP submission is disabled here.</p>' : ''}
      </form>`;
  }

  /* Optional extras under the one-tap buttons. Closed by default, so replying stays
   * one tap; opened by itself when the guest already gave details earlier. */
  const namedEvents = (inv) => (inv.events || []).filter((e) => e.name);
  function detailsHTML(inv, ex, limit) {
    const evs = namedEvents(inv);
    const has = !!(ex.children || ex.food || ex.extraNames || ex.requirements || ex.message
      || M.rsvpQuestions(inv).some((q) => !q.required && (ex.answers || {})[q.id]));
    const picked = (id) => !ex.eventIds || !ex.eventIds.length || ex.eventIds.includes(id);
    const foods = t('foodOpts') || {};
    return `<details class="ix-more" id="rsvpMore" ${has ? 'open' : ''}>
      <summary>${esc(t('addDetails'))}</summary>
      <p class="ix-small">${esc(t('detailsHint'))}</p>
      ${limit === 1 ? '' : `<div class="ix-howmany ix-kids"><span id="lbl-children">${esc(t('childrenOf'))}</span>
        <div class="ix-stepper" role="group" aria-labelledby="lbl-children"><button type="button" data-step="children" data-d="-1" aria-label="−">−</button><input class="ix-input" type="number" inputmode="numeric" min="0" max="50" name="children" value="${esc(ex.children || 0)}" aria-labelledby="lbl-children"><button type="button" data-step="children" data-d="1" aria-label="+">+</button></div></div>`}
      ${evs.length > 1 ? `<fieldset class="ix-field"><legend>${esc(t('whichEvents'))}</legend><div class="ix-evpick">${evs.map((e) => `<label class="ix-check"><input type="checkbox" name="eventIds" value="${esc(e.id)}" ${picked(e.id) ? 'checked' : ''}><span>${esc(e.name)}</span></label>`).join('')}</div></fieldset>` : ''}
      <div class="ix-field"><label for="r-food">${esc(t('food'))}</label><select class="ix-input" id="r-food" name="food">${Object.entries(foods).map(([k, l]) => `<option value="${esc(k)}" ${(ex.food || '') === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
      ${limit === 1 ? '' : `<div class="ix-field"><label for="r-extra">${esc(t('extraNames'))}</label><input class="ix-input" id="r-extra" name="extraNames" maxlength="500" value="${esc(ex.extraNames || '')}"></div>`}
      <div class="ix-field"><label for="r-req">${esc(t('requirements'))}</label><input class="ix-input" id="r-req" name="requirements" maxlength="500" value="${esc(ex.requirements || '')}"></div>
      ${questionsHTML(inv, ex, false)}
      <div class="ix-field"><label for="r-msg">${esc(t('note'))}</label><textarea class="ix-input" id="r-msg" name="message" rows="3" maxlength="1000">${esc(ex.message || '')}</textarea></div>
    </details>`;
  }

  /* The host's own questions. Required ones sit above the reply buttons so they are not
   * missed; optional ones stay inside "Add details", so replying is still one tap. */
  function questionsHTML(inv, ex, required) {
    const qs = M.rsvpQuestions(inv).filter((q) => q.required === required);
    if (!qs.length) return '';
    const ans = ex.answers || {};
    return `<div class="ix-questions">${qs.map((q) => {
      const id = 'rq-' + esc(q.id), name = 'q_' + esc(q.id), v = ans[q.id] || '';
      const label = `${esc(q.label)}${q.required ? ' <span aria-hidden="true">*</span>' : ''}`;
      return q.type === 'choice' && q.options.length
        ? `<div class="ix-field"><label for="${id}">${label}</label><select class="ix-input" id="${id}" name="${name}" ${q.required ? 'aria-required="true"' : ''}><option value="">${esc(t('chooseOne'))}</option>${q.options.map((o) => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></div>`
        : `<div class="ix-field"><label for="${id}">${label}</label><input class="ix-input" id="${id}" name="${name}" maxlength="300" value="${esc(v)}" ${q.required ? 'aria-required="true"' : ''}></div>`;
    }).join('')}</div>`;
  }

  function thanksHTML(r) {
    const msg = r.status === 'yes' ? t('thanksYes') : r.status === 'no' ? t('thanksNo') : t('thanksMaybe');
    const editUrl = IX.inviteUrl(slug, { e: r.editToken, lang: S.lang });
    const c = S.inv.contact || {};
    const host = S.inv.settings.whatsappToHost && c.phone
      ? `<a class="ix-btn ix-btn-ghost" target="_blank" rel="noopener" href="${esc(IX.whatsappUrl(`RSVP – ${M.txt(S.inv, 'en', 'title')}\nName: ${r.name}\nResponse: ${r.status.toUpperCase()}\nAttendees: ${r.adults + r.children}\nRef: ${r.ref}`, c.phone))}">💬 ${esc(t('sendToHost'))}</a>` : '';
    return `<div class="ix-thanks" tabindex="-1" id="thanks">
      <div class="ix-thanks-ic">${ICON[r.status] || ICON.yes}</div>
      <p class="ix-lead"><b>${esc(r.name)}</b>, ${esc(msg)}</p>
      ${r.status !== 'no' ? `<p>${esc(t('total'))}: <b>${r.adults + r.children}</b>${r.children ? ` <span class="ix-small">(${esc(t('adults'))} ${r.adults} · ${esc(t('children'))} ${r.children})</span>` : ''}</p>` : ''}
      ${r.status === 'yes' ? thanksLinks() : ''}
      <p class="ix-ref">${esc(t('ref'))}<br><b data-ref>${esc(r.ref)}</b></p>
      ${r.status === 'yes' ? `<div class="ix-qr">${IX.qrSVG('IVX:' + slug + ':' + r.ref, { size: 200, dark: '#000', light: '#fff', margin: 4 })}<p class="ix-small">${esc(t('showQR'))}</p></div>` : ''}
      <div class="ix-actions center">${host}<button type="button" class="ix-btn ix-btn-ghost" id="changeBtn">${esc(t('editResponse'))}</button></div>
      ${r.editToken ? `<details class="ix-editlink"><summary class="ix-small">${esc(t('editLinkShort'))}</summary><p class="ix-small">${esc(t('editLink'))}</p><div class="ix-copyrow"><input class="ix-input" readonly value="${esc(editUrl)}" aria-label="Private edit link"><button type="button" class="ix-btn ix-btn-ghost" data-copy="${esc(editUrl)}">${esc(t('copy'))}</button></div></details>` : ''}
    </div>`;
  }

  // After a "yes": the two things a guest needs next, right where they replied.
  function thanksLinks() {
    const inv = S.inv, ev = venueEvent(inv);
    if (!ev) return '';
    const link = IX.inviteUrl(slug);
    const cal = ev.date ? `<a class="ix-link" target="_blank" rel="noopener" href="${esc(IX.googleCalendarUrl(inv, ev, link))}">${ICON.cal}<span>${esc(t('saveDate'))}</span></a>` : '';
    const dir = ev.venue || ev.address || ev.mapUrl ? `<a class="ix-link" target="_blank" rel="noopener" href="${esc(IX.mapsDirectionsUrl(ev))}">${ICON.pin}<span>${esc(t('directions'))}</span></a>` : '';
    return cal || dir ? `<div class="ix-evlinks ix-thanks-links">${cal}${dir}</div>` : '';
  }

  function wireRsvp() {
    const f = document.getElementById('rsvpForm');
    const box = document.getElementById('rsvpBox');
    if (!box) return;
    const redraw = () => { box.innerHTML = rsvpInner(S.inv); wireRsvp(); };
    const ch = document.getElementById('changeBtn');
    if (ch) ch.onclick = () => {
      S.existing = S.lastRsvp ? { ...S.lastRsvp } : S.existing;
      S.lastRsvp = null;
      redraw();
      box.querySelector('.ix-yes')?.focus();
    };
    box.querySelectorAll('[data-copy]').forEach((b) => (b.onclick = async () => { await IX.copy(b.dataset.copy); b.textContent = t('copied'); }));
    if (!f) return;
    const notMe = document.getElementById('notMe');
    if (notMe) notMe.onclick = () => { S.editWho = true; redraw(); document.getElementById('r-name')?.focus(); };
    const limit = (S.guest && S.guest.allowed) || S.inv.settings.maxPerInvite || 0;
    f.querySelectorAll('[data-step]').forEach((b) => (b.onclick = () => {
      const inp = f.elements[b.dataset.step];
      const min = b.dataset.step === 'children' ? 0 : 1;
      const max = b.dataset.step === 'children' ? Math.max(0, IX.int(f.elements.adults && f.elements.adults.value, 1) - 1) : limit || 50;
      inp.value = IX.clamp(IX.int(inp.value, min) + IX.int(b.dataset.d), min, max);
    }));
    let busy = false;
    const send = async (status, btn) => {
      if (busy || isPreview) return; // guard against double taps
      const err = document.getElementById('rsvpErr');
      const showErr = (m, field) => { err.textContent = m; err.hidden = false; if (field) { field.setAttribute('aria-invalid', 'true'); field.focus(); } };
      f.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
      err.hidden = true;
      const ex = S.existing || {};
      const fd = new FormData(f);
      // "How many of you" is everyone coming; the optional children count is "of these".
      const coming = status === 'no' ? 0 : IX.int(fd.get('adults'), 1);
      const kids = status === 'no' || !fd.has('children') ? 0 : IX.clamp(IX.int(fd.get('children'), 0), 0, Math.max(0, coming - 1));
      const val = (k, dflt) => (fd.has(k) ? String(fd.get(k) || '').trim() : dflt || '');
      const evIds = fd.has('eventIds') || f.querySelector('[name=eventIds]') ? fd.getAll('eventIds') : null;
      const p = {
        name: String(fd.get('name') || '').trim(), phone: String(fd.get('phone') || '').trim(), email: String(fd.get('email') || ''), status,
        adults: coming - kids, children: kids,
        extraNames: val('extraNames', ex.extraNames), food: val('food', ex.food), requirements: val('requirements', ex.requirements), message: val('message', ex.message),
        eventIds: evIds && evIds.length ? evIds : ex.eventIds && ex.eventIds.length ? ex.eventIds : namedEvents(S.inv).map((e) => e.id),
        consent: true, lang: S.lang,
        answers: M.rsvpQuestions(S.inv).reduce((a, q) => { const v = val('q_' + q.id, (ex.answers || {})[q.id]); if (v) a[q.id] = v; return a; }, {}),
      };
      if (p.name.length < 2) return showErr(t('needName'), f.elements.name.type === 'hidden' ? null : f.elements.name);
      if (!IX.validPhone(p.phone)) return showErr(t('invalidPhone'), f.elements.phone.type === 'hidden' ? null : f.elements.phone);
      if (status === 'yes' && coming < 1) return showErr(t('needPeople'), f.adults);
      if (status !== 'no' && limit && coming > limit) return showErr(t('maxParty', { n: limit }), f.adults);
      const miss = M.missingAnswer(S.inv, p);
      if (miss) { const fld = f.elements['q_' + miss.id]; if (fld && fld.closest('details')) fld.closest('details').open = true; return showErr(t('needAnswer'), fld); }
      busy = true;
      const label = btn.textContent;
      f.querySelectorAll('[data-status]').forEach((b) => (b.disabled = true));
      btn.textContent = t('sending');
      let res;
      try { res = await S.store.submitRsvp(slug, p, { password: S.password, guestToken: S.guestToken, editToken: S.editToken }); } catch (ex2) { res = { status: 'error', message: /fetch|network|load failed|offline|timed? ?out/i.test(String(ex2 && ex2.message)) || !navigator.onLine ? t('offline') : ex2.message }; }
      busy = false;
      if (res.status !== 'ok') {
        f.querySelectorAll('[data-status]').forEach((b) => (b.disabled = false)); btn.textContent = label;
        return showErr(res.code ? t(res.code, { n: res.n }) : res.message || 'Something went wrong. Please try again.');
      }
      S.editToken = res.editToken; S.editWho = false;
      lsSet('ivx-rsvp-' + slug, { editToken: res.editToken, ref: res.ref });
      // Remember name & number on THIS phone only, so the next invitation is one tap too
      lsSet('ivx-me', { name: p.name, phone: p.phone, email: p.email.trim() });
      const clean = M.cleanRsvp(p);
      S.lastRsvp = { ...clean, ref: res.ref, editToken: res.editToken };
      S.existing = { ...clean, ref: res.ref };
      redraw();
      S.fabSync && S.fabSync();
      document.getElementById('thanks')?.focus();
    };
    f.querySelectorAll('[data-status]').forEach((b) => (b.onclick = () => send(b.dataset.status, b)));
    f.onsubmit = (e) => { e.preventDefault(); send('yes', f.querySelector('.ix-yes')); };
  }

  /* ---------------- interactions ---------------- */
  /* A designer card from the InviteX marketplace: the designer's artwork, with the host's
   * words written into the boxes the designer marked (positions are fractions of the card). */
  function marketCard(ctx, mk, ev) {
    const { inv } = ctx, tz = inv.timezone;
    const pal = (mk.palettes || [])[mk.palette || 0] || {};
    const W = Number(mk.w) || 1000, Hh = Number(mk.h) || 1400;
    let when = '';
    if (ev) {
      const d = IX.zonedToUtc(ev.date, ev.start || '12:00', tz);
      when = IX.fmtDate(d, tz, S.lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: tz })
        + (ev.start ? '\n' + IX.fmtTime(ev.date, ev.start, tz, S.lang) : '');
    }
    const TXT = {
      names: [M.txt(inv, S.lang, 'title') || ctx.title, 'script', 'title', 1],
      title: [M.txt(inv, S.lang, 'subtitle') || M.txt(inv, S.lang, 'familyName'), 'head', 'subtitle', 1],
      date: [when, 'body', '', 2],
      venue: [ev && ev.venue ? ev.venue + (ev.city ? '\n' + ev.city : '') : '', 'body', '', 2],
      message: [String(M.txt(inv, S.lang, 'welcome') || '').slice(0, 240), 'body', 'welcome', 4],
    };
    const zones = (mk.zones || []).map((z) => {
      const [text, font, key, lines] = TXT[z.key] || ['', 'body', '', 2];
      const fs = Math.max(1, (z.h * (Hh / W) * 100) / (lines * 1.25));   // in card widths (cqw): fills the box height
      const al = z.align === 'left' ? 'flex-start' : z.align === 'right' ? 'flex-end' : 'center';
      return `<div class="ix-mk-z${lines === 1 ? ' one' : ''}" data-k="${esc(z.key)}" style="left:${z.x * 100}%;top:${z.y * 100}%;width:${z.w * 100}%;height:${z.h * 100}%;justify-content:${al};text-align:${esc(z.align || 'center')};font-family:var(--f-${font});font-size:${fs.toFixed(2)}cqw${pal.text ? ';color:' + esc(pal.text) : ''}" data-fs="${fs.toFixed(2)}"><span${key ? ed(key) : ''}>${esc(text)}</span></div>`;
    }).join('');
    const next = firstSec(inv);
    return `<section class="ix-hero ix-market" id="sec-opening" aria-label="${esc(ctx.title)}">
      ${S.guest ? `<p class="ix-greet">${esc(t('dear'))} ${esc(S.guest.name)},</p>` : ''}
      <div class="ix-mk-card" style="aspect-ratio:${W}/${Hh};--mk-ar:${(W / Hh).toFixed(4)}"><img src="${esc(mk.image)}" alt="" fetchpriority="high" decoding="async">${zones}</div>
      ${isPrint ? '' : `<a href="#sec-${next}" class="ix-scroll" aria-label="Scroll down"><span aria-hidden="true">⌄</span></a>`}
    </section>`;
  }
  // shrink the words in a designer card's box until they fit
  function fitMarket() {
    document.querySelectorAll('.ix-mk-z').forEach((z) => {
      const sp = z.firstElementChild; if (!sp || !z.clientHeight) return;
      z.style.fontSize = z.dataset.fs + 'cqw';   // start again from the size that fills the box
      let px = parseFloat(getComputedStyle(z).fontSize), n = 0;
      while (n++ < 40 && px > 7 && (sp.scrollHeight > z.clientHeight + 1 || sp.scrollWidth > z.clientWidth + 1)) { px *= 0.92; z.style.fontSize = px + 'px'; }
    });
  }

  function wire(ctx) {
    if (document.querySelector('.ix-mk-card')) {
      fitMarket();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitMarket);
      if (!S.mkResize) { S.mkResize = true; window.addEventListener('resize', () => requestAnimationFrame(fitMarket)); }
    }
    const { inv } = ctx;
    // graceful handling of missing images (no inline handlers, CSP friendly)
    document.querySelectorAll('img[data-fb]').forEach((img) => {
      const fail = () => { const m = img.dataset.fb; if (m === 'parent') img.parentNode.remove(); else if (m === 'missing') { img.parentNode.classList.add('missing'); img.remove(); } else img.remove(); };
      if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) fail(); else img.addEventListener('error', fail, { once: true });
    });
    // language
    document.querySelectorAll('[data-lang]').forEach((b) => (b.onclick = () => {
      S.lang = b.dataset.lang;
      lsSet('ivx-lang-' + slug, S.lang);
      if (isPreview) parent.postMessage({ type: 'ix-preview-lang', lang: S.lang }, location.origin);
      render(true);
    }));
    // music
    const mUrl = url(inv.media.music);
    const btn = document.getElementById('musicBtn');
    if (mUrl) {
      if (!S.music || S.music.dataset.src !== mUrl) {
        if (S.music) S.music.pause();
        S.music = new Audio(mUrl);
        S.music.dataset.src = mUrl;
        S.music.loop = true;
        S.music.volume = 0.55;
        S.music.onerror = () => { if (btn) btn.hidden = true; };
      }
      const sync = () => { if (!btn) return; const on = !S.music.paused; btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', on); btn.setAttribute('aria-label', t('music') + ': ' + (on ? 'pause' : 'play')); };
      S.music.onplay = sync; S.music.onpause = sync; sync();
      if (btn) btn.onclick = () => { if (S.music.paused) { S.musicStopped = false; S.music.play().catch(() => {}); } else { S.musicStopped = true; S.music.pause(); } };
      // Music starts by itself: right away where the browser allows it, otherwise on the guest's
      // first tap anywhere (phones only allow sound after a tap). Not if they switched it off.
      if (inv.design.musicAutoplay && !isPreview && !isPrint && !S.musicArmed) {
        S.musicArmed = true;
        const start = () => { if (S.music && S.music.paused && !S.musicStopped) S.music.play().catch(() => {}); };
        const first = (e) => {
          if (e.target.closest && e.target.closest('#musicBtn, [data-voice], audio, video')) return;   // those buttons decide for themselves
          ['pointerdown', 'keydown'].forEach((ev) => document.removeEventListener(ev, first, true));
          start();
        };
        ['pointerdown', 'keydown'].forEach((ev) => document.addEventListener(ev, first, true));
        if (!document.getElementById('opener')) start();
      }
    }
    // voice buttons pause music
    document.querySelectorAll('[data-voice]').forEach((b) => (b.onclick = () => {
      const a = document.querySelector('[data-voice-audio]') || new Audio(url(inv.media.voice));
      if (S.music) S.music.pause();
      a.play().catch(() => {});
      if (a.isConnected) a.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }));
    document.querySelectorAll('audio[data-voice-audio], video').forEach((a) => a.addEventListener('play', () => S.music && S.music.pause()));
    if (isPreview) wireInlineEdit();
    // opener
    const op = document.getElementById('opener');
    if (op) {
      document.body.classList.add('locked');
      const ob = document.getElementById('openBtn');
      // In the editor's live preview the iframe must never take focus: every
      // keystroke re-renders the preview, and focusing here stole the cursor
      // from the field the host was typing in.
      if (!isPreview) ob.focus({ preventScroll: true });
      ob.onclick = () => {
        S.opened = true;
        op.classList.add('opening');
        document.body.classList.remove('locked');
        document.querySelector('.ix-page').classList.add('opened');
        if (S.music && inv.design.musicAutoplay && !isPreview) S.music.play().catch(() => {});
        if (isPreview) parent.postMessage({ type: 'ix-preview-opened' }, location.origin);
        if (window.IXDS) IXDS.calm();
        // Skip: once the opening plays, a tap anywhere on it (or the Skip button, or Esc) shows the card at once.
        let done = false;
        const finish = () => { if (done) return; done = true; document.removeEventListener('keydown', onKey); op.remove(); };
        const onKey = (e) => { if (e.key === 'Escape') finish(); };
        ob.onclick = null;
        const sk = document.createElement('button');
        sk.type = 'button'; sk.className = 'ix-op-skip'; sk.textContent = t('skip') + ' ›';
        op.appendChild(sk);
        setTimeout(() => { op.addEventListener('click', finish); document.addEventListener('keydown', onKey); }, 50);
        if (op.classList.contains('v4-opener') && window.IXV4) IXV4.play(op, { reduced: inv.design.animation === 'none' }).then(finish);
        else if (op.classList.contains('op-premium') && window.IXMotion) IXMotion.play(op, { reduced: inv.design.animation === 'none' }).then(finish);
        else setTimeout(finish, 1300);
      };
    } else document.body.classList.remove('locked');
    // ICS
    document.querySelectorAll('[data-ics]').forEach((b) => (b.onclick = () => {
      const evs = b.dataset.ics === 'all' ? inv.events.filter((e) => e.date) : inv.events.filter((e) => e.id === b.dataset.ics);
      const name = IX.slugify(M.txt(inv, 'en', 'title') || 'invitation') || 'invitation';
      IX.download(name + '.ics', IX.buildICS(inv, evs, isPreview ? '' : location.href.split('#')[0]), 'text/calendar;charset=utf-8');
    }));
    // countdown
    const cd = document.querySelector('.ix-countdown');
    if (cd) {
      const target = +cd.dataset.target;
      const tick = () => {
        let s = Math.floor((target - Date.now()) / 1000);
        if (s <= 0) { cd.innerHTML = `<p class="ix-lead">${esc(t('started'))}</p>`; return false; }
        const v = { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
        Object.entries(v).forEach(([k, n]) => { const el = cd.querySelector(`[data-k=${k}]`); if (el) el.textContent = String(n).padStart(2, '0'); });
        return true;
      };
      if (tick()) S.timers.push(setInterval(tick, 1000));
    }
    // gallery lightbox
    const g = (inv.media.gallery || []).filter((x) => url(x.ref));
    const lb = document.getElementById('lightbox');
    let idx = 0, lastFocus = null;
    const show = (i) => {
      idx = (i + g.length) % g.length;
      lb.innerHTML = `<button type="button" class="lb-close" aria-label="Close">×</button>${g.length > 1 ? '<button type="button" class="lb-prev" aria-label="Previous">‹</button><button type="button" class="lb-next" aria-label="Next">›</button>' : ''}<figure><img src="${esc(url(g[idx].ref))}" alt="${esc(g[idx].caption || '')}">${g[idx].caption ? `<figcaption>${esc(g[idx].caption)}</figcaption>` : ''}<p class="lb-count">${idx + 1} / ${g.length}</p></figure>`;
      lb.hidden = false;
      lb.querySelector('.lb-close').onclick = close;
      lb.querySelector('.lb-prev') && (lb.querySelector('.lb-prev').onclick = () => show(idx - 1));
      lb.querySelector('.lb-next') && (lb.querySelector('.lb-next').onclick = () => show(idx + 1));
      lb.querySelector('.lb-close').focus();
    };
    const close = () => { lb.hidden = true; lb.innerHTML = ''; lastFocus && lastFocus.focus(); };
    document.querySelectorAll('[data-lb]').forEach((b) => (b.onclick = () => { lastFocus = b; show(+b.dataset.lb); }));
    lb.onclick = (e) => { if (e.target === lb) close(); };
    let sx = 0;
    lb.addEventListener('touchstart', (e) => (sx = e.touches[0].clientX), { passive: true });
    lb.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1)); });
    document.onkeydown = (e) => {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') show(idx + 1);
      if (e.key === 'ArrowLeft') show(idx - 1);
    };
    // reveal on scroll
    const els = document.querySelectorAll('.reveal');
    if (inv.design.animation === 'none' || isPrint || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) els.forEach((e) => e.classList.add('in'));
    else {
      const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: 0.12 });
      els.forEach((e) => io.observe(e));
    }
    wireRsvp();
    wireFab();
    // quick Reply: same behaviour as the floating Reply button
    document.querySelectorAll('[data-qa="reply"]').forEach((a) => (a.onclick = (e) => { const box = document.getElementById('sec-rsvp'); if (!box) return; e.preventDefault(); box.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); setTimeout(() => box.querySelector('.ix-yes, #changeBtn')?.focus({ preventScroll: true }), 500); }));
    if (isPreview) document.querySelectorAll('[data-qa="directions"]').forEach((a) => (a.onclick = (e) => e.preventDefault()));
    const ux = document.getElementById('ixUpdatedX');
    if (ux) ux.onclick = () => { if (!isPreview) lsSet('ivx-upd-' + slug, inv.lastUpdate.at); document.getElementById('ixUpdated')?.remove(); };
  }

  boot();
})();
