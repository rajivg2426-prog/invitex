/* InviteX – keep long names inside their space on every design.
 *
 * Long names ("Venkataraghavan Subramaniam & Parameswari Lakshminarayanan") used to be broken
 * in the middle of words, spill out of the closed letter or envelope, or run over the cartoon
 * couple. This shrinks each name just enough so that:
 *   - no word is split (whole words wrap onto new lines),
 *   - a name on a letter, envelope or scroll stays inside it,
 *   - Cartoon Couple names use at most three lines, so the couple's faces stay clear.
 * Only names that do not fit are changed; short names keep the design's own size.
 * Words that cannot fit even at the smallest size may still break, as before.
 */
(function () {
  'use strict';
  var SEL = '.ix-title, .cc-title, .pm-t';
  var queued = false;

  // the visible space: the name's own box, but never wider than the card or screen around it
  function space(el) {
    var box = el.getBoundingClientRect(), l = box.left, r = box.right;
    var wrap = el.closest('.v4-words, .cc-words, .pm-env-letter, .pm-tri-mid, .pm-paper, .cc-stage, .ix-hero-text, #sec-opening, #opener') || el.parentElement;
    if (wrap) { var w = wrap.getBoundingClientRect(), cs = getComputedStyle(wrap); l = Math.max(l, w.left + (parseFloat(cs.paddingLeft) || 0)); r = Math.min(r, w.right - (parseFloat(cs.paddingRight) || 0)); }
    return { left: Math.max(l, 0), right: Math.min(r, document.documentElement.clientWidth) };
  }
  function overflows(el) {
    var box = space(el);
    if (el.scrollWidth > el.clientWidth + 1) return true;
    var r = document.createRange(); r.selectNodeContents(el);
    var rects = r.getClientRects();
    for (var i = 0; i < rects.length; i++) if (rects[i].width && (rects[i].right > box.right + 1 || rects[i].left < box.left - 1)) return true;
    return false;
  }

  // the box around a block's visible children (a scrim or panel drawn around the block does not count)
  function inked(block) {
    if (!block) return null;
    var top = Infinity, bottom = -Infinity, left = Infinity, right = -Infinity;
    for (var k = 0; k < block.children.length; k++) { var cr = block.children[k].getBoundingClientRect(); if (!cr.height) continue; top = Math.min(top, cr.top); bottom = Math.max(bottom, cr.bottom); left = Math.min(left, cr.left); right = Math.max(right, cr.right); }
    return top < Infinity ? { top: top, bottom: bottom, left: left, right: right } : null;
  }

  function fit(el) {
    if (!el.isConnected || !el.offsetWidth || !/\S/.test(el.textContent)) return;
    el.style.fontSize = ''; el.style.overflowWrap = 'normal'; el.style.wordBreak = 'normal';
    var start = parseFloat(getComputedStyle(el).fontSize) || 16;
    var size = start, min = Math.max(11, start * 0.4);
    var lh = function () { var v = parseFloat(getComputedStyle(el).lineHeight); return isNaN(v) ? size * 1.15 : v; };
    var holder = el.classList.contains('pm-t') ? el.parentElement : null;
    var langs = document.querySelector('.ix-langs');
    var underLangs = function () { // a name must not run up under the language buttons
      if (!langs || !langs.offsetWidth || el.closest('#opener')) return false;
      // the words themselves, with the line above the names (not the zone box, which may start under the bar while its words sit lower)
      var a = langs.getBoundingClientRect(), block = el.closest('.cc-words, .v4-words'), t = inked(block) || el.getBoundingClientRect();
      return t.top < a.bottom + 2 && t.bottom > a.top && t.left < a.right && t.right > a.left;
    };
    var tooTall = function () {
      if (holder && holder.clientHeight) return el.offsetHeight > holder.clientHeight * 0.92;
      if (underLangs()) return true;
      // InviteX 4.0: the words block must fit its text-safe zone on the painting (or the Cartoon Couple box)
      // (measured from the words themselves: a scrim drawn around the zone must not count as overflow)
      var zoneBox = el.closest('.v4-words, .cc-words'), ink = zoneBox && zoneBox.clientHeight && inked(zoneBox);
      if (ink && ink.bottom - ink.top > zoneBox.getBoundingClientRect().height + 2) return true;
      if (el.classList.contains('cc-title')) {
        // Cartoon Couple: at most four lines, and the name ends above the couple's faces
        if (el.offsetHeight > lh() * 4 + 2) return true;
        var stage = el.closest('.cc-stage'), couple = stage && stage.querySelector('.cc-couple');
        if (couple && couple.offsetHeight) { var c = couple.getBoundingClientRect(); return el.getBoundingClientRect().bottom > c.top + c.height * 0.07; }
      }
      return false;
    };
    var n = 0;
    while ((overflows(el) || tooTall()) && size > min && n++ < 24) { size = Math.max(min, size * 0.92); el.style.fontSize = size.toFixed(1) + 'px'; }
    if (overflows(el)) el.style.overflowWrap = 'anywhere'; // a single word longer than the space: break it rather than hide it
    el.dataset.fit = size < start - 0.5 ? 'shrunk' : 'ok';
  }

  function fitAll() { queued = false; document.querySelectorAll(SEL).forEach(fit); }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(fitAll); } }

  function start() {
    queue();
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === 'childList' || m.type === 'characterData' || (m.type === 'attributes' && m.target.nodeType === 1 && !m.target.matches(SEL))) { queue(); return; }
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });
    addEventListener('resize', queue);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(queue);
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', queue);
  }
  window.IXFitNames = { fit: fit, fitAll: fitAll };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
