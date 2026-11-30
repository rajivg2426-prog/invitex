/* InviteX guest check-in engine: one path for the live camera, a scanned photo and a typed reference.
 *
 *   IX.checkin.parse(input)                      -> { ok, ref, slug, from } | { ok:false, reason }
 *   IX.checkin.run({ store, inv, input, undo, source }) -> Promise<outcome>
 *
 * outcome.kind is one of
 *   checked_in | already | undone | not_attending   (the database confirmed it; outcome.rsvp is the saved row)
 *   invalid | malformed | invite_link | other_event | not_found | auth | network | error
 * Nothing is reported as checked in unless store.checkIn returned the updated row.
 *
 * The database (Row Level Security in supabase/schema.sql) is what limits a host to their own
 * invitations; this engine adds: the pass must name this invitation, the host must still be signed
 * in, one request per reference at a time (repeated camera callbacks can't double-record), and a
 * timeout so a stalled connection becomes "Network error – please retry" instead of hanging.
 */
(function () {
  'use strict';
  const IX = window.IX || (window.IX = {});
  const REF = /^IVX-[A-Z0-9]{4,12}$/;
  const TIMEOUT_MS = 15000;

  // Decoders and phones add odd characters: BOM, zero-width spaces, NULs, line breaks, URL encoding.
  function clean(text) {
    let s = String(text == null ? '' : text).replace(/[\u0000-\u001f\u007f​-‏⁠﻿]/g, '').trim();
    if (/%[0-9a-f]{2}/i.test(s)) { try { s = decodeURIComponent(s); } catch (e) { /* keep as is */ } }
    return s.trim();
  }

  function parse(input) {
    const s = clean(input);
    if (!s) return { ok: false, reason: 'empty', text: s };
    // the guest pass: IVX:<link name>:<reference>
    let m = s.match(/^IVX:([^:\s]*):\s*([A-Za-z0-9-]+)$/i);
    if (m) {
      const ref = m[2].toUpperCase();
      return REF.test(ref) ? { ok: true, ref, slug: m[1].toLowerCase(), from: 'pass', text: s } : { ok: false, reason: 'malformed', ref, text: s };
    }
    // a reference on its own (typed, or a QR of just the reference); "ivx 7k2m9q" and "IVX7K2M9Q" too
    m = s.match(/^IVX[-\s]?([A-Za-z0-9]{4,12})$/i);
    if (m) return { ok: true, ref: 'IVX-' + m[1].toUpperCase(), slug: '', from: 'ref', text: s };
    if (/^IVX[-:]/i.test(s)) return { ok: false, reason: 'malformed', text: s };
    // a link that carries a reference (?ref=IVX-…)
    m = s.match(/[?&#](?:ref|r)=(IVX-[A-Za-z0-9]{4,12})\b/i);
    if (m) return { ok: true, ref: m[1].toUpperCase(), slug: ((s.match(/[?&]i=([^&#]+)/) || [])[1] || '').toLowerCase(), from: 'link', text: s };
    if (/^https?:\/\//i.test(s) && /invite/i.test(s)) return { ok: false, reason: 'invite_link', text: s };
    return { ok: false, reason: 'invalid', text: s };
  }

  function classify(e) {
    const msg = String((e && e.message) || e || '');
    if (e && e.code === 'timeout') return 'network';
    if (/Failed to fetch|NetworkError|Load failed|network|ERR_|timed? ?out|AbortError|offline/i.test(msg) || (typeof navigator !== 'undefined' && navigator.onLine === false)) return 'network';
    if (/JWT|jwt|401|not authenticated|sign in|session|PGRST301|invalid claim/i.test(msg)) return 'auth';
    if (/multiple \(or no\) rows|PGRST116|row-level security|permission denied/i.test(msg)) return 'auth';
    return 'error';
  }

  const withTimeout = (p, ms) => new Promise((res, rej) => {
    const t = setTimeout(() => rej(Object.assign(new Error('The server did not answer in ' + Math.round(ms / 1000) + ' seconds.'), { code: 'timeout' })), ms);
    p.then((v) => { clearTimeout(t); res(v); }, (e) => { clearTimeout(t); rej(e); });
  });

  const inflight = new Map(); // ref|undo -> promise: the same pass seen many times = one request

  async function run({ store, inv, input, undo = false, source = 'manual', timeoutMs = TIMEOUT_MS }) {
    const t0 = (typeof performance !== 'undefined' ? performance : Date).now();
    const done = (o) => Object.assign(o, { source, ms: Math.round((typeof performance !== 'undefined' ? performance : Date).now() - t0) });
    const p = parse(input);
    if (!p.ok) return done({ kind: p.reason === 'empty' ? 'invalid' : p.reason, ref: p.ref || '', parsed: p });
    if (p.slug && inv.slug && p.slug !== String(inv.slug).toLowerCase()) return done({ kind: 'other_event', ref: p.ref, parsed: p });
    const key = inv.id + '|' + p.ref + '|' + (undo ? 'u' : 'c');
    if (inflight.has(key)) { const o = await inflight.get(key); return done({ ...o, joined: true }); }
    const job = (async () => {
      try {
        if (store.sessionOk && !(await withTimeout(store.sessionOk(), timeoutMs))) return { kind: 'auth', ref: p.ref, parsed: p, error: 'Your sign-in has expired.' };
        const r = await withTimeout(store.checkIn(inv.id, p.ref, undo), timeoutMs);
        if (!r || !r.ok) return { kind: p.slug && inv.slug && p.slug !== inv.slug ? 'other_event' : 'not_found', ref: p.ref, parsed: p, error: (r && r.error) || '' };
        const kind = undo ? 'undone' : r.already ? 'already' : r.rsvp.status !== 'yes' ? 'not_attending' : 'checked_in';
        return { kind, ref: p.ref, parsed: p, rsvp: r.rsvp };
      } catch (e) {
        return { kind: classify(e), ref: p.ref, parsed: p, error: String((e && e.message) || e) };
      }
    })();
    inflight.set(key, job);
    try { return done({ ...(await job) }); } finally { inflight.delete(key); }
  }

  IX.checkin = { parse, run, clean, classify, REF };
})();
