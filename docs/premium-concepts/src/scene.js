/* Scene helpers shared by the six concept pages */
(function (g) {
  const A = g.Art, f = A.f;
  // pointed Mughal arch outline
  function archPath(x0, x1, ys, ytop, yb) {
    const cx = (x0 + x1) / 2;
    return `M${x0} ${yb} L${x0} ${ys} C${x0} ${ys - (ys - ytop) * 0.62} ${cx - (x1 - x0) * 0.18} ${ytop + 18} ${cx} ${ytop} C${cx + (x1 - x0) * 0.18} ${ytop + 18} ${x1} ${ys - (ys - ytop) * 0.62} ${x1} ${ys} L${x1} ${yb}Z`;
  }
  function archCusps(x0, x1, ys, ytop, r, fill, n = 13) {
    const cx = (x0 + x1) / 2; let s = '';
    const bez = (t, p0, p1, p2, p3) => (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3;
    for (let side = 0; side < 2; side++) for (let i = 1; i < n; i++) {
      const t = i / n;
      const X = side ? [x1, x1, cx + (x1 - x0) * 0.18, cx] : [x0, x0, cx - (x1 - x0) * 0.18, cx];
      const Y = [ys, ys - (ys - ytop) * 0.62, ytop + 18, ytop];
      s += `<circle cx="${f(bez(t, ...X))}" cy="${f(bez(t, ...Y))}" r="${r}" fill="${fill}"/>`;
    }
    return s;
  }
  function chhatri(x, y, w, col) {
    return `<g fill="${col}"><rect x="${x - w / 2}" y="${y - w * 0.55}" width="${w}" height="${w * 0.55}"/><path d="M${x - w * 0.62} ${y - w * 0.55} L${x + w * 0.62} ${y - w * 0.55} L${x + w * 0.5} ${y - w * 0.7} L${x - w * 0.5} ${y - w * 0.7}Z"/><path d="M${x - w * 0.45} ${y - w * 0.7} C${x - w * 0.45} ${y - w * 1.25} ${x + w * 0.45} ${y - w * 1.25} ${x + w * 0.45} ${y - w * 0.7}Z"/><rect x="${x - 0.8}" y="${y - w * 1.45}" width="1.6" height="${w * 0.3}"/></g>`;
  }
  function palace(x, y, s, col, win) {
    let o = `<g transform="translate(${x} ${y}) scale(${s})" >`;
    o += `<path d="M-160 0 L-160 -40 L-120 -40 L-120 -70 L-60 -70 L-60 -95 L60 -95 L60 -70 L120 -70 L120 -45 L160 -45 L160 0Z" fill="${col}"/>`;
    o += chhatri(-140, -40, 18, col) + chhatri(-90, -70, 22, col) + chhatri(-40, -95, 20, col) + chhatri(0, -95, 34, col) + chhatri(40, -95, 20, col) + chhatri(90, -70, 22, col) + chhatri(140, -45, 18, col);
    if (win) for (let r = 0; r < 3; r++) for (let i = -7; i <= 7; i++) { const yy = -18 - r * 24; if (r > 0 && Math.abs(i) > 5) continue; if (r > 1 && Math.abs(i) > 2) continue; o += `<path d="M${i * 20 - 4} ${yy} L${i * 20 - 4} ${yy - 8} Q${i * 20} ${yy - 14} ${i * 20 + 4} ${yy - 8} L${i * 20 + 4} ${yy}Z" fill="${win}" opacity="${0.6 + A.rnd() * 0.4}"/>`; }
    return o + '</g>';
  }
  function cypress(x, y, h, col) {
    return `<path d="M${x} ${y - h} C${x + h * 0.12} ${y - h * 0.7} ${x + h * 0.13} ${y - h * 0.2} ${x + h * 0.06} ${y} L${x - h * 0.06} ${y} C${x - h * 0.13} ${y - h * 0.2} ${x - h * 0.12} ${y - h * 0.7} ${x} ${y - h}Z" fill="${col}"/>`;
  }
  function topbar(opts) {
    return `<div class="topbar"><div class="lang" style="background:${opts.bg};border:1px solid ${opts.border}"><span style="background:${opts.on};color:${opts.onText}">English</span><span style="color:${opts.text}">${opts.second || 'हिन्दी'}</span></div><div class="music" style="background:${opts.bg};border:1px solid ${opts.border};color:${opts.text}">♪</div></div>`;
  }
  function corner(x, y, rot, col) {
    return `<g transform="translate(${x} ${y}) rotate(${rot})" fill="none" stroke="${col}" stroke-width="1.2"><path d="M0 40 L0 0 L40 0"/><path d="M6 34 L6 6 L34 6"/><path d="M6 6 C20 10 26 22 22 34 C16 26 12 18 6 6Z" fill="${col}" opacity="0.8"/><circle cx="14" cy="14" r="2.4" fill="${col}"/></g>`;
  }
  g.Scene = { archPath, archCusps, chhatri, palace, cypress, topbar, corner };
})(window);
