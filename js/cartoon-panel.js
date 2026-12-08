/* InviteX editor, step 1: "Cartoon couple" (window.IXCartoon)
 *
 * Three small choices on one panel, so a first-time host is done in under a minute:
 *   1. Pick a scene (dancing under a palace arch, scooter ride, shaadi ka ghar, varmala).
 *   2. Pick who the couple is: one of six ready cartoon couples, or your own cartoon,
 *      made by AI from your photo (online version) or uploaded as a picture you already have.
 *   3. Optional: the line shown above your names ("शुभ विवाह", "Finally!" …).
 * Picking a scene also sets wedding music (dhol or shehnai) unless the host chose their own.
 * The names come from the card's title, which the host types in step 2. */
(function () {
  'use strict';
  const C = () => window.IXCaricature;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const state = { busy: false, error: '', results: [], photo: null, photoUrl: '', consent: false, ownUrl: '', ownRef: '', applying: '' };

  const sceneKey = (inv) => { const s = C().sceneOf(inv.theme); return s ? s.key : ''; };
  const pal = (inv, key) => { const s = C().SCENES[key]; return s.palettes[key === sceneKey(inv) ? inv.paletteIndex : 0] || s.palettes[0]; };
  const musicRef = (id) => { const m = window.IXLibrary && IXLibrary.MUSIC.find((x) => x.id === id); return m ? m.ref : ''; };

  function panel(inv, store) {
    if (!C()) return '<p class="small muted">Cartoon couples could not load. Please refresh the page.</p>';
    const cur = sceneKey(inv), cp = inv.design.couple || {}, look = cp.look || 'specs';
    const lang = inv.defaultLang || 'en';
    const lineNow = (inv.text[lang] && inv.text[lang].coupleLine) || '';
    const lineDefault = cur ? C().SCENES[cur].line[lang] || C().SCENES[cur].line.en : '';
    const can = !!(store && store.aiAvailable);
    const off = !!(store && store.aiSwitchedOff); // online, but AI pictures are not switched on yet
    const ownOn = look === 'own' && inv.media.couple;
    const p = cur ? pal(inv, cur) : C().SCENES.dance.palettes[0];
    return `<div class="cc-steps">
      <p class="small muted" style="margin:0">A cartoon bride and groom who dance and wave on your invitation, with your names in big letters and wedding music. Three quick choices:</p>
      <div class="stack" style="gap:.5rem"><h3>① Pick a scene</h3>
        <div class="cc-pick" role="radiogroup" aria-label="Cartoon scene">${Object.values(C().SCENES).map((s) => `<button type="button" role="radio" aria-checked="${s.key === cur}" class="cc-tile ${s.key === cur ? 'on' : ''}" data-cc-scene="${s.key}">
          <span class="cc-thumb">${C().fullSVG(s.key, pal(inv, s.key), look === 'own' ? 'specs' : look)}</span><b>${s.key === cur ? '✓ ' : ''}${esc(s.name)}</b><small>${esc(s.description)}</small></button>`).join('')}</div></div>
      ${cur ? `<div class="stack" style="gap:.5rem"><h3>② Who is the couple?</h3>
        <div class="cc-pick" role="radiogroup" aria-label="Cartoon couple">
          ${ownOn ? `<button type="button" role="radio" aria-checked="true" class="cc-tile on" data-cc-look="own"><span class="cc-look">${state.ownUrl ? `<img src="${esc(state.ownUrl)}" alt="Your own cartoon">` : ''}</span><b>✓ Your own cartoon</b></button>` : ''}
          ${C().LOOKS.map((l) => `<button type="button" role="radio" aria-checked="${!ownOn && l.id === look}" class="cc-tile ${!ownOn && l.id === look ? 'on' : ''}" data-cc-look="${l.id}"><span class="cc-look">${C().lookThumb(l.id, p)}</span><b>${esc(l.name)}</b></button>`).join('')}
        </div>
        <div class="cc-own">
          ${off ? '<b>Your own cartoon</b>' : '<b>✨ Make the two of you into cartoons</b>'}
          ${off ? '' : can ? `<p class="small muted" style="margin:0">Choose a clear photo of the couple, both faces visible. AI draws you as cartoons in this scene. It takes about half a minute and uses one of your free AI tries.</p>
            <div class="row"><label class="btn">${state.photoUrl ? '⇄ Change photo' : '📷 Choose your photo'}<input type="file" hidden accept="image/jpeg,image/png,image/webp" id="ccPhoto"></label>
              ${state.photoUrl ? `<img src="${esc(state.photoUrl)}" alt="Your photo" style="height:56px;border-radius:8px">` : ''}</div>
            <label class="row small" style="gap:.4rem;align-items:flex-start"><input type="checkbox" id="ccConsent" ${state.consent ? 'checked' : ''}> <span>Everyone in this photo agrees to it being turned into a cartoon. To draw it, the photo is sent to our AI image provider (Google Gemini or OpenAI). InviteX does not save the photo; only the cartoons are saved, in your account.</span></label>
            <div class="row"><button type="button" class="btn primary" id="ccMake" ${state.busy || !state.photo || !state.consent ? 'disabled' : ''}>${state.busy ? 'Drawing your cartoon…' : '✨ Make our cartoon'}</button></div>`
          : '<p class="small muted" style="margin:0">Making cartoons from your photo works in the online version once you are signed in.</p>'}
          ${state.busy ? '<p class="small muted" style="margin:0" aria-live="polite">🎨 Drawing… please keep this page open.</p>' : ''}
          ${state.results.length && !state.busy ? `<span class="lbl">Tap one to put it on your card</span><div class="cc-pick">${state.results.map((u) => `<button type="button" class="cc-tile" data-cc-use="${esc(u)}" ${state.applying ? 'disabled' : ''}><span class="cc-look"><img src="${esc(u)}" alt="AI cartoon"></span><b>${state.applying === u ? 'Applying…' : 'Use this one'}</b></button>`).join('')}</div>` : ''}
          <p class="tiny muted" style="margin:0">Already have a cartoon of yourselves? <label class="linkbtn" style="cursor:pointer">Upload it<input type="file" hidden accept="image/png,image/webp,image/jpeg" id="ccOwnIn"></label>. A plain background is removed for you.</p>
          ${state.error ? `<p class="notice warn" role="alert" style="margin:0">${esc(state.error)}</p>` : ''}
        </div></div>
      <label class="field"><span class="lbl">③ Words above your names <span class="tiny muted">(optional)</span></span>
        <input class="input" id="ccLine" maxlength="60" value="${esc(lineNow)}" placeholder="${esc(lineDefault)}"></label>
      <p class="tiny muted" style="margin:0">Your names in big letters come from the card title in step 2. Write them in हिन्दी or ਪੰਜਾਬੀ for the look in the photo.</p>` : ''}
    </div>`;
  }

  // A photo → a smaller JPEG data URL for the AI (faces stay clear, upload stays small).
  async function shrink(file, max = 1024) {
    const img = await createImageBitmap(file);
    const sc = Math.min(1, max / Math.max(img.width, img.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', 0.86);
  }

  function wire(body, inv, o) {
    const root = body.querySelector('.cc-steps'); if (!root) return;
    const rerender = o.rerender;
    if (inv.design.couple && inv.design.couple.look === 'own' && inv.media.couple && !state.ownUrl && state.ownRef !== inv.media.couple) {
      state.ownRef = inv.media.couple;
      o.store.resolveMedia(inv.media.couple).then((u) => { state.ownUrl = u || ''; if (u) rerender(); }).catch(() => {});
    }
    root.querySelectorAll('[data-cc-scene]').forEach((b) => (b.onclick = async () => {
      const s = C().SCENES[b.dataset.ccScene];
      if (!(await o.pickTheme(s.id))) return;
      inv.design.couple = Object.assign({ look: 'specs' }, inv.design.couple || {});
      inv.design.artVersion = 3; // the host chose the cartoon couple: keep the cartoon artwork, not the 4.0 painting (Artwork switch in Look & sections)
      // wedding music for the scene, unless the host already chose their own track
      const def = window.IXLibrary && IXLibrary.defaultMusic ? IXLibrary.defaultMusic(inv.category) : '';
      const ours = Object.values(C().SCENES).map((x) => musicRef(x.music));
      if (!inv.media.music || inv.media.music === def || ours.includes(inv.media.music)) inv.media.music = musicRef(s.music) || inv.media.music;
      inv.design.musicAutoplay = true;
      o.changed(); rerender();
      window.IX && IX.toast('Cartoon scene on your card, with music. Tap Preview to see them dance.', 'ok', 3500);
    }));
    root.querySelectorAll('[data-cc-look]').forEach((b) => (b.onclick = () => {
      inv.design.couple = Object.assign({}, inv.design.couple || {}, { look: b.dataset.ccLook });
      inv.design.artVersion = 3;
      o.changed(); rerender();
    }));
    const line = root.querySelector('#ccLine');
    if (line) line.oninput = () => { const L = inv.defaultLang || 'en'; inv.text[L] = inv.text[L] || {}; inv.text[L].coupleLine = line.value; o.changed(false); };
    const ph = root.querySelector('#ccPhoto');
    if (ph) ph.onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      state.error = '';
      try { state.photo = await shrink(f); state.photoUrl = state.photo; } catch (x) { state.error = 'That photo could not be opened. Please try a JPG or PNG.'; }
      rerender();
    };
    const cs = root.querySelector('#ccConsent');
    if (cs) cs.onchange = () => { state.consent = cs.checked; const mk = root.querySelector('#ccMake'); if (mk) mk.disabled = state.busy || !state.photo || !state.consent; };
    const mk = root.querySelector('#ccMake');
    if (mk) mk.onclick = async () => {
      state.busy = true; state.error = ''; rerender();
      try {
        const r = await o.store.aiCaricature({ photo: state.photo, scene: sceneKey(inv), look: (inv.design.couple || {}).look });
        state.results = r.images || [];
        if (!state.results.length) state.error = 'The AI could not draw that photo. Please try another photo.';
      } catch (x) { state.error = x.message || 'Something went wrong. Please try again.'; }
      state.busy = false; rerender();
    };
    const apply = async (blob, label) => {
      const cut = await C().cutout(blob);
      const ref = await o.store.putMedia(cut.blob, { name: 'cartoon-couple.' + (cut.blob.type === 'image/webp' ? 'webp' : 'png'), invitationId: inv.id });
      if (inv.media.couple && o.discard) o.discard(inv.media.couple);
      inv.media.couple = ref; state.ownRef = ref; state.ownUrl = URL.createObjectURL(cut.blob);
      inv.design.couple = Object.assign({}, inv.design.couple || {}, { look: 'own' }); inv.design.artVersion = 3;
      o.changed(); rerender();
      window.IX && IX.toast(label, 'ok', 3500);
    };
    root.querySelectorAll('[data-cc-use]').forEach((b) => (b.onclick = async () => {
      state.applying = b.dataset.ccUse; rerender();
      try { const blob = await (await fetch(state.applying)).blob(); await apply(blob, 'Your cartoon is on the card. Tap Preview to see it.'); } catch (x) { state.error = 'Could not use that picture: ' + x.message; }
      state.applying = ''; rerender();
    }));
    const own = root.querySelector('#ccOwnIn');
    if (own) own.onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      if (!/^image\/(png|jpeg|webp)$/.test(f.type) || f.size > 12e6) { state.error = 'Please choose a JPG, PNG or WebP picture under 12 MB.'; return rerender(); }
      try { await apply(f, 'Your cartoon is on the card.'); } catch (x) { state.error = 'That picture could not be used: ' + x.message; rerender(); }
    };
  }

  window.IXCartoon = { panel, wire, _state: state };
})();
