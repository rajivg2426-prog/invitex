# InviteX 4.0 — premium design system and pilot templates

Status: **four pilots waiting for the owner's visual approval** (Ivory Heirloom, Varmala, Candy Celebration,
Executive Reveal). The other 12 templates keep their current artwork until the pilots are approved; they
already get every Phase A fix below.

## What changed for every design (Phase A, design audit of 8 December 2026)

| # | Audit recommendation | Where |
|---|---|---|
| 1 | Nothing wider than the screen. `overflow-x: clip` on the page; the Slide and Zoom reveals start inside the screen (14 px / 97 %) instead of 16–36 px past it. The overflow tests now measure against the viewport the test asked for, not the page's own width. | `css/design-system.css`, `tests/premium-audit-e2e.js`, `tests/v4-design-e2e.js` |
| 2 | Accessible text-only accent shades. `IXDS.tokens(palette)` derives `--accent-text`, `--gold-text`, `--muted-text` (5:1 against both page colours, a little headroom over 4.5:1 because words often sit over artwork) and `--accent-btn` (4.5:1 with the button label). Artwork keeps the original colours. | `js/design-system.js`, `css/design-system.css` |
| 3 | Reply, Directions and Contact host directly under the names, date and venue on every design. Contact opens Call and WhatsApp. Buttons only show when they have somewhere to go. | `js/invite.js` (`quickActions`) |
| 4 | The closed screen shows the names, the date and the venue before the guest taps Open. | `js/invite.js` (`closedFacts`), `js/motion/engine.js`, `js/motion/v4.js` |
| 5 | Decorative motion stops 8 seconds after the page or the card appears, or as soon as the guest scrolls past the opening screen. The falling/twinkling layer fades out; looping decoration stops. Reduced motion: no loops at all. | `IXDS.calm()`, `css/design-system.css` |
| 6 | Varmala: the words sit inside the arch, below the jewelled crown and above the groom's turban; the "invite you to celebrate" line moves under the picture. Palace Arch: "Shubh Vivah" below the arch's pointed top. Hero date line is 16 px, sentence case. Long names shrink to fit their text-safe zone (`js/fit-names.js`). | `css/design-system.css`, `js/motion/caricature.js`, `js/fit-names.js` |
| 7 | One "Add to calendar" control (Google Calendar per event, one Apple/Outlook/phone file with all events) instead of Save the date + Directions + iPhone/Outlook under every event. Each event keeps one Directions link. | `js/invite.js` (`calendarMenu`) |

## The painted templates (Phase B)

A painted template is built from separate layers (`js/motion/v4.js`, `css/v4.css`):

1. **Painted background**, text-free, 2:3, WebP at 640 × 960 (phones on slow connections) and
   1024 × 1536 (retina phones, tablets, computers) chosen with `srcset`/`sizes`.
2. **See-through foreground** (couple, flowers, balloons, brass portal) as its own WebP, trimmed to its pixels.
3. **Words as live HTML text** in the painting's **text-safe zone**: kicker, line, names, sub, date, venue.
   Editable in the editor (click to type), translatable (English, हिन्दी, ਪੰਜਾਬੀ), never baked into a picture.
4. **Ink colours per painting** (`ink.names`, `ink.text`, `ink.soft`), measured against the real pixels
   behind the words (`tests/v4-design-e2e.js`, 4.5:1 minimum), plus an optional scrim (`soft`, `glass`, `dark`).
5. **Photo zone**: the host's photo replaces the foreground figure (Varmala), sits in an oval cameo on the
   paper (Ivory), a polaroid (Candy) or a framed rectangle (Executive); the names move to `namesPhoto`.

Opening: the closed screen shows the softened painting with the names, date and venue; Open sharpens the
painting (scale 1.06 → 1) and moves the foreground in 2.2–2.6 s (Skip at once). Reduced motion and
"Animation: none" show the card straight away.

Matching pages: the template class `v4-d-<id>` styles the cards below (paper, silk, glass, dark glass)
so the cover, invitation, schedule and RSVP read as one set. Typography: script names (Great Vibes) for
Ivory and Varmala, bold Poppins for Candy, Montserrat for Executive, all over Indic fallbacks.

### Versioning and compatibility

* Template ids are unchanged (`ivory-heirloom`, `cc-varmala`, `candy-celebration`, `executive-reveal`).
* New invitations get `design.artVersion = 4`. An invitation without it (everything published before 4.0)
  keeps the classic artwork. The editor's **Look & sections → Artwork** switch moves one invitation
  between *Painted (InviteX 4.0)* and *Classic*. The host preview accepts `&v4=1` / `&v4=0` to compare.
* Phase A fixes (quick actions, accessible colours, calm motion, calendar control, closed-screen facts)
  apply to every invitation, old and new, because they are accessibility and guest-experience fixes.

## Pilot artwork specifications

All pictures were made with OpenAI image generation (`tools/premium-art/v4/generate-pilots.mjs`, the same
approach as PR 75), text-free, at 1024 × 1536, medium quality, then optimised by
`tools/premium-art/v4/build-layers.py`. The key stays in the cloud proxy; nothing in the repository, logs or
screenshots contains it. Prompts are in the script.

| Template | Background | Foreground | Text-safe zone (top–bottom, left–right %) | Ink (names / text) | Sizes (scene 640 / 1024 / fg) |
|---|---|---|---|---|---|
| Ivory Heirloom | Deckle-edged embossed ivory cotton paper, gold foil frame, white roses, eucalyptus, pearls, silk ribbon, pearl wax seal | Swag of white roses, ranunculus, olive and pearls across the bottom | 16–49 / 21–79 (names), 50–73 (date, venue) | #6a4c14 / #3b2f1d | 39 KB / 112 KB / 108 KB |
| Varmala | Grand floral wedding stage at dusk: carved ivory and gold arch, marigold and jasmine strings, chandeliers, lanterns, maroon dais | Painted bride placing a varmala on the groom, natural proportions, full length | 10–33 / 10–90 | #5c0f1c / #3d0b14 (soft ivory scrim) | 96 KB / 211 KB / 114 KB |
| Candy Celebration | Pastel 3D set: glossy arches and plinths, chrome and pearl balloons, holographic ribbons, glossy cake | Bunch of chrome and pastel balloons (opening only) | 22–57 / 16–84 (frosted glass panel) | #9c1048 / #3a1840 | 22 KB / 41 KB / 81 KB |
| Executive Reveal | Blue-hour double-height glass lobby, bronze fins, spiral staircase, city skyline | Brushed brass and smoked glass portal (opening: the camera moves through it) | 6–41 / 9–91 | #f0d79b / #ffffff (dark wash) | 32 KB / 70 KB / 19 KB |

### Cost

| Round | Approved | Calls | Pictures | Actual cost |
|---|---|---|---|---|
| Pilot drafts (8 Dec 2026) | up to $1.20 | 8 | 16 (2 per layer, medium) | **$0.366** (priced from the API usage report, `tools/premium-art/v4/spend-log.json`) |

No high-quality "final" round was run: the chosen drafts already hold up at phone and desktop sizes.
A final round for the four pilots would cost about $0.34 (8 × ~$0.043) and needs approval.
Total AI spend on the project: about $0.52 (PR 75) + $0.37 = **$0.89 of the $10 cap**.

### Estimate for the other 12 templates (needs approval before any spend)

Shared artwork is reused where templates share a world (for example one painted palace serves Royal Palace
Gold and Dancing Couple; one courtyard serves Marigold Welcome and Shaadi ka Ghar), so the 12 need about
9 backgrounds and 9 foregrounds:

| | Pictures | Price each (Dec 2026 usage) | Cost |
|---|---|---|---|
| Drafts, 2 per layer | 36 | ~$0.035 (background), ~$0.011 (foreground) | ~$0.83 |
| Optional high-quality finals | 18 | ~$0.043 | ~$0.77 |
| **Total** | | | **~$0.85 without finals, ~$1.60 with them** |

## Round 2: the other 12 templates (approved 8 December 2026)

The owner approved the four pilots and up to $1.00 for the other 12. Spend: **$0.902** (15 calls, two options each,
medium quality), logged in `tools/premium-art/v4/spend-log-round2.json`; no high-quality finals.

| Template | Painting | Foreground | Words |
|---|---|---|---|
| Vintage Rose Envelope | blush linen flat-lay, antique roses, open envelope, wax seal | none | dark rose on a soft glow |
| Royal Palace Gold | palace courtyard at night, gold-leaf arch, diyas on water | none | gold on a dark glow |
| Emerald Vows | Mughal garden through a marble arch, peacock at dusk | none | pale gold on a dark glow |
| Lavender Love Letter | lilac linen, ribbon-tied letter, lavender and anemones | none | violet on a soft glow |
| Midnight Gala | velvet ballroom stage, crystal chandelier | none | champagne on a dark glow |
| Marigold Welcome | carved doorway, marigold toran, diyas, petal rangoli | none | cream on a dark glow |
| Sacred Light | temple sanctum at dawn, lotus and diya | none | vermilion on a soft glow |
| Alpine Celebration | Himalayan valley, deodars, pahadi temple | none | deodar green on a soft glow |
| Stellar Launch | night launch pad, chrome rocket, nebula | none | cyan on a dark glow |
| Dancing Couple | pink sandstone palace terrace | painted couple dancing | maroon on a soft glow |
| Scooter Ride | sunny street under a marigold wreath | painted couple on a yellow scooter | rust and navy on a soft glow |
| Shaadi ka Ghar | turquoise old-city haveli dressed for the wedding | painted couple waving | maroon on a soft glow |

Artwork reuse (Phase F): nine templates use one painting and no foreground; the opening is the shared
sharpen-and-settle motion. Gallery tiles now show the painting with the names (`IXV4.tileHTML`) for
invitations on the painted artwork, so a tile is never blank.

## Rollback

* One invitation: Editor → Look & sections → Artwork → *Classic*, then Update published invitation.
* Since 8 Dec 2026 (owner decision, all earlier invitations were trials) invitations with no `artVersion`
  also show the painted artwork; to return them all to the classic look, make `IXV4.active()` treat a
  missing `artVersion` as 3 again.
* All new invitations: set `artVersion: 3` in `js/store.js` (`newInvitation`) or remove `js/motion/v4.js`
  from `invite.html`; `IXV4.active()` then returns false everywhere and the classic artwork shows.
* Phase A fixes: revert `css/design-system.css` and the `IXDS` calls in `js/invite.js`; they do not change
  stored data. No database change, no Supabase, Cloudflare, payment or sharing change is part of 4.0.

## Known limitations (pilot stage)

* The WhatsApp share card and link previews still show the classic artwork; the painted thumbnails
  (`img/v4/<id>/thumb.webp`) are ready for that step.
* Royal Maroon Florals and the other classic (non-animated) themes are not part of the 16 and keep their look.
* The painted artwork has one colourway per template; the host's palette still colours the pages below,
  and the words on the painting use the painting's own inks.
* The four couple designs have one fixed painted couple each; the six cartoon couples and the "own cartoon" photo remain
  available on the classic artwork.
* PR 75 (Royal Rajasthan) also edits the opening section in `js/invite.js`; whichever merges second needs a
  small conflict resolution in that function (both add one `if (...) return ...heroHTML(...)` block).
