/* InviteX QR scanning for guest check-in.
 *
 * Why this exists: check-in used to rely only on the browser's built-in BarcodeDetector.
 * That API is missing on iPhone Safari and Firefox, and on many Android phones (Samsung
 * Internet, Chrome without an up-to-date Google Play Services barcode module) it exists but
 * never returns a code, with every error swallowed. The camera also ran at the browser's
 * default 640×480 with no focus control, which is too blurry for a QR shown on a phone screen.
 *
 * Here three decoders are tried in order on every frame, so at least one always works:
 *   1. ZXing (zxing-cpp compiled to WebAssembly, js/vendor/zxing/) – the main engine
 *   2. the browser's BarcodeDetector – only when it says it supports QR codes
 *   3. jsQR (pure JavaScript, js/vendor/jsQR.js) – used if WebAssembly can't load
 * The engines are loaded only when a host opens the scanner, so the rest of the app is not slowed.
 *
 *   IX.qrScan.decodeImageData(imageData)   -> Promise<string|null>
 *   IX.qrScan.decodeFile(file)             -> Promise<string|null>   (photo / screenshot upload)
 *   IX.qrScan.startCamera(video, { onCode, onStatus }) -> Promise<controller>
 *   IX.qrScan.parseCheckin(text)           -> same as IX.checkin.parse (js/checkin.js)
 */
(function () {
  'use strict';
  const IX = window.IX || (window.IX = {});
  const here = (() => {
    const s = document.currentScript && document.currentScript.src;
    return s ? s.replace(/[^/]*$/, '') : 'js/';
  })();

  const loadScript = (src) => new Promise((res, rej) => {
    const el = document.createElement('script');
    el.src = src; el.async = true;
    el.onload = () => res(); el.onerror = () => rej(new Error('Could not load ' + src));
    document.head.appendChild(el);
  });

  /* ---------- engines ---------- */
  const E = { zxing: null, native: null, jsqr: null, ready: null, used: '' };

  async function loadZXing() {
    if (!window.ZXingWASM) await loadScript(here + 'vendor/zxing/zxing-reader.js');
    const Z = window.ZXingWASM;
    if (!Z || typeof WebAssembly !== 'object') throw new Error('WebAssembly unavailable');
    // Serve the .wasm from this site, never from a CDN.
    await Z.prepareZXingModule({
      overrides: { locateFile: (p, prefix) => (p.endsWith('.wasm') ? here + 'vendor/zxing/' + p : prefix + p) },
      fireImmediately: true,
    });
    const opts = { formats: ['QRCode'], tryHarder: true, tryInvert: true, tryRotate: true, tryDownscale: true, maxNumberOfSymbols: 1 };
    return async (img) => {
      const r = await Z.readBarcodes(img, opts);
      const hit = r && r.find((x) => x.isValid && x.text);
      return hit ? hit.text : null;
    };
  }
  async function loadNative() {
    if (!('BarcodeDetector' in window)) return null;
    try {
      const f = window.BarcodeDetector.getSupportedFormats ? await window.BarcodeDetector.getSupportedFormats() : ['qr_code'];
      if (!f.includes('qr_code')) return null; // e.g. Samsung Internet / phones without the Play Services module
      const det = new window.BarcodeDetector({ formats: ['qr_code'] });
      return async (src) => { const c = await det.detect(src); return c.length ? c[0].rawValue : null; };
    } catch (e) { return null; }
  }
  async function loadJsQR() {
    if (!window.jsQR) await loadScript(here + 'vendor/jsQR.js');
    return (img) => { const r = window.jsQR(img.data, img.width, img.height, { inversionAttempts: 'attemptBoth' }); return r && r.data ? r.data : null; };
  }

  function ensureEngines() {
    if (E.ready) return E.ready;
    E.ready = (async () => {
      const [z, n] = await Promise.allSettled([loadZXing(), loadNative()]);
      E.zxing = z.status === 'fulfilled' ? z.value : null;
      E.native = n.status === 'fulfilled' ? n.value : null;
      if (z.status === 'rejected' && window.console) console.warn('InviteX scanner: ZXing failed to load, using fallback.', z.reason);
      if (!E.zxing) { try { E.jsqr = await loadJsQR(); } catch (e) { E.jsqr = null; } }
      if (!E.zxing && !E.native && !E.jsqr) { E.ready = null; throw new Error('No QR decoder could be loaded. Check the internet connection and reload.'); }
      return engineNames();
    })();
    return E.ready;
  }
  const engineNames = () => [E.zxing && 'ZXing', E.native && 'BarcodeDetector', E.jsqr && 'jsQR'].filter(Boolean);

  // canvas: the frame already drawn; img: its ImageData
  async function decodeAll(canvas, img) {
    if (E.zxing) { try { const t = await E.zxing(img); if (t) { E.used = 'ZXing'; return t; } } catch (e) { /* next */ } }
    if (E.native) { try { const t = await E.native(canvas); if (t) { E.used = 'BarcodeDetector'; return t; } } catch (e) { /* next */ } }
    if (E.jsqr) { try { const t = E.jsqr(img); if (t) { E.used = 'jsQR'; return t; } } catch (e) { /* none */ } }
    return null;
  }

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    return c;
  }
  const ctx2d = (c) => c.getContext('2d', { willReadFrequently: true });

  async function decodeImageData(img) {
    await ensureEngines();
    const c = makeCanvas(img.width, img.height);
    ctx2d(c).putImageData(img, 0, 0);
    return decodeAll(c, img);
  }

  // Try a picture at a few sizes: phone photos are 12 MP and decoders do best around 1000–1600 px.
  async function decodeSource(src, sw, sh) {
    await ensureEngines();
    const sizes = [1600, 1000, 640, 2400].filter((s, i) => i === 0 || s < Math.max(sw, sh));
    for (const max of sizes) {
      const k = Math.min(1, max / Math.max(sw, sh));
      const c = makeCanvas(sw * k, sh * k);
      const g = ctx2d(c);
      g.imageSmoothingQuality = 'high';
      g.drawImage(src, 0, 0, c.width, c.height);
      const t = await decodeAll(c, g.getImageData(0, 0, c.width, c.height));
      if (t) return t;
    }
    return null;
  }

  async function decodeFile(file) {
    if (!file) return null;
    let src, w, h, url;
    try {
      if (window.createImageBitmap) {
        try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { src = await createImageBitmap(file); }
        w = src.width; h = src.height;
      } else throw new Error('no createImageBitmap');
    } catch (e) {
      url = URL.createObjectURL(file);
      src = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('This file is not a picture the browser can open.')); i.src = url; });
      w = src.naturalWidth; h = src.naturalHeight;
    }
    try { return await decodeSource(src, w, h); } finally { if (url) URL.revokeObjectURL(url); if (src && src.close) src.close(); }
  }

  /* ---------- InviteX check-in codes ---------- */
  // One parser for every way in: js/checkin.js (IX.checkin.parse).
  const parseCheckin = (text) => IX.checkin.parse(text);

  /* ---------- camera ---------- */
  function cameraError(e) {
    const n = e && e.name;
    if (!window.isSecureContext) return 'The camera only works on a secure (https://) address.';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return 'This browser cannot use the camera. Upload a photo of the QR code or type the reference instead.';
    if (n === 'NotAllowedError' || n === 'SecurityError') return 'Camera permission was blocked. Allow the camera for this site in the browser settings, then tap “Start scanning” again. You can also upload a photo or type the reference.';
    if (n === 'NotFoundError' || n === 'OverconstrainedError') return 'No camera was found on this device. Upload a photo of the QR code or type the reference.';
    if (n === 'NotReadableError' || n === 'AbortError') return 'The camera is being used by another app. Close it and try again.';
    return 'Could not start the camera' + (e && e.message ? ': ' + e.message : '.');
  }

  async function openStream() {
    const tries = [
      { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false },
      { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false },
      { video: { facingMode: 'environment' }, audio: false },
      { video: true, audio: false },
    ];
    let last;
    for (const c of tries) {
      try { return await navigator.mediaDevices.getUserMedia(c); } catch (e) {
        last = e;
        if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError' || e.name === 'NotReadableError')) break;
      }
    }
    throw last || new Error('No camera');
  }

  // Continuous autofocus / exposure where the browser supports it (Android Chrome, Samsung Internet).
  // iPhone Safari focuses automatically and does not expose these settings.
  async function tuneTrack(track) {
    const caps = (track.getCapabilities && track.getCapabilities()) || {};
    const adv = {};
    if (Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) adv.focusMode = 'continuous';
    if (Array.isArray(caps.exposureMode) && caps.exposureMode.includes('continuous')) adv.exposureMode = 'continuous';
    if (Array.isArray(caps.whiteBalanceMode) && caps.whiteBalanceMode.includes('continuous')) adv.whiteBalanceMode = 'continuous';
    if (Object.keys(adv).length) { try { await track.applyConstraints({ advanced: [adv] }); } catch (e) { /* not fatal */ } }
    return { autofocus: adv.focusMode === 'continuous', torch: !!caps.torch, zoom: caps.zoom || null };
  }

  /**
   * Starts the camera in `video` and scans continuously. onCode(text) is called for every
   * distinct code (the same code is ignored for `repeatMs`). Returns { stop, pause, resume, setTorch, info }.
   */
  async function startCamera(video, { onCode, onStatus = () => {}, repeatMs = 0, frameBox = 0.8 } = {}) {
    onStatus('starting', 'Starting camera…');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.isSecureContext) throw Object.assign(new Error(cameraError()), { friendly: true });
    let stream;
    const enginesP = ensureEngines(); // load decoders while the permission prompt is up
    enginesP.catch(() => {});
    try { stream = await openStream(); } catch (e) { throw Object.assign(new Error(cameraError(e)), { friendly: true, cause: e }); }
    const track = stream.getVideoTracks()[0];
    let stopped = false, paused = false, timer = 0, busy = false;
    const stop = () => {
      if (stopped) return;
      stopped = true; clearTimeout(timer);
      stream.getTracks().forEach((t) => t.stop());
      try { video.pause(); } catch (e) { /* */ }
      video.srcObject = null;
    };
    try {
      video.setAttribute('playsinline', ''); video.setAttribute('muted', ''); video.muted = true; video.autoplay = true;
      video.srcObject = stream;
      await video.play().catch(() => {});
      const info = await tuneTrack(track);
      const st = (track.getSettings && track.getSettings()) || {};
      // numbers for the staging diagnostics panel (no personal data)
      info.stats = { frames: 0, detections: 0, decodeMs: 0, lastDecodeMs: 0, width: st.width || 0, height: st.height || 0, facingMode: st.facingMode || '', focusMode: st.focusMode || '', label: track.label ? track.label.replace(/[^\w\s(),.-]/g, '').slice(0, 60) : '', startedAt: Date.now(), firstFrameAt: 0, lastDetectAt: 0, lastEngine: '' };
      onStatus('loading', 'Loading the QR reader…');
      const engines = await enginesP;
      info.engines = engines;
      let frame = 0, lastText = '', lastAt = 0, lastHint = 0, firstFrameAt = 0;
      const canvas = makeCanvas(2, 2), g = ctx2d(canvas);
      onStatus('scanning', 'Point the camera at the guest’s QR code. Hold the phone steady about 15–30 cm away.');
      const tick = async () => {
        if (stopped) return;
        timer = setTimeout(tick, 90);
        if (paused || busy || video.readyState < 2 || !video.videoWidth) return;
        busy = true;
        try {
          if (!firstFrameAt) firstFrameAt = Date.now();
          const vw = video.videoWidth, vh = video.videoHeight;
          // Alternate between the framed centre (sharper, what the host aims at) and the whole picture.
          const full = frame++ % 3 === 2;
          const side = Math.min(vw, vh) * (full ? 1 : frameBox);
          const sx = full ? 0 : (vw - side) / 2, sy = full ? 0 : (vh - side) / 2;
          const sw = full ? vw : side, sh = full ? vh : side;
          const k = Math.min(1, (full ? 1280 : 900) / Math.max(sw, sh));
          const cw = Math.round(sw * k), ch = Math.round(sh * k);
          if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
          g.drawImage(video, sx, sy, sw, sh, 0, 0, cw, ch);
          const d0 = performance.now();
          const text = await decodeAll(canvas, g.getImageData(0, 0, cw, ch));
          const S = info.stats;
          S.frames++; S.lastDecodeMs = Math.round(performance.now() - d0); S.decodeMs = Math.round((S.decodeMs * (S.frames - 1) + S.lastDecodeMs) / S.frames);
          S.width = vw; S.height = vh; if (!S.firstFrameAt) S.firstFrameAt = Date.now();
          if (stopped || paused) return;
          const now = Date.now();
          if (text) {
            S.detections++; S.lastDetectAt = now; S.lastEngine = E.used;
            if (text !== lastText || now - lastAt > repeatMs) { lastText = text; lastAt = now; onCode(text, E.used); }
            else lastAt = now;
          } else if (now - firstFrameAt > 8000 && now - lastHint > 8000 && now - lastAt > 8000) {
            lastHint = now;
            onStatus('hint', 'Still looking… Fill the frame with the QR code, turn up the guest’s screen brightness, and avoid glare. Or use “Scan from photo”.');
          }
        } catch (e) { /* a bad frame – keep going */ } finally { busy = false; }
      };
      tick();
      return {
        stop, info,
        pause() { paused = true; }, resume() { paused = false; },
        get running() { return !stopped; },
        async setTorch(on) { try { await track.applyConstraints({ advanced: [{ torch: !!on }] }); return true; } catch (e) { return false; } },
      };
    } catch (e) { stop(); throw e; }
  }

  IX.qrScan = { _E: E, ensureEngines, engineNames, decodeImageData, decodeFile, decodeSource, startCamera, parseCheckin, cameraError, get lastEngine() { return E.used; } };
})();
