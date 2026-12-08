# Premium Artistic templates (InviteX 3.2)

Layered, illustrated wedding invitations. The pilot is **Royal Rajasthan Heritage** (`pa-royal-rajasthan`). The other five approved concepts (Cinematic 3D, Watercolour Garden, Vintage Scooter, Grand Varmala, Minimalist Luxury) are now built as painted cards too: see *Royal collection* at the end. Their concept art is in [`premium-concepts/`](premium-concepts/).

## What the host gets

- The design is in the gallery like any other design. Search for *rajasthan*, *heritage*, *palace* or *jharokha*, or filter by Style → Royal or by the Premium animated filter. The tile shows a live preview.
- There are three colourways: **Maroon & Gold**, **Emerald Durbar** and **Ivory Haveli**. The host can also pick their own background, text and accent colours in *Look*, and the carved frame follows the accent colour.
- **Words** are ordinary text: the blessing above the names (step 2, *Blessing above the names*, defaulting to ॥ Shubh Vivah ॥ / ॥ शुभ विवाह ॥ / ॥ ਸ਼ੁਭ ਵਿਆਹ ॥), the names, the line under them, the family line, the date and the venue. They can be typed in step 2 or directly on the preview, in English, हिन्दी and ਪੰਜਾਬੀ. Nothing is baked into the artwork.
- **Photo:** if the host adds a main photo (*Photos, logo & music → cover*), it fills the carved arch instead of the illustrated scene.
- **Opening:** carved haveli doors (brass studs, jaali panel, ring knockers) open onto the palace scene. Then there is a slow camera push-in, the couple rises into place, the lanterns sway and glow, stars twinkle and the lake shimmers. Gold petals drift down the page.
- **Reduced motion:** phones set to *reduce motion*, *Animation: none* and print all show the finished card at once, with nothing moving.
- Sharing, RSVP, the check-in QR code, the WhatsApp card, the link preview (its own 1200×630 picture), the dashboard and payments are unchanged. The template plugs into the same paths.

## How it is built

| Layer | File | Notes |
|---|---|---|
| Lapis-to-saffron dusk sky, curled cloud bands, crescent moon, gold-leaf stars, paper grain | `img/premium/royal-rajasthan/sky.webp` | 930×1410, 47 KB |
| Lake palace (three storeys of lit jharokhas, bangaldar pavilions, chhatris, domed darbar hall, kangura battlements, ghats), Aravalli hills, lake with reflection and lotus pads, miniature-style trees | `…/palace.webp` | see-through, 45 KB |
| Marble terrace with jaali balustrade, pietra-dura inlaid floor, gold-bordered rug, brass urns of marigolds, diyas | `…/terrace.webp` | see-through, 55 KB |
| Bride and groom in profile (varmala moment): safa with sarpech and kalgi, angarkha jama with gota hem, patka, talwar, pearl strings; lehenga with three gota bands, sheer odhni, nath, maang tikka, jhumkas, chooda | `…/couple.webp` | see-through, 97 KB |
| Lanterns, stars, lake shimmer | drawn in SVG by `js/motion/heritage.js` | animated with CSS |
| Carved jharokha frame: gold vine scrolls in the spandrels, pearl-beaded arch, carved pillars with chevron shafts, lotus capitals and gem inlays | SVG, in the palette colours | recolours with the palette and the host's accent |
| Words | HTML text | editable and translatable, long names are fitted by `js/fit-names.js` |
| Small all-in-one picture | `js/motion/heritage-thumbs.js` (embedded WebP) | for gallery tiles, the WhatsApp card and print, so it works offline |
| Link preview | `…/og.jpg` | 1200×630 |

- `js/motion/heritage.js` (`window.IXHeritage`) holds the templates, the layered artwork (`artSVG`), the carved doors, the guest-page opening section (`heroHTML`) and the Motion Engine registration.
- `css/heritage.css` holds the layout, the calm motion, the reduced-motion rules and the royal styling of the rest of the card (lattice background, double gold borders, small-caps headings). The fonts are self-hosted: Cormorant SC, Tiro Devanagari and Tiro Gurmukhi.
- The Motion Engine (`js/motion/engine.js`) gained one optional hook for house designs: `art.door(palette, right)` draws custom palace doors. Designer designs cannot use it, and validation refuses it.
- `js/invite.js` renders the opening section through `IXHeritage.heroHTML` (same shape as the Cartoon Couple hero). `js/wizard.js` shows the blessing field for these templates. `functions/_middleware.js` uses the template's preview picture.

### Re-making the artwork

**Revision 3 (current):** the scene is a painted background and a see-through couple made with OpenAI image generation (`tools/premium-art/ai/generate-royal-rajasthan.mjs`, text-free prompts, hard spend cap, ledger in `tools/premium-art/ai/spend-log.json`). `tools/premium-art/ai/build-painted.sh <background.png> <couple.png>` turns the chosen pictures into `img/premium/royal-rajasthan-painted/{scene,couple,thumb}.webp`, the gallery/share/print picture in `js/motion/heritage-thumbs.js` and the link-preview `og.jpg`. The API key is never in the code or the browser: the generator runs on a server or in the cloud, where the network proxy adds it. Run it with `NODE_USE_ENV_PROXY=1` behind a proxy. The review page `preview/royal-rajasthan-compare.html` shows the old and new artwork side by side on two live phones.

**Revision 2 (kept for comparison, host preview with `&art=vector` only):** original InviteX vector art, drawn in code in `tools/premium-art/` (`miniature.js` draws the sky, palace, terrace and the couple in Rajput miniature style; `royal-rajasthan.html` picks a layer). To re-render every layer, the thumbnail and the preview picture:

```bash
bash tools/premium-art/build.sh   # needs Node + Playwright (Chromium) and Python 3 with Pillow
```

### Swapping in better artwork later (for example AI-made or commissioned)

Each layer is a separate, see-through WebP picture of a fixed size (930×1410, the 310×470 scene box at 3×). A new background or a new bride-and-groom picture of the same size can replace a file without any code change. The words, frame, motion, gallery and sharing stay the same. Revision 3 replaced the scene this way: one painted background in place of the sky, palace and terrace layers, and a painted couple layer.

## Tests

`node tests/heritage-e2e.js [outDir]` (`BROWSER=webkit` for Safari's engine, `RECORD=1` to also save an MP4 and GIF of the opening). It covers:

- registration and validation;
- the WebP layers;
- the guest page in English, Hindi and Punjabi with one colourway each (doors, layers, text, motion, no sideways scrolling);
- long names, the host's photo, the host's colour, the share-card picture, reduced motion and *Animation: none*;
- the editor (gallery search, Style filter, pick a colourway, blessing and names, live preview);
- publishing a real local invitation and replying, with the reference and the check-in QR code.

It runs in `tests/run-regression.sh browser chromium|webkit` and so in the *Staging regression* workflow. `tests/og-preview-test.mjs` checks the link-preview picture.

## Known limits

- The figures are stylised illustration in a miniature-painting style, not painted or photo-real art, and faces are simple by design. A likeness made from the couple's photos needs an image model; the 3.2 concept notes estimate the cost.
- There is one illustrated couple. Choosing skin tone, beard, glasses and outfit colours (the character studio) is planned for after the pilot. It needs the couple layer drawn per option, or an AI step.
- The scene colours (dusk sky, palace) stay the same in every colourway. Only the frame, page and text colours change.
- On short phone screens the arch shrinks (it keeps about 15rem for the words) so the blessing and the names are on the first screen. The date may need a short scroll on screens under about 720 px tall.

## Revision 2 (after the first visual review)

- New artwork in a Rajput miniature style (`tools/premium-art/miniature.js`), replacing the first, simpler drawings.
- Richer gold frame (vine scrolls, beaded arch, carved pillars, gem inlays) and a soft vignette for depth.
- Phone cover: names on the first screen (checked at 360×640, 390×664, 412×780 and 390×844 by `tests/heritage-cover-shots.js`).
- Quick look and compare now name each premium design's own opening (for example *Palace doors*) instead of falling back to *Gentle fade*.
- Punjabi dates use Gurmukhi month and weekday names when the browser has no Punjabi date names (`IX.dateBit` in `js/util.js`).

### Revision 4: complete painted cards (8 Dec 2026)

Two card formats from the owner's reference cards, each one text-free painting (`img/premium/royal-rajasthan-cards/floral.webp`, `arch.webp`, 930×1395) with the live words laid on top in fixed zones (`cards` in `js/motion/heritage.js`):

- **Floral portrait** (`card: 'floral'`): smiling couple under flowering arches with lanterns, pavilion and peacock; the blessing and names sit in the painted plaque, the message, family, date and venue on the parchment below.
- **Maroon arch** (`card: 'arch'`): scalloped gold arch with lanterns, the couple in profile at either side, peonies, paisleys and diyas; all words in the arch.

A host's invitation uses a card when `inv.design.card` is `floral` or `arch`; in the host preview `&card=floral|arch` shows it. Doors, glowing lanterns, the slow push-in, petals, the three languages, long-name fitting, sharing and RSVP work the same. The card's own ink colours are used for its words; the colourway still colours the rest of the invitation. Generate with `node tools/premium-art/ai/generate-royal-rajasthan.mjs draft|final cards`.

### Style picker and painted gate (8 Dec 2026)

- Step 1 of the editor shows **Painting style** for Royal Rajasthan: Floral portrait (first, and the default for new invitations), Maroon arch, Palace arch scene. Saved as `design.card` (`floral`, `arch`, `scene`). Invitations made before this keep the palace arch scene.
- Gallery tiles show the floral card. The share card and the WhatsApp link preview follow the host's style (`og-floral.jpg`, `og-arch.jpg`, `og.jpg`); print uses the chosen card.
- The opening gate is an AI-painted pair of palace doors (maroon and gilded, elephants, peacocks, mirror work, marigold toran), split down the centre: `img/premium/royal-rajasthan-gate/{left,right}.webp` (`tools/premium-art/ai/build-gate.sh`). The swing animation is unchanged.
- Rebuild the small pictures with `tools/premium-art/ai/build-cards.sh` and `set-thumb.py`.

### Royal collection: five more painted designs (8 Dec 2026)

Approved by the owner with a hard cap of $5 for this batch. Ten pictures were made (`IX_AI_BATCH=royal5`, high quality): **$0.64** in total, recorded call by call in `tools/premium-art/ai/spend-log.json`. The generator refuses any call that could take the batch over its cap (`IX_AI_BATCH_CAP`, default $5) and now counts the committed ledger, so earlier spend always counts.

| Design | id | Card | Opening doors |
|---|---|---|---|
| Cinematic 3D Wedding | `pa-cinematic-3d` | 3D film-style couple under a fairy-light mandap at night, marigolds, diyas, bokeh; dark glass plaque | midnight-teal velvet curtains with fairy lights |
| Watercolour Garden Romance | `pa-watercolour-garden` | watercolour couple in a wreath of roses, peonies and eucalyptus; ribbon banner | rose-covered white garden gate |
| Vintage Scooter Love Story | `pa-vintage-scooter` | retro film-poster couple on a mint scooter, sunburst sunset; ticket plaque | painted mint and mustard garage doors with a marigold toran |
| Grand Varmala Celebration | `pa-grand-varmala` | the varmala moment on a stage of marigold strands and fuchsia drapes, falling petals; gold plaque | fuchsia silk stage curtains with marigold strands |
| Contemporary Minimalist Luxury | `pa-minimalist-luxury` | embossed gold-foil line portrait on ivory cotton paper; blind-embossed panel | ivory paper doors with a gold-foil seal |

- Every card uses the layout of the approved floral card: the couple above, a blank plaque for the blessing line and the names, a blank area for the message, family line, date and venue. All of those words are live text (typed in step 2 or on the preview, in English, हिन्दी and ਪੰਜਾਬੀ). Nothing is written in the pictures.
- Each design has one painting style (`cardStyles: ['painted']`), so step 1 shows no style picker. Two colourways each colour the rest of the invitation. The host's own photo still replaces the painting.
- Files: `img/premium/royal-collection/<key>.webp` (930×1395), `<key>-gate-{left,right}.webp`, `<key>-og.jpg` (link preview), and `'<key>:painted'` in `js/motion/heritage-thumbs.js` for tiles, the share card and print. Rebuild with `tools/premium-art/ai/build-royal-collection.sh <key> <card.png> <gate.png> …`.
- Fix for all painted cards (Royal Rajasthan included): the names zone is now measured on the painting, not on the whole card, so a long message no longer pushes the names out of the plaque and over the message.
- Tests: `tests/royal-collection-e2e.js` (six designs: registration, pictures, doors, live words in three languages, edit on the preview, long names, photo, share card, reduced motion, editor), in `tests/run-regression.sh` for Chromium and WebKit. Before/after pictures: `docs/royal-collection/`.
