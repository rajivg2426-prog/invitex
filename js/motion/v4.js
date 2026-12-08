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
 * one the host switches over in the editor). Invitations published earlier keep their artwork.
 * In the host preview, &v4=1 / &v4=0 forces the new / old artwork for side-by-side comparison.
 *
 * Pilot set (waiting for the owner's visual approval): Ivory Heirloom, Varmala, Candy Celebration,
 * Executive Reveal. Artwork specifications: docs/INVITEX_4_DESIGN_SYSTEM.md.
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
  };
  const is = (themeId) => !!TEMPLATES[themeId];
  const FORCE = (() => { try { const q = new URLSearchParams(location.search); return q.get('v4'); } catch (e) { return null; } })();
  // Whether an invitation shows the new artwork. Published invitations without artVersion keep the old look.
  function active(inv) {
    if (!inv || !is(inv.theme)) return false;
    if (FORCE === '1') return true;
    if (FORCE === '0') return false;
    return Number(inv.design && inv.design.artVersion) >= ART_VERSION;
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

  window.IXV4 = { ART_VERSION, TEMPLATES, is, active, heroHTML, openerHTML, play, thumb, warm, url };
})();
