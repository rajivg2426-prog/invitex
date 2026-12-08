# Reel video (Instagram Reels & WhatsApp Status)

**Where:** Share page → **Reel video** card (next to *Image & print*). Code: `js/reel.js`, wired up in `js/dashboard.js` (`reelCardHTML`, `wireReel`).

## What the host does

1. Pick a **length** (15, 20 or 30 seconds), a **style** (Photo slideshow, Photo collage, or Design only) and **music** (the invitation's own track, any library track, or none). A silent live preview plays straight away.
2. Press **Make reel video**. A progress bar shows while the video is made; it takes about as long as the reel itself on a laptop (8 s for a 15 s reel in tests), a little longer on older phones. **Cancel** stops it.
3. **Share video**: on a phone the share sheet sends the video together with the invitation message and link (WhatsApp, WhatsApp Status, Instagram…), and the message is also copied. On a computer the video is saved and the message copied. **Download video** and **Copy caption with link** are there too.

Instagram does not make links inside a reel clickable, so the card tells the host to paste the link in the caption or bio. On WhatsApp Status the link in the caption can be tapped.

## What is in the reel

1080×1920, 30 fps, H.264 video and AAC sound in an MP4 (what Instagram and WhatsApp accept), about 4 Mbit/s: 15 s ≈ 5 MB, 30 s ≈ 9–10 MB (under WhatsApp's 16 MB).

1. **Names**: the InviteX 4.0 painting slowly zooming (or the design's colours and motif for older designs), with the painted couple/figure in front where the design has one; the family line, names, subtitle and main date rise in on a paper panel.
2. **Photos**: cover, gallery and host photos (up to 8) as a slideshow with slow zoom and pan and their captions, or as collages of up to three. With no photos (or *Design only*): the welcome line and host names.
3. **Events**: one scene per event (up to 2 in 20 s, 3 in 30 s; the main event, e.g. the wedding ceremony, is always included), or the main event and "and N more celebrations" in 15 s.
4. **End card**: "You're invited", the names, a pulsing *Tap the link to RSVP* button and the link.

Gold sparkles drift over everything; music fades in and out. All words follow the language picked on the Share page (English, हिन्दी, ਪੰਜਾਬੀ). Panel ink colours are checked for contrast against the panel.

## How it is made (no server, no cost)

Everything runs in the host's browser. Frames are drawn on a canvas and encoded with WebCodecs, then put into an MP4 by **Mediabunny** (`js/vendor/mediabunny/`, MPL-2.0, ~250 KB, loaded only when *Make reel video* is pressed). Browsers without their own AAC encoder (Firefox, Linux Chromium) load a WebAssembly AAC encoder (~1.1 MB) the first time. Photos never leave the device.

Browsers without WebCodecs H.264 fall back to recording the canvas in real time (MediaRecorder). If that browser can only record WebM, the host is told that Instagram/WhatsApp may not accept it and to use Chrome, Edge or Safari.

Photos served from another site without permission to be used in a canvas are left out (they would block the video), rather than failing the whole reel.

## Tests

`node tests/reel-e2e.js` serves the site through Playwright (over https so WebCodecs is on), makes a 15 s slideshow, a 30 s collage, a 20 s reel on the painted Varmala design and a 20 s design-only birthday reel, and checks each file with ffprobe: H.264 1080×1920, AAC sound, the right length, under 16 MB, no page errors, and no sideways scrolling on a phone. Stills and the videos are written to `tests/e2e-output/reel/`.

## Not in this version

The dancing cartoon couple animations (they are CSS animations on the guest page and would need redrawing for the canvas). Painted cartoon designs (Varmala, Scooter, Dance, Ghar) already show their painted couple in the reel.
