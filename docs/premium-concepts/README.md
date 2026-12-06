# InviteX 3.2: six premium design concepts (for approval)

Status: **concepts only, awaiting rajeev's approval.** Nothing here touches the live app, the database or any published invitation. No paid AI was used.

## What to look at

| File | What it is |
|---|---|
| `mockups/0-overview-six-concepts.png` | All six covers side by side |
| `mockups/N-*-a-cover.png` | Full-size phone mockup (390 × 844 at 2x): the guest's first screen |
| `mockups/N-*-b-events.png` | Full-size phone mockup: events, countdown and RSVP in the same style |
| `mockups/compare-*.png` | Current Cartoon couple scene vs the new direction |
| `src/` | The source of every mockup (hand-drawn SVG + HTML). `node src/render.js <out> <page>` re-renders |

## The six directions

| # | Concept | Artistic identity | Type | Sample |
|---|---|---|---|---|
| 1 | Royal Rajasthan Heritage | Rajput miniature painting: profile figures, angarkha, ghagra and odhni, dusk palace through a carved jharokha | Cormorant SC, Great Vibes, Tiro Devanagari | Aanya & Vihaan, Jaipur |
| 2 | Cinematic 3D Wedding | Film poster at night: fairy-light mandap, bokeh, light rays, depth-of-field marigolds, shaded figures | Cormorant Garamond with a gold gradient, Great Vibes | Ishita & Kabir, Udaipur |
| 3 | Watercolour Garden Romance | Hand-painted look: paper grain, bleeding pigment roses and eucalyptus, pastel couple | Pinyon Script, Cormorant | Meera & Arjun, Chandigarh (Punjabi toggle) |
| 4 | Vintage Scooter Love Story | Retro Bollywood poster: sunburst, halftone, couple riding off, ticket-stub RSVP | Rozha One, Baloo Paaji (Gurmukhi), Italianno | Noor & Aryan, Amritsar (Punjabi heading) |
| 5 | Grand Varmala Celebration | Stage at its peak: marigold strands, fuchsia drapes, spotlight, petal shower, crowd silhouette | Rozha One Devanagari, Tiro Devanagari | प्रिया ♥ आदित्य, Jaipur (Hindi-first) |
| 6 | Contemporary Minimalist Luxury | Ivory paper, embossed gold-foil single-line portraits, lots of white space | Cormorant Garamond, Inter | Long-name test: Aishwaryalakshmi Venkataraman & Siddharth Raghunathan Iyer |

All covers keep the existing guest-page controls (language toggle and music) and lead into the same three-step create, personalise, share journey.

## Planned motion (built only after approval)

1. Royal Rajasthan: palace doors open (existing engine), slow push-in through the arch, lanterns flicker, the lake shimmers.
2. Cinematic: letterbox fade-in, rack focus from the blurred marigolds to the couple, drifting bokeh, title reveal.
3. Watercolour: flowers "paint in" with a mask wipe, petals drift slowly, gentle parallax between wreath and couple.
4. Vintage scooter: the sunburst turns slowly, the scene scrolls sideways and the dupatta flutters; the ticket slides up.
5. Grand varmala: the curtain opens, the spotlight sweeps in, the petal shower falls, the garlands sway softly.
6. Minimalist: the gold line draws itself (stroke animation), then the names fade up letter by letter.

Each has a reduced-motion version (cross-fades only) and a static fallback. No bouncing loops.

## Honest limits of hand-drawn (non-AI) artwork

- The figures are original vector illustrations, built in layers (background, characters, foreground, text) so text stays editable and colours, outfits, turbans, beards, glasses and jewellery can be switched in code.
- They are stylised illustration, not painterly or photoreal. **Concept 2 "Cinematic 3D" is a 2D mock of the lighting and composition.** True 3D-rendered characters, realistic caricatures and a likeness from uploaded photos are not achievable by hand-coded SVG; they need an image model or a 3D artist.
- Faces are deliberately simple (closed or almond eyes, profile convention) because detailed vector faces look uncanny at phone size.

## If paid AI is approved later (estimate only, nothing spent)

OpenAI image generation is billed per image. At current published rates a portrait image costs roughly US$0.02 (low), US$0.06 (medium) or US$0.25 (high quality).

- Concept art for six designs, about 4 attempts each at high quality: 24 × $0.25 ≈ **$6**.
- Per customer photo caricature (2 styles × 3 scenes, medium): 6 × $0.06 ≈ **$0.36 per couple**; high quality ≈ $1.50.

These are estimates; confirm on OpenAI's pricing page before topping up.
