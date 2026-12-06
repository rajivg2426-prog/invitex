# Premium Artistic templates (InviteX 3.2)

Layered, illustrated wedding invitations. The pilot is **Royal Rajasthan Heritage** (`pa-royal-rajasthan`). The other five approved concepts (Cinematic 3D, Watercolour Garden, Vintage Scooter, Grand Varmala, Minimalist Luxury) follow the same pattern after the pilot is approved. Their concept art is in [`premium-concepts/`](premium-concepts/).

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
| Sky, stars, sun glow | `img/premium/royal-rajasthan/sky.webp` | 930×1410, 7 KB |
| Palace, lake and reflection, cypress trees | `…/palace.webp` | see-through, 21 KB |
| Terrace, balustrade, tiled floor | `…/terrace.webp` | see-through, 25 KB |
| Bride and groom | `…/couple.webp` | see-through, 72 KB |
| Lanterns, stars, lake shimmer | drawn in SVG by `js/motion/heritage.js` | animated with CSS |
| Carved jharokha frame and pillars | SVG, in the palette colours | recolours with the palette and the host's accent |
| Words | HTML text | editable and translatable, long names are fitted by `js/fit-names.js` |
| Small all-in-one picture | `js/motion/heritage-thumbs.js` (embedded WebP) | for gallery tiles, the WhatsApp card and print, so it works offline |
| Link preview | `…/og.jpg` | 1200×630 |

- `js/motion/heritage.js` (`window.IXHeritage`) holds the templates, the layered artwork (`artSVG`), the carved doors, the guest-page opening section (`heroHTML`) and the Motion Engine registration.
- `css/heritage.css` holds the layout, the calm motion, the reduced-motion rules and the royal styling of the rest of the card (lattice background, double gold borders, small-caps headings). The fonts are self-hosted: Cormorant SC, Tiro Devanagari and Tiro Gurmukhi.
- The Motion Engine (`js/motion/engine.js`) gained one optional hook for house designs: `art.door(palette, right)` draws custom palace doors. Designer designs cannot use it, and validation refuses it.
- `js/invite.js` renders the opening section through `IXHeritage.heroHTML` (same shape as the Cartoon Couple hero). `js/wizard.js` shows the blessing field for these templates. `functions/_middleware.js` uses the template's preview picture.

### Re-making the artwork

The artwork is original InviteX vector art, drawn in code in `tools/premium-art/` (`art.js` holds the figures, `scene.js` the palace pieces, `royal-rajasthan.html` the layers). To re-render every layer, the thumbnail and the preview picture:

```bash
bash tools/premium-art/build.sh   # needs Node + Playwright (Chromium) and Python 3 with Pillow
```

### Swapping in better artwork later (for example AI-made or commissioned)

Each layer is a separate, see-through WebP picture of a fixed size (930×1410, the 310×470 scene box at 3×). A new background or a new bride-and-groom picture of the same size can replace a file without any code change. The words, frame, motion, gallery and sharing stay the same. No paid AI was used for this pilot.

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
