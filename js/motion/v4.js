/* InviteX 4.0 painted templates (window.IXV4)
 *
 * The new premium look for the existing animated templates, built on the shared design system
 * (js/design-system.js, css/v4.css). Every template is made of separate layers:
 *   1. a painted, text-free background (AI-painted, optimised WebP in two sizes: 640 and 1024 px wide),
 *   2. a see-through foreground (couple, flowers, balloons, a brass portal) as its own WebP,
 *   3. every word (names, family line, date, venue) as live, editable, translatable HTML text placed
 *      inside the painting's text-safe zone, in ink colours checked against the painting at 4.5:1.
 * The opening is cinematic but short (2.2–2.6 s): the closed screen already shows the names, the date
 * and the place over the softened painting, then the painting sharpens and the foreground moves in.
 * Reduced motion and "Animation: none" show the finished card at once.
 *
 * Template ids are the existing ones, so nothing else in the app changes. The new artwork is versioned:
 * an invitation shows it only when inv.design.artVersion >= 4 (every invitation created from now on, or
 * one the host switches over in the editor). Invitations from before 4.0 (no artVersion) show it too,
 * by the owner's decision of 8 Dec 2026; only Artwork: Classic (artVersion 3) keeps the old look.
 * In the host preview, &v4=1 / &v4=0 forces the new / old artwork for side-by-side comparison.
 *
 * Pilots (approved by the owner 8 Dec 2026): Ivory Heirloom, Varmala, Candy Celebration, Executive Reveal.
 * The other 12 follow the same approach. Artwork specifications: docs/INVITEX_4_DESIGN_SYSTEM.md.
 */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ART_VERSION = 4;
  const BASE = 'img/v4/';

  /* Zones are percentages of the 2:3 painting: [top, bottom, left, right].
   *   names     where the kicker, names and line sit (the painting's calm area)
   *   details   optional: date and venue inside the painting too (otherwise just under it)
   *   photo     where the host's own photo goes (replaces the foreground figure, or sits in the paper)
   *   namesPhoto the names zone when there is a photo
   *   fg        the foreground: { bottom|top, left|right|center, height } in % of the stage, and when it shows
   * ink: colours of the words on the painting (checked at 4.5:1 against the pixels behind them). */
  const TEMPLATES = {
    'ivory-heirloom': {
      key: 'ivory-heirloom', name: 'Ivory Heirloom', look: 'Embossed cotton paper, pearl and gold foil, white garden roses',
      alt: 'Embossed ivory cotton paper with a gold foil frame, white roses, eucalyptus, pearls, a silk ribbon and a pearl wax seal.',
      fgAlt: '', names: [16, 49, 21, 79], details: [50, 73, 21, 79], photo: [17, 39, 33, 67], namesPhoto: [40, 58, 21, 79], detailsPhoto: [58, 74, 21, 79],
      fg: { pos: 'bottom', width: 104, bottom: -15, shows: 'always' }, ink: { names: '#6a4c14', text: '#3b2f1d', soft: '#5d4a2c' }, scrim: 'none',
      opening: 'paper', duration: 2400, line: { en: '', hi: '', pa: '' }, photoShape: 'oval',
      section: { card: 'paper', radius: '6px' },
    },
    'cc-varmala': {
      key: 'cc-varmala', name: 'Varmala', look: 'Grand floral wedding stage, painted bride and groom exchanging garlands',
      alt: 'Painting: a grand wedding stage with a carved ivory and gold arch, marigold and jasmine strings, chandeliers and lanterns at dusk.',
      fgAlt: 'Painting: the bride places a marigold and rose varmala around the groom\'s neck.',
      names: [10, 33, 10, 90], photo: [36, 90, 24, 76], namesPhoto: [10, 34, 10, 90],
      fg: { pos: 'bottom', height: 57, width: 60, bottom: 2.5, shows: 'always' }, ink: { names: '#5c0f1c', text: '#3d0b14', soft: '#5a2a22' }, scrim: 'soft',
      opening: 'stage', duration: 2600, line: { en: 'The Most Awaited Wedding', hi: 'सबसे प्रतीक्षित शादी', pa: 'ਸਭ ਤੋਂ ਉਡੀਕਿਆ ਵਿਆਹ' }, photoShape: 'arch',
      section: { card: 'silk', radius: '18px' },
    },
    'candy-celebration': {
      key: 'candy-celebration', name: 'Candy Celebration', look: 'Contemporary pastel 3D set, chrome balloons, glossy cake',
      alt: '3D picture: pastel arches and plinths with chrome and pearl balloons, holographic ribbons and a glossy layer cake.',
      fgAlt: '', names: [22, 57, 16, 84], photo: [22, 46, 30, 70], namesPhoto: [46, 60, 16, 84],
      fg: { pos: 'top', height: 36, width: 46, top: -5, right: -9, shows: 'opening' }, ink: { names: '#9c1048', text: '#3a1840', soft: '#5b2a5e' }, scrim: 'glass',
      opening: 'float', duration: 2200, line: { en: '', hi: '', pa: '' }, photoShape: 'polaroid',
      section: { card: 'glass', radius: '24px' },
    },
    'executive-reveal': {
      key: 'executive-reveal', name: 'Executive Reveal', look: 'Blue-hour architectural lobby, bronze fins, brass portal',
      alt: 'Photograph-style picture: a double-height glass lobby at blue hour with bronze fins, a spiral staircase and the city skyline.',
      fgAlt: '', names: [6, 41, 9, 91], photo: [8, 30, 30, 70], namesPhoto: [30, 44, 9, 91],
      fg: { pos: 'center', height: 92, width: 86, shows: 'opening' }, ink: { names: '#f0d79b', text: '#ffffff', soft: '#dfe6f2' }, scrim: 'dark',
      opening: 'portal', duration: 2400, line: { en: '', hi: '', pa: '' }, photoShape: 'rect',
      section: { card: 'glass-dark', radius: '14px' },
    },
    /* ---- the other 12 (round 2, after the owner approved the four pilots) ---- */
    'rose-envelope': {
      key: 'rose-envelope', name: 'Vintage Rose Envelope', look: 'Blush linen flat-lay, antique roses, an open scalloped envelope and wax seal',
      alt: 'Photograph-style picture: an open blush envelope with a rose wax seal, antique roses and a rose-gold silk ribbon on blush linen.',
      fgAlt: '', names: [13, 52, 14, 86], photo: [12, 34, 30, 70], namesPhoto: [34, 53, 14, 86],
      fg: null, ink: { names: '#7e2f3e', text: '#4e2229', soft: '#6b3c42' }, scrim: 'soft',
      opening: 'still', duration: 2400, line: { en: '', hi: '', pa: '' }, photoShape: 'oval', section: { card: 'paper', radius: '10px' },
    },
    'palace-gold': {
      key: 'palace-gold', name: 'Royal Palace Gold', look: 'Rajasthani palace courtyard at night, gold-leaf arch, diyas on the water',
      alt: 'Painting: a Rajasthani palace courtyard at night under a gold-edged arch, domes in the distance and diyas floating on a pool.',
      fgAlt: '', names: [9, 44, 20, 80], photo: [9, 29, 34, 66], namesPhoto: [29, 46, 20, 80],
      fg: null, ink: { names: '#f3d79c', text: '#fff6e6', soft: '#f0dfc4' }, scrim: 'dark',
      opening: 'still', duration: 2400, line: { en: '', hi: '', pa: '' }, photoShape: 'arch', section: { card: 'silk', radius: '14px' },
    },
    'emerald-vows': {
      key: 'emerald-vows', name: 'Emerald Vows', look: 'Mughal garden through a marble arch, a peacock at dusk',
      alt: 'Painting: a Mughal garden at dusk seen through a carved marble arch, cypress trees, a water channel and a peacock.',
      fgAlt: '', names: [10, 46, 17, 83], photo: [10, 30, 34, 66], namesPhoto: [30, 47, 17, 83],
      fg: null, ink: { names: '#fbe3a6', text: '#fffaf0', soft: '#f3ead2' }, scrim: 'dark',
      opening: 'still', duration: 2400, line: { en: '', hi: '', pa: '' }, photoShape: 'arch', section: { card: 'silk', radius: '14px' },
    },
    'lavender-letter': {
      key: 'lavender-letter', name: 'Lavender Love Letter', look: 'Lilac linen, a ribbon-tied love letter, lavender, sweet peas and anemones',
      alt: 'Photograph-style picture: a love letter tied with lilac ribbon, lavender, sweet peas, anemones and a brass key on lilac linen.',
      fgAlt: '', names: [10, 50, 12, 88], photo: [9, 30, 32, 68], namesPhoto: [30, 50, 12, 88],
      fg: null, ink: { names: '#5b3a94', text: '#33264f', soft: '#4f4170' }, scrim: 'soft',
      opening: 'still', duration: 2400, line: { en: '', hi: '', pa: '' }, photoShape: 'oval', section: { card: 'paper', radius: '14px' },
    },
    'midnight-gala': {
      key: 'midnight-gala', name: 'Midnight Gala', look: 'Velvet ballroom stage, crystal chandelier, warm spotlight',
      alt: 'Photograph-style picture: an empty ballroom stage with midnight-blue velvet curtains drawn open under a crystal chandelier.',
      fgAlt: '', names: [26, 66, 20, 80], photo: [25, 45, 34, 66], namesPhoto: [45, 66, 20, 80],
      fg: null, ink: { names: '#efd394', text: '#fbf5e6', soft: '#e9e1cc' }, scrim: 'dark',
      opening: 'still', duration: 2400, line: { en: '', hi: '', pa: '' }, photoShape: 'rect', section: { card: 'glass-dark', radius: '14px' },
    },
    'marigold-welcome': {
      key: 'marigold-welcome', name: 'Marigold Welcome', look: 'Carved wooden doorway with a marigold toran, diyas and a petal rangoli',
      alt: 'Painting: a carved wooden doorway decorated with a marigold and mango-leaf toran, brass diyas and a petal rangoli.',
      fgAlt: '', names: [24, 66, 26, 74], photo: [24, 43, 35, 65], namesPhoto: [43, 66, 26, 74],
      fg: null, ink: { names: '#ffe2a8', text: '#fffaf2', soft: '#fffaf2' }, scrim: 'dark',
      opening: 'still', duration: 2400, line: { en: '', hi: '', pa: '' }, photoShape: 'arch', section: { card: 'paper', radius: '12px' },
    },
    'sacred-light': {
      key: 'sacred-light', name: 'Sacred Light', look: 'Temple sanctum at dawn, a lotus and a lit diya in golden rays',
      alt: 'Painting: a temple sanctum at dawn with carved pillars and brass bells, golden rays and a pink lotus with a lit diya.',
      fgAlt: '', names: [14, 56, 20, 80], photo: [13, 33, 34, 66], namesPhoto: [33, 56, 20, 80],
      fg: null, ink: { names: '#8a2a06', text: '#4f1a02', soft: '#6a3412' }, scrim: 'soft',
      opening: 'still', duration: 2400, line: { en: '', hi: '', pa: '' }, photoShape: 'arch', section: { card: 'paper', radius: '14px' },
    },
    'alpine-celebration': {
      key: 'alpine-celebration', name: 'Alpine Celebration', look: 'Himalayan valley in morning mist, deodars and a pahadi temple',
      alt: 'Painting: snowy Himalayan peaks in mist, tall deodar trees and a small pahadi stone-and-wood temple with a red flag.',
      fgAlt: '', names: [16, 56, 22, 78], photo: [15, 34, 34, 66], namesPhoto: [34, 56, 22, 78],
      fg: null, ink: { names: '#2c4a27', text: '#1f331d', soft: '#384b33' }, scrim: 'soft',
      opening: 'still', duration: 2400, line: { en: '', hi: '', pa: '' }, photoShape: 'oval', section: { card: 'paper', radius: '12px' },
    },
    'stellar-launch': {
      key: 'stellar-launch', name: 'Stellar Launch', look: 'Night launch pad, chrome rocket, stars and a violet nebula',
      alt: '3D picture: a white and chrome rocket on a lit launch pad at night under a starry sky with a violet nebula.',
      fgAlt: '', names: [6, 44, 8, 92], photo: [6, 26, 34, 66], namesPhoto: [26, 44, 8, 92],
      fg: null, ink: { names: '#8fe3ff', text: '#f2f6ff', soft: '#d6e2fb' }, scrim: 'dark',
      opening: 'still', duration: 2400, line: { en: '', hi: '', pa: '' }, photoShape: 'rect', section: { card: 'glass-dark', radius: '16px' },
    },
    'cc-dance': {
      key: 'cc-dance', name: 'Dancing Couple', look: 'Pink sandstone palace terrace, painted bride and groom dancing',
      alt: 'Painting: a pink sandstone palace terrace with scalloped arches, palms, bougainvillea and peacocks.',
      fgAlt: 'Painting: the bride and groom dance together, holding hands and laughing.',
      names: [11, 35, 19, 81], photo: [38, 90, 24, 76], namesPhoto: [11, 36, 19, 81],
      fg: { pos: 'bottom', height: 58, width: 80, bottom: 2, shows: 'always' }, ink: { names: '#7c1636', text: '#4a1020', soft: '#4a1020' }, scrim: 'soft',
      opening: 'stage', duration: 2600, line: { en: '', hi: '', pa: '' }, photoShape: 'arch', section: { card: 'silk', radius: '18px' },
    },
    'cc-scooter': {
      key: 'cc-scooter', name: 'Scooter Ride', look: 'Sunny street under a marigold wreath, painted couple on a yellow scooter',
      alt: 'Painting: a sunny street lined with gulmohar and bougainvillea under a marigold and mango-leaf wreath.',
      fgAlt: 'Painting: the bride and groom ride in on a yellow vintage scooter, the bride waving.',
      names: [12, 36, 19, 75], photo: [40, 92, 18, 82], namesPhoto: [12, 37, 19, 75],
      fg: { pos: 'bottom', height: 50, width: 86, bottom: 3, shows: 'always' }, ink: { names: '#9a2a12', text: '#1a2840', soft: '#1a2840' }, scrim: 'soft',
      opening: 'stage', duration: 2600, line: { en: '', hi: '', pa: '' }, photoShape: 'rect', section: { card: 'silk', radius: '18px' },
    },
    'cc-ghar': {
      key: 'cc-ghar', name: 'Shaadi ka Ghar', look: 'Old-city haveli dressed for the wedding, painted couple waving at the door',
      alt: 'Painting: a turquoise old-city haveli with carved balconies, marigold strings, fairy lights, kites and a taxi.',
      fgAlt: 'Painting: the bride and groom stand at the door, waving.',
      names: [8, 31, 8, 92], photo: [34, 90, 24, 76], namesPhoto: [8, 32, 8, 92],
      fg: { pos: 'bottom', height: 56, width: 66, bottom: 1, shows: 'always' }, ink: { names: '#6b1420', text: '#3e1218', soft: '#55302c' }, scrim: 'soft',
      opening: 'stage', duration: 2600, line: { en: '', hi: '', pa: '' }, photoShape: 'arch', section: { card: 'silk', radius: '18px' },
    },
  };
  const is = (themeId) => !!TEMPLATES[themeId];
  const FORCE = (() => { try { const q = new URLSearchParams(location.search); return q.get('v4'); } catch (e) { return null; } })();
  // Whether an invitation shows the new artwork. Published invitations without artVersion keep the old look.
  function active(inv) {
    if (!inv || !is(inv.theme)) return false;
    if (FORCE === '1') return true;
    if (FORCE === '0') return false;
    const c = inv.design && inv.design.couple;
    if (c && c.look === 'own' && inv.media && inv.media.couple) return false; // the couple's own cartoon lives in the cartoon scene
    // Owner decision (8 Dec 2026): every invitation so far was a trial, so all of them move to the painted
    // artwork. Only an invitation whose host picked Artwork: Classic (artVersion 3) keeps the classic look.
    const v = inv.design && inv.design.artVersion;
    return v == null || v === '' || Number(v) >= ART_VERSION;
  }
  const url = (t, f) => BASE + t.key + '/' + f;
  const zone = (z) => `top:${z[0]}%;height:${z[1] - z[0]}%;left:${z[2]}%;width:${z[3] - z[2]}%`;
  // the painting at the right size for the screen (phones download about 40–100 KB)
  const picture = (t, cls, eager) => `<img class="${cls}" src="${url(t, 'scene-640.webp')}" srcset="${url(t, 'scene-640.webp')} 640w, ${url(t, 'scene-1024.webp')} 1024w" sizes="(max-width: 520px) 100vw, 480px" width="1024" height="1536" alt="${esc(t.alt)}" decoding="async"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
  function fgHTML(t, mode) {
    const f = t.fg; if (!f || (mode === 'hero' && f.shows === 'opening')) return '';
    const st = [f.height ? `height:${f.height}%` : `width:${f.width}%`];
    if (f.pos === 'bottom') st.push(`bottom:${f.bottom || 0}%`, `left:50%`, `--tx:-50%`, `max-width:${f.width}%`);
    if (f.pos === 'top') st.push(`top:${f.top || 0}%`, `right:${f.right || 0}%`, `max-width:${f.width}%`);
    if (f.pos === 'center') st.push(`top:50%`, `left:50%`, `--tx:-50%`, `--ty:-50%`, `max-width:${f.width}%`);
    return `<img class="v4-fg v4-fg-${f.pos}" src="${url(t, 'fg.webp')}" alt="${esc(t.fgAlt)}"${t.fgAlt ? '' : ' aria-hidden="true"'} decoding="async" style="${st.join(';')}">`;
  }

  /* The opening section of the guest page. `o` comes from invite.js: every word is HTML text. */
  function heroHTML(o) {
    const t = TEMPLATES[o.themeId]; if (!t) return '';
    const photo = o.photo || '';
    const nz = photo ? t.namesPhoto : t.names, dz = photo ? t.detailsPhoto || null : t.details || null;
    const line = t.line[o.lang] || t.line.en || '';
    const n = String(o.title || '').length, fit = n > 34 ? ' v4-xlong' : n > 20 ? ' v4-long' : '';
    const dateHTML = o.date ? `<p class="v4-date">${o.date}</p>` : '';
    const venueHTML = o.venue ? `<p class="v4-venue">${o.venue}</p>` : '';
    const details = `${dateHTML}${venueHTML}`;
    return `<section class="ix-hero v4-hero v4-k-${t.key}${photo ? ' v4-has-photo' : ''}" id="sec-opening" aria-label="${esc(o.title)}" style="--ink:${t.ink.names};--ink-text:${t.ink.text};--ink-soft:${t.ink.soft}">
      <div class="v4-stage v4-scrim-${t.scrim}">
        ${picture(t, 'v4-scene', true)}
        ${photo ? `<div class="v4-photo v4-photo-${t.photoShape}" style="${zone(t.photo)}"><img src="${esc(photo)}" alt="" decoding="async" data-fb="parent"></div>` : fgHTML(t, 'hero')}
        <div class="v4-words" style="${zone(nz)}">
          ${o.greet || ''}
          ${o.kicker || o.preview ? `<p class="v4-kicker"${o.edKicker || ''}>${esc(o.kicker)}</p>` : ''}
          ${line ? `<p class="v4-line">${esc(line)}</p>` : ''}
          <h1 class="ix-title v4-title${fit}"${o.edTitle || ''}>${esc(o.title).replace(/ &amp; /g, ' <span class="v4-amp">&amp;</span> ')}</h1>
          ${o.sub && dz ? `<p class="v4-sub"${o.edSub || ''}>${esc(o.sub)}</p>` : ''}
        </div>
        ${dz ? `<div class="v4-words v4-details-in" style="${zone(dz)}">${details}</div>` : ''}
      </div>
      <div class="v4-band">
        ${o.sub && !dz ? `<p class="v4-sub"${o.edSub || ''}>${esc(o.sub)}</p>` : ''}
        ${dz ? '' : details}
        ${o.after || ''}
      </div>
      ${o.scroll || ''}
    </section>`;
  }

  /* The closed screen: the painting, softened, with the names, date and place and the Open button. */
  function openerHTML(themeId, o) {
    const t = TEMPLATES[themeId]; if (!t) return '';
    return `<div class="ix-opener v4-opener v4-k-${t.key} v4-op-${t.opening}" id="opener" data-v4="${t.key}" data-design="${esc(themeId)}" style="--v4-dur:${t.duration}ms">
      <div class="v4-op-stage" aria-hidden="true">
        ${picture(t, 'v4-op-scene', true)}
        ${t.fg ? `<img class="v4-op-fg v4-fg-${t.fg.pos}" src="${url(t, 'fg.webp')}" alt="" decoding="async">` : ''}
        <div class="v4-op-veil"></div>
      </div>
      <div class="ix-op-center v4-cta">
        ${o.greet || ''}
        ${o.kicker ? `<p class="pm-kicker">${esc(o.kicker)}</p>` : ''}
        ${o.facts || ''}
        <button type="button" class="ix-btn ix-btn-primary ix-op-btn" id="openBtn">${esc(o.openLabel || 'Open invitation')}</button>
        <p class="ix-op-hint">${esc(o.hint || '')}</p>
      </div></div>`;
  }
  // Plays the opening; resolves when it has finished. Reduced motion skips straight to the card.
  function play(el, opts = {}) {
    const t = TEMPLATES[el && el.dataset.v4];
    const reduced = opts.reduced || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (reduced) el.classList.add('v4-reduced');
    el.classList.add('opening');
    return new Promise((res) => setTimeout(res, reduced ? 120 : (t ? t.duration : 2200) + 120));
  }
  // small still picture (gallery tiles, share card, comparison sheets)
  const thumb = (themeId) => (TEMPLATES[themeId] ? url(TEMPLATES[themeId], 'thumb.webp') : '');
  // the first painting starts downloading while the guest is still on the closed screen
  function warm(themeId) {
    const t = TEMPLATES[themeId]; if (!t || typeof Image === 'undefined') return;
    const w = (typeof innerWidth !== 'undefined' && innerWidth * (window.devicePixelRatio || 1) > 700) ? 'scene-1024.webp' : 'scene-640.webp';
    [w, 'fg.webp'].forEach((f) => { const im = new Image(); im.src = url(t, f); });
  }

  /* Gallery tile: the painting with the names in its text-safe zone (a still, so a tile is never blank).
   * Tiles are 3:4 and the paintings 2:3, so the picture is cropped a little at the top and bottom and the
   * zones are moved to match. */
  function tileHTML(themeId, o = {}) {
    const t = TEMPLATES[themeId]; if (!t) return '';
    const y = (v) => Math.max(0, Math.min(100, (v * 1.5 - 8.333) / 1.3333));
    const z = t.names, top = y(z[0]), bottom = y(z[1]);
    const f = t.fg && t.fg.shows === 'always' && t.fg.pos === 'bottom' ? `<img class="v4-tile-fg" src="${url(t, 'fg.webp')}" alt="" loading="lazy" decoding="async" style="height:${Math.min(70, t.fg.height * 1.125)}%;max-width:${t.fg.width}%">` : '';
    const d = window.IXMotion && IXMotion.get && IXMotion.get(themeId), fs = d && d.fonts ? `;--f-script:'${esc(d.fonts.script)}',cursive;--f-head:'${esc(d.fonts.head)}',serif` : '';
    return `<span class="v4-tile v4-k-${t.key} v4-scrim-${t.scrim}" data-v4-tile="${esc(t.key)}" aria-hidden="true" style="--ink:${t.ink.names};--ink-text:${t.ink.text};--ink-soft:${t.ink.soft}${fs}">
      <img class="v4-tile-scene" src="${url(t, 'thumb.webp')}" alt="" loading="lazy" decoding="async">${f}
      <span class="v4-words v4-tile-words" style="top:${top.toFixed(1)}%;height:${(bottom - top).toFixed(1)}%;left:${z[2]}%;width:${z[3] - z[2]}%">
        <small>${esc(o.kicker || 'You are invited')}</small><b>${esc(o.title || 'You are invited')}</b><small>${esc(o.date || 'Sat · 14 Feb')}</small>
      </span>
      <span class="pm-badge">✦ Painted</span>
    </span>`;
  }

  window.IXV4 = { ART_VERSION, TEMPLATES, is, active, heroHTML, openerHTML, play, thumb, tileHTML, warm, url };
})();
