/* InviteX "Cartoon Couple" invitations (window.IXCaricature)
 *
 * Animated caricature couples for weddings: a cartoon bride and groom who dance,
 * ride a scooter or exchange varmala, in front of an illustrated scene, with the
 * couple's names in big letters (English, हिन्दी or ਪੰਜਾਬੀ) and background music.
 *
 * Three scenes, each registered with the Motion Engine as a normal premium design,
 * so the gallery, the editor preview, the opening animation, the share card and the
 * WhatsApp preview all keep working:
 *   cc-dance    Palace arch: the couple dances under a Rajasthani jharokha with
 *               palms, hanging vines, birds and a peacock.
 *   cc-scooter  Scooter ride: the couple rides in on a yellow scooter under a leafy
 *               wreath in a blue sky, birds flying past, with a big "Finally!".
 *   cc-varmala  Varmala: a jewelled gold arch on teal velvet, the couple wearing
 *               garlands and raising their joined hands.
 *
 * The couple can be one of six ready cartoon couples (LOOKS), or the host's own
 * cartoon made from their photo (inv.media.couple, a picture with a see-through
 * background). Everything is SVG + CSS animation (css/caricature.css): no canvas
 * animation, no libraries, and "reduce motion", "Animation: none" and print get a
 * still card. All artwork here is original InviteX artwork.
 */
(function () {
  'use strict';
  const X = 'xmlns="http://www.w3.org/2000/svg"';
  const R = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const INK = '#3a2320';

  /* ---------------- the ready couples ---------------- */
  const SKIN = { light: '#f4cfae', wheat: '#e8b48c', medium: '#d39a72', deep: '#a8714f' };
  const HAIR = { black: '#1f1512', brown: '#4a2c1c' };
  const LOOKS = [
    { id: 'specs', name: 'Glasses & smiles', groom: { skin: 'wheat', hair: 'black', glasses: true, beard: false, safa: false }, bride: { skin: 'light', hair: 'black', glasses: false } },
    { id: 'safa', name: 'Safa & nath', groom: { skin: 'medium', hair: 'black', glasses: false, beard: false, safa: true, moustache: true }, bride: { skin: 'wheat', hair: 'black', glasses: false, nath: true } },
    { id: 'beard', name: 'Beard & bindi', groom: { skin: 'wheat', hair: 'black', glasses: false, beard: true, safa: true }, bride: { skin: 'light', hair: 'brown', glasses: false } },
    { id: 'both-specs', name: 'Both in glasses', groom: { skin: 'light', hair: 'brown', glasses: true, beard: true, safa: false }, bride: { skin: 'light', hair: 'brown', glasses: true } },
    { id: 'sunny', name: 'Sunny & bold', groom: { skin: 'deep', hair: 'black', glasses: false, beard: false, safa: false, moustache: true }, bride: { skin: 'medium', hair: 'black', glasses: false, nath: true } },
    { id: 'classic', name: 'Classic pair', groom: { skin: 'medium', hair: 'black', glasses: false, beard: true, safa: false }, bride: { skin: 'medium', hair: 'black', glasses: false } },
  ];
  const lookOf = (id) => LOOKS.find((l) => l.id === id) || LOOKS[0];

  /* ---------------- drawing the people ----------------
   * Each person is drawn around their hip at (0,0); up is negative y. Heads are big
   * (caricature style). Arms, heads and bodies sit in their own groups so the CSS
   * can make them dance: .cc-sway (whole body), .cc-head, .cc-arm-a / .cc-arm-b. */
  const leaf = (x, y, len, rot, c, w = 0.34, cls = '') => `<path${cls ? ` class="${cls}"` : ''} transform="translate(${x} ${y}) rotate(${rot})" d="M0 0 Q ${len * 0.45} ${-len * w} ${len} 0 Q ${len * 0.45} ${len * w} 0 0Z" fill="${c}"/>`;
  // an arm from the shoulder: a = shoulder angle (0 = hanging down, 180 = straight up, + = towards -x), b = elbow bend
  function arm(sx, sy, a, b, sleeve, skin, cls, extra = '') {
    return `<g transform="translate(${sx} ${sy}) rotate(${a})"><g class="${cls}"><path d="M0 0 V46 " stroke="rgba(0,0,0,.2)" stroke-width="20" stroke-linecap="round"/><path d="M0 0 V46" stroke="${sleeve}" stroke-width="17" stroke-linecap="round"/>
      <g transform="translate(0 46) rotate(${b})"><path d="M0 0 V36" stroke="rgba(0,0,0,.2)" stroke-width="18" stroke-linecap="round"/><path d="M0 -6 V36" stroke="${sleeve}" stroke-width="15" stroke-linecap="round"/><path d="M-6.5 30 h13" stroke="#d8a93a" stroke-width="3"/><circle cy="44" r="8.5" fill="${skin}"/>${extra}</g></g></g>`;
  }
  function eyes(glasses, sk) {
    const e = `<path d="M-21 -2 q7 -8 14 0" stroke="${INK}" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M7 -2 q7 -8 14 0" stroke="${INK}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
    const brows = `<path d="M-23 -16 q8 -6 16 -1 M7 -17 q8 -5 16 1" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    const g = glasses ? `<rect x="-27" y="-13" width="22" height="18" rx="7" fill="rgba(255,255,255,.18)" stroke="#1d1d1f" stroke-width="3"/><rect x="5" y="-13" width="22" height="18" rx="7" fill="rgba(255,255,255,.18)" stroke="#1d1d1f" stroke-width="3"/><path d="M-5 -6 q5 -4 10 0 M-27 -6 h-10 M27 -6 h10" stroke="#1d1d1f" stroke-width="3" fill="none"/>` : '';
    return brows + e + g + `<ellipse cx="-24" cy="12" rx="7" ry="4.5" fill="#f08a8a" opacity=".45"/><ellipse cx="24" cy="12" rx="7" ry="4.5" fill="#f08a8a" opacity=".45"/><path d="M-2 4 q3 6 6 1" stroke="${sk}" stroke-width="2.4" fill="none" filter="brightness(.7)"/>`;
  }
  const smile = `<path d="M-14 15 q14 18 28 0 z" fill="#7b1f24"/><path d="M-11 16 h22 l-2 4 h-18z" fill="#fff"/><path d="M-6 25 q6 4 12 0" stroke="#e46a6a" stroke-width="3" fill="none"/>`;

  function groom(o) {
    const { look: L, p, pose } = o;
    const skin = SKIN[L.skin] || SKIN.wheat, hair = HAIR[L.hair] || HAIR.black, coat = p.kurta || '#f7f0df', trim = p.gold || '#c9a14a', safaC = p.safa || p.accent;
    const ride = pose === 'ride', len = ride ? 34 : 70;
    const legs = ride
      ? `<path d="M-14 10 h52 v56" stroke="${p.pants || '#f3ead6'}" stroke-width="22" stroke-linejoin="round" fill="none"/><path d="M28 70 h26 a6 6 0 0 0 -6 -10 h-20z" fill="${p.shoe || '#b5892f'}"/>`
      : `<path d="M-12 40 V154 M12 40 V154" stroke="${p.pants || '#f3ead6'}" stroke-width="20" stroke-linecap="round"/><path d="M-26 160 q4 -10 16 -8 h8 v8z M26 160 q-4 -10 -16 -8 h-8 v8z" fill="${p.shoe || '#b5892f'}"/>`;
    const body = `<path d="M-30 -92 Q-40 -60 -38 ${len - 10} Q0 ${len + 6} 38 ${len - 10} Q40 -60 30 -92 Q0 -102 -30 -92Z" fill="${coat}" stroke="rgba(0,0,0,.22)" stroke-width="2"/>
      <path d="M0 -92 V${len - 4}" stroke="${trim}" stroke-width="2.4"/>${R(5, (i) => `<circle cx="0" cy="${-80 + i * 16}" r="2.6" fill="${trim}"/>`)}
      <path d="M-12 -96 q12 10 24 0" stroke="${trim}" stroke-width="3" fill="none"/>
      ${o.stole ? `<path d="M-24 -92 q-8 70 6 120" stroke="${p.accent}" stroke-width="12" fill="none" opacity=".9"/>` : ''}
      ${o.mala ? `<path d="M-18 -94 Q-26 -20 0 10 Q26 -20 18 -94" stroke="#b5892f" stroke-width="3" fill="none" stroke-dasharray="1 5" stroke-linecap="round"/>` : ''}`;
    const safa = L.safa ? `<path d="M-42 -14 Q-46 -62 0 -66 Q46 -62 42 -14 Q20 -30 0 -28 Q-20 -30 -42 -14Z" fill="${safaC}"/>
      ${R(4, (i) => `<path d="M${-40 + i * 4} ${-20 - i * 11} Q0 ${-40 - i * 12} ${40 - i * 4} ${-20 - i * 11}" stroke="rgba(255,255,255,.35)" stroke-width="2" fill="none"/>`)}
      <circle cx="0" cy="-40" r="7" fill="${trim}"/><circle cx="0" cy="-40" r="3" fill="#c0392b"/><path class="cc-kalgi" d="M0 -46 q10 -22 2 -36 q-6 12 -6 36z" fill="#fff8e8" stroke="${trim}" stroke-width="1.5"/>
      <path d="M38 -22 q16 30 6 64" stroke="${safaC}" stroke-width="9" fill="none" stroke-linecap="round"/>`
      : `<path d="M-41 -2 C-46 -44 -12 -60 18 -54 C44 -48 48 -22 41 0 C36 -18 22 -26 2 -30 C-16 -26 -30 -18 -41 -2Z" fill="${hair}"/><path d="M-10 -52 q20 -12 38 2" stroke="${hair}" stroke-width="10" fill="none" stroke-linecap="round"/>`;
    const beard = L.beard ? `<path d="M-38 4 C-36 44 -14 56 0 56 C14 56 36 44 38 4 C32 24 16 30 0 30 C-16 30 -32 24 -38 4Z" fill="${hair}"/>` : '';
    const stache = L.moustache || L.beard ? `<path d="M-15 12 q8 -7 15 -2 q7 -5 15 2 q-8 5 -15 1 q-7 4 -15 -1z" fill="${hair}"/>` : '';
    const head = `<g transform="translate(0 -138)"><g class="cc-head">
      <ellipse cx="-41" cy="4" rx="7" ry="10" fill="${skin}"/><ellipse cx="41" cy="4" rx="7" ry="10" fill="${skin}"/>
      <ellipse cx="0" cy="2" rx="42" ry="46" fill="${skin}"/><path d="M-33 -10 Q-39 17 -20 36 Q-38 27 -40 4Z" fill="#743d32" opacity=".12"/><ellipse cx="-12" cy="-23" rx="19" ry="8" fill="#fff" opacity=".13"/>${beard}${eyes(L.glasses, skin)}${smile}${stache}${safa}</g></g>`;
    const neck = `<path d="M-9 -104 h18 v14 h-18z" fill="${skin}"/>`;
    const A = o.arms || [[22, -14], [-22, 14]];
    return `<g class="cc-person cc-groom"><g class="cc-sway">${legs}
      ${arm(-30, -84, A[0][0], A[0][1], coat, skin, 'cc-arm-a')}
      ${neck}${body}${head}
      ${arm(30, -84, A[1][0], A[1][1], coat, skin, 'cc-arm-b')}</g></g>`;
  }

  function bride(o) {
    const { look: L, p, pose } = o;
    const skin = SKIN[L.skin] || SKIN.light, hair = HAIR[L.hair] || HAIR.black, lh = p.lehenga || p.accent2, border = p.gold || '#c9a14a', dup = p.dupatta || lh;
    const side = pose === 'side';
    const skirt = side
      ? `<path d="M-30 -4 Q-44 50 -40 96 Q10 110 56 94 Q52 40 30 -4Z" fill="${lh}" stroke="rgba(0,0,0,.15)" stroke-width="1.5"/><path d="M-40 88 Q10 102 56 86 l1 10 Q10 112 -40 98z" fill="${border}"/>${R(6, (i) => `<circle cx="${-18 + i * 14}" cy="${40 + (i % 2) * 18}" r="2.2" fill="${border}" opacity=".8"/>`)}`
      : `<path d="M-24 -6 Q-56 80 -74 160 Q0 176 74 160 Q56 80 24 -6Z" fill="${lh}" stroke="rgba(0,0,0,.18)" stroke-width="2"/><path d="M-72 150 Q0 166 72 150 l3 12 Q0 180 -75 162z" fill="${border}"/>
        ${R(4, (i) => `<path d="M${-12 - i * 14} 10 Q${-22 - i * 16} 90 ${-30 - i * 12} 152 M${12 + i * 14} 10 Q${22 + i * 16} 90 ${30 + i * 12} 152" stroke="rgba(0,0,0,.08)" stroke-width="2" fill="none"/>`)}
        ${R(7, (i) => `<circle cx="${-48 + i * 16}" cy="${128 + Math.abs(3 - i) * 2}" r="2.4" fill="${border}"/>`)}`;
    const blouse = `<path d="M-26 -92 Q-32 -40 -24 -4 Q0 4 24 -4 Q32 -40 26 -92 Q0 -100 -26 -92Z" fill="${p.blouse || lh}"/><path d="M-22 -20 Q0 -12 22 -20 v8 Q0 -4 -22 -12z" fill="${skin}"/>
      <path d="M-14 -96 Q0 -78 14 -96" stroke="${border}" stroke-width="5" fill="none"/>${R(5, (i) => `<circle cx="${-10 + i * 5}" cy="${-84 + Math.abs(2 - i) * -2}" r="2.6" fill="${border}"/>`)}`;
    const embroidery = side ? "" : R(5, (i) => `<g transform="translate(${(i-2)*19} ${108+Math.abs(i-2)*5})" opacity=".8"><path d="M0 -8 Q8 0 0 8 Q-8 0 0 -8Z" fill="none" stroke="${border}" stroke-width="1.4"/><circle r="2" fill="${border}"/></g>`);
    const dupatta = o.veil ? '' : `<path d="M22 -92 Q-10 -40 -30 10 Q-24 16 -16 12 Q4 -36 30 -82Z" fill="${dup}" opacity=".85"/><path d="M-30 10 Q-24 16 -16 12" stroke="${border}" stroke-width="3" fill="none"/>`;
    const veil = o.veil ? `<path d="M-50 -170 Q0 -214 50 -170 Q62 -100 58 -30 Q30 -40 30 -90 Q22 -150 0 -158 Q-22 -150 -30 -90 Q-34 -40 -62 -20 Q-60 -110 -50 -170Z" fill="${dup}" opacity=".93"/><path d="M-50 -170 Q0 -214 50 -170" stroke="${border}" stroke-width="5" fill="none"/>` : '';
    const nath = L.nath ? `<circle cx="9" cy="10" r="7" fill="none" stroke="${border}" stroke-width="2"/>` : '';
    const head = `<g transform="translate(0 -136)"><g class="cc-head">
      ${o.veil ? '' : `<circle cx="30" cy="-34" r="18" fill="${hair}"/>${R(7, (i) => `<circle cx="${30 + 19 * Math.cos(i * 0.6 - 1.2)}" cy="${-34 + 19 * Math.sin(i * 0.6 - 1.2)}" r="3.4" fill="#fffdf4"/>`)}`}
      <path d="M-40 4 Q-46 -48 0 -50 Q46 -48 40 4 Q44 40 34 60 L-34 60 Q-44 40 -40 4Z" fill="${hair}"/>
      <ellipse cx="0" cy="4" rx="37" ry="42" fill="${skin}"/><path d="M-29 -8 Q-35 18 -16 35 Q-32 27 -35 5Z" fill="#743d32" opacity=".12"/><ellipse cx="-10" cy="-20" rx="16" ry="7" fill="#fff" opacity=".14"/>
      <path d="M-38 -4 Q-30 -42 0 -42 Q30 -42 38 -4 Q26 -30 2 -32 Q-24 -30 -38 -4Z" fill="${hair}"/><path d="M0 -42 V-30" stroke="#c0392b" stroke-width="2.5"/>
      <path d="M0 -42 V-26" stroke="${border}" stroke-width="1.6"/><circle cx="0" cy="-22" r="4.6" fill="${border}"/><circle cx="0" cy="-22" r="2" fill="#c0392b"/>
      <circle cx="0" cy="-10" r="2.8" fill="#c0392b"/>
      ${eyes(L.glasses, skin).replace(/M-23 -16 q8 -6 16 -1 M7 -17 q8 -5 16 1/, 'M-22 -15 q8 -5 15 0 M7 -15 q8 -5 15 0')}
      <path d="M-13 15 q13 16 26 0 z" fill="#8e1f2a"/><path d="M-10 16 h20 l-2 3.5 h-16z" fill="#fff"/>${nath}
      <path d="M-37 14 v8 M37 14 v8" stroke="${border}" stroke-width="2"/><path d="M-43 22 h12 l-6 10z M31 22 h12 l-6 10z" fill="${border}"/></g></g>`;
    const neck = `<path d="M-8 -104 h16 v12 h-16z" fill="${skin}"/><path d="M-13 -94 Q0 -80 13 -94" stroke="${border}" stroke-width="4" fill="none"/>`;
    const A = o.arms || [[22, -14], [-22, 14]];
    const bangles = `<path d="M-7 26 h14 M-7 30 h14" stroke="#c0392b" stroke-width="2.6"/>`;
    return `<g class="cc-person cc-bride"><g class="cc-sway">${skirt}${embroidery}
      ${neck}${blouse}${dupatta}${head}${veil}
      ${arm(-26, -84, A[0][0], A[0][1], p.blouse || lh, skin, 'cc-arm-a', bangles)}
      ${o.mala ? `<path d="M-18 -94 Q-24 -24 0 0 Q24 -24 18 -94" stroke="#fff" stroke-width="0" fill="none"/>` : ''}
      ${arm(26, -84, A[1][0], A[1][1], p.blouse || lh, skin, 'cc-arm-b', bangles)}</g></g>`;
  }
  // a varmala (flower garland) hanging from the neck
  const garland = (w = 26) => `<g class="cc-mala">${R(23, (i) => { const t = i / 22, x = -w + 2 * w * t, y = -98 + Math.sin(Math.PI * t) * 112; const c = i % 4 === 2 ? '#e0475b' : i % 2 ? '#2f7d4a' : '#fffdf5'; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i % 2 ? 5 : 6.5}" fill="${c}" stroke="rgba(0,0,0,.15)"/>`; })}<path d="M-7 14 l7 22 l7 -22z" fill="#e0475b"/><circle cx="0" cy="14" r="8" fill="#f6c343" stroke="rgba(0,0,0,.15)"/></g>`;

  /* ---------------- the three couple poses (viewBox 0 0 400 420) ---------------- */
  function coupleSVG(scene, p, lookId) {
    const L = lookOf(lookId);
    let inner = '';
    if (scene === 'scooter') {
      const body = p.scooter || '#f2c230';
      const wheel = (x) => `<g transform="translate(${x} 376)"><g class="cc-wheel"><circle r="27" fill="#2b2b2e"/><circle r="15" fill="#d9d9de"/>${R(6, (i) => `<path d="M0 0 L${(13 * Math.cos(i)).toFixed(1)} ${(13 * Math.sin(i)).toFixed(1)}" stroke="#8a8a92" stroke-width="2.5"/>`)}<circle r="4.5" fill="#555"/></g></g>`;
      const ol = 'stroke="rgba(0,0,0,.22)" stroke-width="2"';
      inner = `<g class="cc-ride"><ellipse cx="215" cy="404" rx="150" ry="9" fill="rgba(0,0,0,.14)"/>
        ${wheel(118)}${wheel(322)}
        <path d="M62 352 Q52 286 128 274 H236 Q258 276 262 306 L270 352Z" fill="${body}" ${ol}/>
        <path d="M84 300 Q150 288 240 296" stroke="rgba(255,255,255,.55)" stroke-width="4" fill="none"/><path d="M76 340 h-18" stroke="#9aa0a6" stroke-width="6" stroke-linecap="round"/>
        <path d="M94 276 Q140 254 232 262 L236 278Z" fill="#5a3b2a"/>
        <path d="M250 340 H306 V354 H250Z" fill="#4a4a50"/>
        <path d="M298 354 Q286 282 306 212 Q322 206 330 214 Q318 290 326 354Z" fill="${body}" ${ol}/>
        <path d="M292 368 Q322 330 352 368Z" fill="${body}" ${ol}/>
        <path d="M312 212 L318 186" stroke="#6b6b70" stroke-width="8" stroke-linecap="round"/><path d="M296 184 h42" stroke="#3b3b40" stroke-width="7" stroke-linecap="round"/>
        <circle cx="320" cy="176" r="11" fill="#fffbe0" stroke="#c9c9cf" stroke-width="4"/><circle cx="342" cy="168" r="6" fill="#dfe6ee" stroke="#777" stroke-width="2"/>
        <g transform="translate(150 266)">${bride({ look: L.bride, p, pose: 'side', arms: [[-40, -50], [-75, -10]] })}</g>
        <g transform="translate(214 262)">${groom({ look: Object.assign({}, L.groom, { glasses: true }), p, pose: 'ride', arms: [[-60, -30], [-74, -14]] })}</g></g>`;
    } else if (scene === 'varmala') {
      inner = `<g transform="translate(150 250)"><g class="cc-jump-a">${groom({ look: L.groom, p, pose: 'stand', arms: [[18, -10], [-165, 0]] })}<g transform="translate(0 0)">${garland(26)}</g></g></g>
        <g transform="translate(262 250)"><g class="cc-jump-b">${bride({ look: L.bride, p, pose: 'stand', veil: true, arms: [[165, 0], [-16, 12]] })}<g transform="translate(0 0)">${garland(24)}</g></g></g>
        <g class="cc-joined"><circle cx="203" cy="82" r="10" fill="${SKIN[L.groom.skin]}"/><circle cx="212" cy="78" r="9.5" fill="${SKIN[L.bride.skin]}"/><path d="M196 74 q10 -10 22 0" stroke="#c0392b" stroke-width="3" fill="none"/></g>`;
    } else if (scene === 'ghar') {
      inner = `<ellipse cx="200" cy="408" rx="140" ry="9" fill="rgba(0,0,0,.14)"/>
        <g transform="translate(138 250)"><g class="cc-dance-a">${groom({ look: L.groom, p, pose: 'stand', arms: [[160, 20], [-24, -40]] })}</g></g>
        <g transform="translate(264 250)"><g class="cc-dance-b">${bride({ look: L.bride, p, pose: 'stand', arms: [[24, 40], [-160, -20]] })}</g></g>`;
    } else {
      inner = `<ellipse cx="200" cy="408" rx="150" ry="10" fill="rgba(0,0,0,.12)"/>
        <g transform="translate(130 250)"><g class="cc-dance-a">${groom({ look: L.groom, p, pose: 'stand', arms: [[150, 30], [-30, -60]] })}</g></g>
        <g transform="translate(275 250)"><g class="cc-dance-b">${bride({ look: L.bride, p, pose: 'stand', arms: [[34, 54], [-145, -30]] })}</g></g>`;
    }
    return `<svg class="cc-couple-svg cc-c-${scene}" viewBox="0 0 400 420" ${X} aria-hidden="true">${inner}</svg>`;
  }

  /* ---------------- scene backdrops (viewBox 0 0 360 640) ---------------- */
  const flower5 = (x, y, r, c, mid) => `<g transform="translate(${x} ${y})">${R(5, (i) => `<ellipse rx="${r * 0.5}" ry="${r}" fill="${c}" transform="rotate(${i * 72}) translate(0 ${-r * 0.7})"/>`)}<circle r="${r * 0.45}" fill="${mid}"/></g>`;
  const bird = (x, y, c, wing, flip) => `<g transform="translate(${x} ${y})${flip ? ' scale(-1 1)' : ''}"><g class="cc-bird"><ellipse rx="13" ry="8" fill="${c}"/><circle cx="11" cy="-6" r="6.5" fill="${c}"/><path d="M16 -6 l7 2 -7 3z" fill="#e67e22"/><circle cx="12.5" cy="-7.5" r="1.4" fill="#111"/><path class="cc-wing" d="M-4 -2 q-6 -16 -18 -10 q8 8 18 10z" fill="${wing}"/><path d="M-12 2 l-12 8 2 -8z" fill="${wing}"/></g></g>`;
  const flock = (n) => R(n, (i) => `<path class="cc-flap" style="--i:${i}" transform="translate(${110 + (i * 37) % 140} ${70 + (i * 23) % 60}) scale(${0.8 + (i % 3) * 0.2})" d="M-10 0 q5 -7 10 0 q5 -7 10 0" stroke="#2b2b35" stroke-width="2.6" fill="none" stroke-linecap="round"/>`);
  const palm = (x, y, s, rot, c1, c2) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${R(9, (i) => leaf(0, 0, 120 - Math.abs(4 - i) * 10, -170 + i * 20, i % 2 ? c1 : c2, 0.16))}</g>`;

  function backdrop(scene, p) {
    const g = p.gold || '#c9a14a';
    if (scene === 'scooter') {
      return `<svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" ${X} aria-hidden="true">
        <defs><linearGradient id="ccSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky || '#9fd0ee'}"/><stop offset=".7" stop-color="${p.sky2 || '#eaf6fc'}"/></linearGradient></defs>
        <rect width="360" height="640" fill="url(#ccSky)"/>
        <g class="cc-clouds">${[[40, 120, 1], [270, 80, 0.8], [210, 300, 1.2], [20, 380, 0.9], [300, 420, 1]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})" opacity=".92"><ellipse rx="44" ry="16" fill="#fff"/><ellipse cx="-18" cy="-10" rx="20" ry="16" fill="#fff"/><ellipse cx="12" cy="-14" rx="24" ry="20" fill="#fff"/></g>`).join('')}</g>
        <g class="cc-flock">${flock(7)}</g>
        <g opacity=".45" fill="${p.city || '#e9dcc4'}"><rect x="20" y="470" width="320" height="90"/><path d="M60 470 q30 -60 60 0z M240 470 q30 -60 60 0z M140 470 q40 -80 80 0z"/><rect x="170" y="380" width="20" height="40"/></g>
        <g class="cc-wreath"><circle cx="180" cy="240" r="122" stroke="#6f8f5e" stroke-width="2.5" fill="none" stroke-dasharray="300 40 260 60"/>
          ${R(30, (i) => { const a = (i / 30) * Math.PI * 2, x = 180 + 122 * Math.cos(a), y = 240 + 122 * Math.sin(a); return leaf(x.toFixed(1), y.toFixed(1), 18, (a * 180 / Math.PI + 70).toFixed(0), i % 2 ? '#7da26b' : '#5e8a55', 0.32); })}</g>
        ${palm(10, 560, 1.1, 10, '#3f8a5a', '#5aa36f')}${palm(352, 580, 1, -8, '#3f8a5a', '#5aa36f')}
        <path d="M0 560 Q180 540 360 560 V640 H0Z" fill="${p.ground || '#d9c9a8'}"/><path class="cc-road" d="M0 600 H360" stroke="#fff" stroke-width="4" stroke-dasharray="26 22" opacity=".7"/>
      </svg>`;
    }
    if (scene === 'ghar') {
      // a colourful old-city house dressed for the wedding, with a "शादी का घर" sign, marigold strings and a taxi driving past
      const wall = p.wall || '#ee8f73', trim = p.trim || '#f6d36b', win = p.window || '#2f8f9d';
      const window1 = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 46 V14 Q16 -6 32 14 V46Z" fill="${win}" stroke="#fff" stroke-width="3"/><path d="M16 4 V46 M0 26 H32" stroke="#fff" stroke-width="2"/><path d="M-4 48 h40" stroke="${trim}" stroke-width="5"/></g>`;
      const string = (y, x0, x1) => `<path d="M${x0} ${y} Q${(x0 + x1) / 2} ${y + 18} ${x1} ${y}" stroke="#7a5a2a" stroke-width="1.2" fill="none"/>${R(12, (i) => { const t = (i + 0.5) / 12, x = x0 + (x1 - x0) * t, yy = y + 18 * 4 * t * (1 - t); return `<circle cx="${x.toFixed(1)}" cy="${(yy + 3).toFixed(1)}" r="4" fill="${i % 2 ? '#f59f00' : '#e8590c'}"/>`; })}`;
      return `<svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" ${X} aria-hidden="true">
        <defs><linearGradient id="ccSkyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky || '#a9d6f2'}"/><stop offset="1" stop-color="${p.sky2 || '#f2f8fc'}"/></linearGradient></defs>
        <rect width="360" height="640" fill="url(#ccSkyG)"/>
        <g class="cc-clouds">${[[60, 60, 1], [290, 40, 0.8]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})" opacity=".9"><ellipse rx="40" ry="14" fill="#fff"/><ellipse cx="12" cy="-12" rx="22" ry="18" fill="#fff"/></g>`).join('')}</g>
        <g class="cc-flock">${flock(5)}</g>
        <g transform="translate(0 56)">        <rect x="0" y="150" width="40" height="420" fill="${p.side || '#4fb3bf'}"/><rect x="320" y="170" width="40" height="400" fill="${p.side2 || '#f3c26b'}"/>
        <rect x="34" y="120" width="292" height="450" fill="${wall}"/>
        <path d="M24 120 H336 L320 96 H40Z" fill="${trim}"/>${R(12, (i) => `<path d="M${40 + i * 24} 96 v-12 h12 v12" fill="${trim}"/>`)}
        <rect x="34" y="232" width="292" height="10" fill="${trim}"/><rect x="34" y="380" width="292" height="10" fill="${trim}"/>
        ${window1(60, 150)}${window1(164, 150)}${window1(268, 150)}${window1(60, 300)}${window1(268, 300)}
        <rect x="104" y="252" width="152" height="38" rx="6" fill="${p.board || '#7a1424'}" stroke="${trim}" stroke-width="3"/>
        <text x="180" y="279" text-anchor="middle" font-family="'Yatra One','Noto Sans Devanagari',sans-serif" font-size="21" fill="#fff3d0">${esc(p.sign || 'शादी का घर')}</text>
        <path d="M128 570 V440 Q180 396 232 440 V570Z" fill="${p.door || '#8e2b2b'}" stroke="${trim}" stroke-width="5"/><path d="M180 420 V570" stroke="${trim}" stroke-width="3"/>
        ${string(128, 34, 326)}${string(244, 34, 326)}${string(392, 34, 326)}
        ${R(9, (i) => `<path d="M${50 + i * 33} 128 v${22 + (i % 3) * 10}" stroke="#e8590c" stroke-width="5" stroke-dasharray="5 2"/>`)}
        <g class="cc-ladder"><path d="M300 570 L330 380 M318 570 L346 384" stroke="#8a5a2b" stroke-width="4"/>${R(7, (i) => `<path d="M${303 + i * 4.5} ${548 - i * 27} h18" stroke="#8a5a2b" stroke-width="3"/>`)}</g>
        </g>
        <rect x="0" y="566" width="360" height="74" fill="#6b6b72"/><path d="M0 566 H360" stroke="#d8d2c4" stroke-width="8"/>
        <path class="cc-road" d="M0 612 H360" stroke="#fff" stroke-width="4" stroke-dasharray="26 22" opacity=".8"/>
      </svg>`;
    }
    if (scene === 'varmala') {
      const v = p.velvet || '#0f4c54', v2 = p.velvet2 || '#1d6c73';
      const archD = 'M66 640 V262 A114 114 0 0 1 294 262 V640';
      return `<svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" ${X} aria-hidden="true">
        <defs><radialGradient id="ccVel" cx=".5" cy=".3" r=".9"><stop offset="0" stop-color="${v2}"/><stop offset="1" stop-color="${v}"/></radialGradient></defs>
        <rect width="360" height="640" fill="url(#ccVel)"/>
        ${R(9, (i) => `<path d="M${i * 45 - 10} 0 Q${i * 45 + 14} 320 ${i * 45 - 6} 640" stroke="${i % 2 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.16)'}" stroke-width="16" fill="none"/>`)}
        <path d="M0 0 Q90 70 180 20 Q270 70 360 0 V-10 H0Z M0 0 Q60 40 110 30" fill="${v2}" stroke="rgba(0,0,0,.2)" stroke-width="2"/>
        <path d="${archD}Z" fill="${p.arch || '#fbf7f0'}"/>
        <path d="${archD}" fill="none" stroke="${g}" stroke-width="16"/><path d="${archD}" fill="none" stroke="#f4dc9a" stroke-width="3" transform="translate(0 0)"/>
        <path d="M78 640 V264 A102 102 0 0 1 282 264 V640" fill="none" stroke="${g}" stroke-width="2.5"/>
        <g class="cc-gems">${R(26, (i) => { const t = i / 25; let x, y; if (t < 0.3) { x = 66; y = 640 - (t / 0.3) * 378; } else if (t > 0.7) { x = 294; y = 262 + ((t - 0.7) / 0.3) * 378; } else { const a = Math.PI + ((t - 0.3) / 0.4) * Math.PI; x = 180 + 114 * Math.cos(a); y = 262 + 114 * Math.sin(a); } return `<circle class="cc-gem" style="--i:${i % 7}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i % 2 ? 4.5 : 6}" fill="${i % 2 ? '#fdfaf0' : p.gem || '#3aa6a0'}" stroke="${g}" stroke-width="1.6"/>`; })}</g>
        <g transform="translate(180 146)"><circle r="16" fill="${p.gem || '#3aa6a0'}" stroke="${g}" stroke-width="4"/>${R(8, (i) => leaf(0, 0, 34, i * 45, g, 0.22))}<circle r="10" fill="${p.gem || '#3aa6a0'}" stroke="#f4dc9a" stroke-width="2"/></g>
        ${[[48, 250, -120], [312, 250, -60], [40, 470, -150], [320, 470, -30]].map(([x, y, r]) => `<g transform="translate(${x} ${y})">${R(5, (i) => leaf(0, 0, 36 - i * 3, r + (i - 2) * 22, g, 0.2))}</g>`).join('')}
      </svg>`;
    }
    // dance: Rajasthani palace arch with palms, vines, birds and hanging lamps
    const archD = 'M58 640 V270 C58 206 112 168 152 148 Q172 136 180 104 Q188 136 208 148 C248 168 302 206 302 270 V640';
    return `<svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" ${X} aria-hidden="true">
      <defs><linearGradient id="ccWall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.wall || '#e9d29e'}"/><stop offset="1" stop-color="${p.wall2 || '#c9a86a'}"/></linearGradient>
        <radialGradient id="ccIn" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="${p.arch || '#f3ece0'}"/></radialGradient></defs>
      <rect width="360" height="640" fill="url(#ccWall)"/>
      ${R(18, (i) => `<circle cx="${(i * 71) % 360}" cy="${(i * 113) % 640}" r="${14 + (i % 4) * 6}" fill="#fff" opacity=".07"/>`)}
      <path d="${archD}Z" fill="url(#ccIn)"/>
      <path d="${archD}" fill="none" stroke="${g}" stroke-width="5"/><path d="M68 640 V274 C68 214 118 180 156 160 Q174 148 180 122 Q186 148 204 160 C242 180 292 214 292 274 V640" fill="none" stroke="${g}" stroke-width="1.5" opacity=".7"/>
      <g opacity=".07" transform="translate(180 330)">${R(12, (i) => `<ellipse rx="22" ry="70" fill="${p.accent}" transform="rotate(${i * 15})"/>`)}</g>
      <g class="cc-lamp" style="--i:0"><path d="M120 0 V150" stroke="${g}" stroke-width="1.5"/><path d="M108 150 h24 l-4 18 h-16z" fill="${g}"/><circle cx="120" cy="174" r="4" fill="#ffcf6b"/></g>
      <g class="cc-lamp" style="--i:1"><path d="M246 0 V128" stroke="${g}" stroke-width="1.5"/><path d="M234 128 h24 l-4 18 h-16z" fill="${g}"/><circle cx="246" cy="152" r="4" fill="#ffcf6b"/></g>
      ${palm(0, 40, 1.05, 30, '#3f7d55', '#5e9a6a')}
      <g class="cc-vine">${R(6, (i) => `<path d="M${296 + i * 10} 0 q-6 60 4 ${110 + (i % 3) * 30}" stroke="#4f7a46" stroke-width="2" fill="none"/>${R(7, (k) => leaf(296 + i * 10 + (k % 2 ? 2 : -2), 14 + k * 16, 14, k % 2 ? 50 : 130, k % 3 ? '#6d9a5c' : '#9cbf7a', 0.4))}`)}</g>
      <path d="M0 330 q40 -10 52 40 M0 400 q36 0 48 40" stroke="#6b4f2e" stroke-width="3" fill="none"/>
      ${[[18, 334], [44, 356], [30, 404], [50, 428], [14, 460]].map(([x, y], i) => flower5(x, y, 7 + (i % 2) * 2, p.blossom || '#e7a1b4', '#f6d36b')).join('')}
      <path d="M360 360 q-40 -6 -54 40 M360 440 q-34 4 -46 40" stroke="#6b4f2e" stroke-width="3" fill="none"/>
      ${[[340, 362], [316, 388], [334, 446], [312, 474]].map(([x, y], i) => flower5(x, y, 7 + (i % 2) * 2, p.blossom || '#e7a1b4', '#f6d36b')).join('')}
      <g transform="translate(300 118)">${bird(0, 0, '#c0392b', '#8e2a1f', true)}</g><g transform="translate(330 150)">${bird(0, 0, '#2a8c86', '#1e5f5b', true)}</g>
      <path d="M0 616 H360 V640 H0Z" fill="${g}" opacity=".5"/>
    </svg>`;
  }
  // things in front of the couple (peacock, plants)
  function front(scene, p) {
    if (scene === 'dance') {
      return `<svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMax slice" ${X} aria-hidden="true"><g transform="translate(312 560)" class="cc-peacock">
        <g class="cc-tail">${R(9, (i) => `<g transform="rotate(${-150 + i * 14})"><path d="M0 0 L0 -70" stroke="#2f6b3c" stroke-width="2"/><ellipse cy="-70" rx="9" ry="13" fill="#2f8f6a"/><ellipse cy="-70" rx="5" ry="7" fill="#1f4fa0"/><circle cy="-71" r="2.6" fill="#f3c63f"/></g>`)}</g>
        <path d="M-6 0 Q-14 -30 -4 -52 Q4 -64 10 -56 Q4 -40 10 -10 Q8 6 -6 0Z" fill="#1f56a8"/><circle cx="5" cy="-58" r="7" fill="#1f56a8"/><path d="M11 -58 l8 2 -8 3z" fill="#e1a12b"/><circle cx="7" cy="-60" r="1.4" fill="#fff"/>
        ${R(3, (i) => `<path d="M${1 + i * 3} -64 l${-2 + i * 2} -10" stroke="#1f56a8" stroke-width="1.4"/><circle cx="${-1 + i * 4}" cy="-75" r="2" fill="#1f56a8"/>`)}</g>
        ${R(6, (i) => leaf(10 + i * 8, 640, 50 - i * 4, -60 - i * 14, i % 2 ? '#3f7d55' : '#5e9a6a', 0.22))}</svg>`;
    }
    if (scene === 'ghar') {
      return `<svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMax slice" ${X} aria-hidden="true"><g class="cc-taxi"><g transform="translate(0 586)">
        <path d="M0 30 V8 Q2 -2 14 -4 L34 -24 H92 L112 -4 Q128 -2 130 10 V30Z" fill="${p.taxi || '#1f1f22'}"/><path d="M0 8 H130 V16 H0Z" fill="#f2c230"/>
        <path d="M40 -20 H62 V-4 H32Z M68 -20 H88 L104 -4 H68Z" fill="#cfe6f2"/><rect x="50" y="-34" width="30" height="10" rx="2" fill="#f2c230"/><text x="65" y="-26" text-anchor="middle" font-size="7" font-family="sans-serif" font-weight="700" fill="#222">TAXI</text>
        ${[26, 104].map((x) => `<g transform="translate(${x} 30)"><g class="cc-wheel"><circle r="13" fill="#222"/><circle r="6" fill="#bbb"/><path d="M-6 0 H6" stroke="#666" stroke-width="2"/></g></g>`).join('')}</g></g></svg>`;
    }
    if (scene === 'varmala') {
      return `<svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMax slice" ${X} aria-hidden="true">${R(9, (i) => `<g transform="translate(${8 + i * 43} 640)">${flower5(0, -8, 9, i % 2 ? '#fdfaf0' : '#e8b4b8', p.gold || '#c9a14a')}</g>`)}</svg>`;
    }
    return '';
  }

  /* ---------------- the three designs ---------------- */
  const SCENES = {
    dance: {
      id: 'cc-dance', name: 'Dancing Couple · Palace Arch', style: 'Cartoon couple', styles: ['traditional', 'royal', 'modern'],
      description: 'A cartoon bride and groom dance under a Rajasthani palace arch, with palms, birds and a peacock.',
      tags: 'cartoon caricature couple dancing dance animated rajasthani palace arch jharokha peacock birds bride groom kurta lehenga hindi names fun',
      line: { en: 'Shubh Vivah', hi: 'शुभ विवाह', pa: 'ਸ਼ੁਭ ਵਿਆਹ' },
      fonts: { script: 'Yatra One', head: 'Tiro Devanagari Hindi', body: 'Mukta' },
      palettes: [
        { name: 'Haveli Gold', bg: '#f7eedb', bg2: '#ead7ad', text: '#4e1313', muted: '#7a4a32', accent: '#8e1b1b', accent2: '#e58fa6', gold: '#b8892e', onAccent: '#fff', lehenga: '#efb0c0', blouse: '#e58fa6', dupatta: '#f6c9d4', kurta: '#f8f2e4', pants: '#f1e8d4', safa: '#d9534f', wall: '#e9d29e', wall2: '#c9a86a', arch: '#f3ece0', blossom: '#e7a1b4' },
        { name: 'Rani Pink', bg: '#fdf0f3', bg2: '#f5d3dc', text: '#5c0f2e', muted: '#8b4a63', accent: '#b0144f', accent2: '#f2a541', gold: '#c4902f', onAccent: '#fff', lehenga: '#d81b60', blouse: '#ad1457', dupatta: '#f8bbd0', kurta: '#fdf6e9', pants: '#f3e6cf', safa: '#f2a541', wall: '#f3c7d3', wall2: '#d98aa2', arch: '#fff7f9', blossom: '#ffffff' },
        { name: 'Mint & Peach', bg: '#f1f8f3', bg2: '#d6ebdd', text: '#1f3d2c', muted: '#4f6b5a', accent: '#a5412b', accent2: '#f4a582', gold: '#b88a3a', onAccent: '#fff', lehenga: '#f6b39a', blouse: '#e8896b', dupatta: '#fbd5c4', kurta: '#d7ecdf', pants: '#f3efe2', safa: '#e8896b', wall: '#cfe4d4', wall2: '#9cc5aa', arch: '#fbfdfb', blossom: '#f6b39a' },
      ],
      opener: { scene: 'palace-doors' }, ambient: { kind: 'petals', density: 12, colors: ['accent2', 'gold'] }, music: 'dhol-celebration',
    },
    scooter: {
      id: 'cc-scooter', name: 'Scooter Ride · Finally!', style: 'Cartoon couple', styles: ['modern', 'floral'],
      description: 'The couple rides in on a yellow scooter under a leafy wreath, birds flying across a blue sky.',
      tags: 'cartoon caricature couple scooter ride vespa finally sunglasses animated sky clouds birds wreath fun modern save the date bride groom safa sherwani',
      line: { en: 'Finally!', hi: 'आख़िरकार!', pa: 'ਆਖ਼ਿਰਕਾਰ!' },
      fonts: { script: 'Yatra One', head: 'Poppins', body: 'Nunito' },
      palettes: [
        { name: 'Blue Sky', bg: '#f2f9fd', bg2: '#d7ecf7', text: '#5e0b14', muted: '#4b5f6d', accent: '#b5121b', accent2: '#f2c230', gold: '#c39a3e', onAccent: '#fff', lehenga: '#f3b6c4', blouse: '#ee9fb2', dupatta: '#f7cbd5', kurta: '#fbf6ea', pants: '#f4ecda', safa: '#fbf3e1', scooter: '#f2c230', sky: '#9fd0ee', sky2: '#eaf6fc', ground: '#d9c9a8', city: '#f0e3cc' },
        { name: 'Sunset Mint', bg: '#fff6ef', bg2: '#fde0cc', text: '#5a1a0c', muted: '#7a5040', accent: '#c2410c', accent2: '#5ec7b0', gold: '#c18f3a', onAccent: '#fff', lehenga: '#ff8fab', blouse: '#f26a8d', dupatta: '#ffc2d1', kurta: '#fffaf0', pants: '#f2e8d6', safa: '#ff9f1c', scooter: '#5ec7b0', sky: '#ffcf9f', sky2: '#fff4e6', ground: '#e8cfa8', city: '#f6dcc0' },
      ],
      opener: { scene: 'envelope' }, ambient: { kind: 'hearts', density: 10, colors: ['accent', 'accent2'] }, music: 'dhol-celebration',
    },
    ghar: {
      id: 'cc-ghar', name: 'Shaadi ka Ghar · Old City', style: 'Cartoon couple', styles: ['modern', 'traditional', 'vintage'],
      description: 'A colourful old-city house dressed in marigolds, a "शादी का घर" sign, a taxi driving past and the couple waving at the door.',
      tags: 'cartoon caricature couple shaadi ka ghar wedding house street old city haveli marigold taxi family story animated save the date fun bride groom',
      line: { en: 'Welcome to the Shaadi ka Ghar', hi: 'शादी का घर', pa: 'ਵਿਆਹ ਵਾਲਾ ਘਰ' },
      fonts: { script: 'Yatra One', head: 'Poppins', body: 'Mukta' },
      palettes: [
        { name: 'Coral Street', bg: '#fff5ef', bg2: '#fde1d3', text: '#5a1414', muted: '#7a4d40', accent: '#b0302a', accent2: '#2f8f9d', gold: '#d9a531', onAccent: '#fff', lehenga: '#f06d8c', blouse: '#d94f70', dupatta: '#f9b8c8', kurta: '#fbf3df', pants: '#f2e6cc', safa: '#f2a541', wall: '#ee8f73', trim: '#f6d36b', window: '#2f8f9d', board: '#7a1424', door: '#8e2b2b', side: '#4fb3bf', side2: '#f3c26b', taxi: '#1f1f22' },
        { name: 'Blue Haveli', bg: '#f1f8fb', bg2: '#d4ebf3', text: '#123a4a', muted: '#4a6573', accent: '#b03a2e', accent2: '#e89f2c', gold: '#d9a531', onAccent: '#fff', lehenga: '#e2483d', blouse: '#c0392b', dupatta: '#f7a8a0', kurta: '#fff8e8', pants: '#f2e6cc', safa: '#e89f2c', wall: '#4fb3bf', trim: '#f6e7b8', window: '#e85d4a', board: '#123a4a', door: '#b03a2e', side: '#ee8f73', side2: '#f3c26b', taxi: '#1f1f22' },
      ],
      opener: { scene: 'toran' }, ambient: { kind: 'marigold', density: 10, colors: ['gold', 'accent'] }, music: 'dhol-celebration',
    },
    varmala: {
      id: 'cc-varmala', name: 'Varmala · Jewelled Arch', style: 'Cartoon couple', styles: ['royal', 'luxury', 'traditional'],
      description: 'A jewelled gold arch on teal velvet; the couple in varmala garlands raise their joined hands.',
      tags: 'cartoon caricature couple varmala jaimala garland jewelled gold arch teal velvet animated most awaited wedding family bride groom red lehenga sherwani',
      line: { en: 'The Most Awaited Wedding of the Family', hi: 'परिवार की सबसे प्रतीक्षित शादी', pa: 'ਪਰਿਵਾਰ ਦਾ ਸਭ ਤੋਂ ਉਡੀਕਿਆ ਵਿਆਹ' },
      fonts: { script: 'Great Vibes', head: 'Cormorant Garamond', body: 'Lora' }, // 4.0: the painted Varmala's lettering
      palettes: [
        { name: 'Teal Velvet', bg: '#fbf7f0', bg2: '#efe4d0', text: '#5c0f1c', muted: '#6e5250', accent: '#7a1424', accent2: '#0f5257', gold: '#c9a14a', onAccent: '#fff', lehenga: '#b3172b', blouse: '#9c1426', dupatta: '#c62837', kurta: '#f8f4ea', pants: '#efe8d8', safa: '#f4efe4', velvet: '#0f4c54', velvet2: '#1d6c73', gem: '#3aa6a0', arch: '#fbf7f0' },
        { name: 'Royal Wine', bg: '#fbf5f6', bg2: '#ecd9dd', text: '#4a0d1e', muted: '#6d4b55', accent: '#7d1031', accent2: '#3b1a5a', gold: '#c9a14a', onAccent: '#fff', lehenga: '#e0a526', blouse: '#c98b13', dupatta: '#f0c75e', kurta: '#fdf8ee', pants: '#efe6d3', safa: '#7d1031', velvet: '#3b1030', velvet2: '#5e1d4c', gem: '#e07a9b', arch: '#fdf8f9' },
      ],
      opener: { scene: 'curtain' }, ambient: { kind: 'marigold', density: 12, colors: ['gold', 'accent'] }, music: 'shehnai-welcome',
    },
  };
  const BY_ID = {};
  Object.keys(SCENES).forEach((k) => { SCENES[k].key = k; BY_ID[SCENES[k].id] = SCENES[k]; });
  const sceneOf = (themeId) => BY_ID[themeId] || null;
  const is = (themeId) => !!BY_ID[themeId];

  // One SVG with the whole scene: used for gallery tiles, quick look and the share card.
  function fullSVG(key, p, look) {
    const strip = (s) => s.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
    return `<svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" ${X} aria-hidden="true"><g>${strip(backdrop(key, p))}</g>
      <svg x="0" y="${key === 'scooter' ? 296 : 300}" width="360" height="${key === 'scooter' ? 330 : 340}" viewBox="0 0 400 420">${strip(coupleSVG(key, p, look))}</svg>${front(key, p) ? `<g>${strip(front(key, p))}</g>` : ''}</svg>`;
  }

  /* The opening section of the guest page: scene, big names, couple (cartoon or the
   * host's own picture), then date and place under it. `o` comes from invite.js. */
  // InviteX 4.0 (audit item 6): inside the Varmala and Palace Arch frames there is only room for the
  // line and the names, so the "invite you to celebrate" line moves under the picture.
  const SUB_BELOW = { varmala: true, dance: true };
  function heroHTML(o) {
    const s = sceneOf(o.themeId); if (!s) return '';
    const k = s.key, p = o.palette, d = o.couple || {};
    const line = o.line || s.line[o.lang] || s.line.en;
    const who = o.photo
      ? `<img class="cc-photo" src="${esc(o.photo)}" alt="" decoding="async" data-fb="parent">`
      : coupleSVG(k, p, d.look);
    return `<section class="ix-hero cc-hero cc-k-${k}" id="sec-opening" aria-label="${esc(o.title)}">
      <div class="cc-stage">
        <div class="cc-back">${backdrop(k, p)}</div>
        <div class="cc-words">
          ${o.greet || ''}
          <p class="cc-line"${o.edLine || ''}>${esc(line)}</p>
          <h1 class="ix-title cc-title"${o.edTitle || ''}>${esc(o.title)}</h1>
          ${o.sub && !SUB_BELOW[k] ? `<p class="cc-sub"${o.edSub || ''}>${esc(o.sub)}</p>` : ''}
        </div>
        <div class="cc-couple ${o.photo ? 'is-photo' : ''}">${who}</div>
        ${front(k, p) ? `<div class="cc-front">${front(k, p)}</div>` : ''}
      </div>
      <div class="ix-hero-text cc-details">${o.sub && SUB_BELOW[k] ? `<p class="ix-sub cc-sub-below"${o.edSub || ''}>${esc(o.sub)}</p>` : ''}${o.details || ''}</div>
      ${o.scroll || ''}
    </section>`;
  }

  // Small face-and-shoulders portrait of a ready couple, for the picker.
  function lookThumb(lookId, p) {
    const L = lookOf(lookId);
    return `<svg viewBox="40 60 330 260" ${X} aria-hidden="true"><rect x="40" y="60" width="330" height="260" fill="${p.bg2}"/>
      <g transform="translate(140 300)">${groom({ look: L.groom, p, pose: 'stand' })}</g><g transform="translate(272 300)">${bride({ look: L.bride, p, pose: 'stand' })}</g></svg>`;
  }

  /* Making a picture's plain background see-through (for the host's own cartoon).
   * Flood-fills from the edges through pixels close to the edge colour, then softens
   * the cut edge. Works for the white or plain backgrounds the AI is asked for, and for
   * most cartoon pictures people already have. Returns a PNG/WebP blob. */
  async function cutout(blob, opts = {}) {
    const img = await createImageBitmap(blob);
    const max = opts.max || 1100, sc = Math.min(1, max / Math.max(img.width, img.height));
    const w = Math.round(img.width * sc), h = Math.round(img.height * sc);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, 0, 0, w, h);
    const id = cx.getImageData(0, 0, w, h), d = id.data;
    // the background colour: the most common colour along the border
    const counts = new Map();
    const at = (x, y) => (y * w + x) * 4;
    const key = (i) => ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
    for (let x = 0; x < w; x += 2) { [at(x, 0), at(x, h - 1)].forEach((i) => counts.set(key(i), (counts.get(key(i)) || 0) + 1)); }
    for (let y = 0; y < h; y += 2) { [at(0, y), at(w - 1, y)].forEach((i) => counts.set(key(i), (counts.get(key(i)) || 0) + 1)); }
    let best = 0, bk = 0; counts.forEach((v, k2) => { if (v > best) { best = v; bk = k2; } });
    // the exact background colour: the average of the border pixels in that colour group
    let br = 0, bg = 0, bb = 0, bn = 0;
    const addIf = (i) => { if (key(i) === bk) { br += d[i]; bg += d[i + 1]; bb += d[i + 2]; bn++; } };
    for (let x = 0; x < w; x++) { addIf(at(x, 0)); addIf(at(x, h - 1)); }
    for (let y = 0; y < h; y++) { addIf(at(0, y)); addIf(at(w - 1, y)); }
    br /= bn || 1; bg /= bn || 1; bb /= bn || 1;
    const tol = opts.tolerance || 16; // small, so ivory clothes next to a white background are kept
    const near = (i) => { if (d[i + 3] < 20) return true; const dr = d[i] - br, dg = d[i + 1] - bg, db = d[i + 2] - bb; return dr * dr + dg * dg + db * db < tol * tol * 3; };
    const seen = new Uint8Array(w * h), stack = [];
    const push = (x, y) => { const n = y * w + x; if (!seen[n] && near(n * 4)) { seen[n] = 1; stack.push(n); } };
    for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
    for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
    let removed = 0;
    while (stack.length) {
      const n = stack.pop(), x = n % w, y = (n / w) | 0;
      d[n * 4 + 3] = 0; removed++;
      if (x > 0) push(x - 1, y); if (x < w - 1) push(x + 1, y); if (y > 0) push(x, y - 1); if (y < h - 1) push(x, y + 1);
    }
    // soften: pixels next to the removed area become half see-through
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const n = y * w + x; if (seen[n]) continue;
      if (seen[n - 1] || seen[n + 1] || seen[n - w] || seen[n + w]) d[n * 4 + 3] = Math.min(d[n * 4 + 3], 150);
    }
    cx.putImageData(id, 0, 0);
    const out = await new Promise((res) => cv.toBlob(res, 'image/webp', 0.9));
    const ok = out && out.type === 'image/webp' ? out : await new Promise((res) => cv.toBlob(res, 'image/png'));
    return { blob: ok, removed: removed / (w * h), width: w, height: h };
  }

  /* ---------------- register with the Motion Engine ---------------- */
  if (window.IXMotion) {
    Object.values(SCENES).forEach((s) => {
      IXMotion.register({
        id: s.id, name: s.name, version: '1.0.0', author: { type: 'house', name: 'InviteX Studio' },
        style: s.style, styles: s.styles, occasions: ['wedding', 'engagement', 'reception', 'anniversary'],
        tags: s.tags, description: s.description, fonts: s.fonts, palettes: s.palettes,
        art: {
          hero: (p) => fullSVG(s.key, p, LOOKS[0].id),
          divider: (p) => `<svg viewBox="0 0 200 24" ${X} aria-hidden="true"><path d="M0 12 H80 M120 12 H200" stroke="${p.gold || p.accent}" stroke-width="1"/><path d="M100 4 c-6 -2 -12 4 -6 10 l6 6 l6 -6 c6 -6 0 -12 -6 -10z" fill="${p.accent}"/></svg>`,
        },
        opener: s.opener, ambient: s.ambient, reveal: 'rise', heroPlace: 'center',
      }, { source: 'house' });
    });
  }

  window.IXCaricature = { SCENES, LOOKS, SKIN, is, sceneOf, lookOf, coupleSVG, backdrop, front, fullSVG, heroHTML, lookThumb, cutout };
})();
