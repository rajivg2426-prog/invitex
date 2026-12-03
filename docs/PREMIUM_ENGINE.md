# Premium Motion Engine

One reusable engine draws every premium animated invitation. The 12 InviteX premium designs use it today, and marketplace designers will use exactly the same path later.

| File | What it does |
|---|---|
| `js/motion/engine.js` | `window.IXMotion`: validates a design, registers it as a normal InviteX theme, draws and plays the opening scene, the ambient effect and the gallery's live previews. |
| `js/motion/designs.js` | The 12 house designs. |
| `css/motion.css` | The 12 opening scenes, the particles and the section reveals. Pure CSS keyframes, sized with container query units so one scene fits a phone, a desktop and a 160 px gallery tile. |
| `docs/examples/designer-motion-design.json` | A complete designer design, as the marketplace will receive it. |
| `tests/motion-engine-test.mjs` | Unit tests (no browser) for the engine, the 12 designs and the designer safety rules. |
| `tests/premium-designs-e2e.js` | Every design on the real guest page, phone or desktop, Chromium or WebKit, with screenshots. |
| `tests/premium-gallery-e2e.js` | Gallery filters, live previews and choosing a design in the editor. |

## How a premium design flows through the app

1. `IXMotion.register(spec)` checks the spec, then calls `IXT.registerDesign` and `IXT.registerMotif`. From then on the design is an ordinary theme: the editor, the guest page, the WhatsApp share card (`drawCard`), Quick look and Compare all work without knowing it is premium.
2. The guest page asks `IXMotion.isPremium(theme)`. If so, the opening overlay comes from `IXMotion.openerHTML` (keeping `#opener` and `#openBtn`), the Open button calls `IXMotion.play`, and `IXMotion.ambient` adds a light particle layer behind the card. `IXMotion.bodyClasses` sets the section reveal style and where the hero artwork sits.
3. The gallery reads occasions, styles and descriptions from `IXMotion.galleryMeta()`, draws tiles with `IXMotion.miniStage` and loops them with `IXMotion.animate` only while they are on screen.

Guests who ask their phone to reduce motion, hosts who pick *Animation: none*, print and PDF all get the finished card with no waiting and no particles. Ambient effects pause when the tab is hidden.

## The design spec

```jsonc
{
  "id": "d-yourname-design",          // 3–60 lowercase letters, numbers, hyphens. Designers cannot reuse an InviteX id.
  "name": "Jaipur Jharokha",          // up to 60 characters
  "version": "1.0.0",
  "author": { "type": "designer", "id": "<designer id>", "name": "Studio name" },
  "style": "Royal heritage",          // shown on the tile
  "styles": ["royal", "traditional"], // gallery Style filter: royal traditional modern minimal floral vintage calligraphy luxury
  "occasions": ["wedding", "reception"], // wedding engagement reception birthday anniversary housewarming religious festival family corporate conference launch school farewell community
  "tags": "search words",
  "description": "One line for the tile.",
  "fonts": { "script": "Great Vibes", "head": "Cormorant Garamond", "body": "Lora" },
  "palettes": [ { "name": "Pink City", "bg": "#…", "bg2": "#…", "text": "#…", "muted": "#…", "accent": "#…", "accent2": "#…", "gold": "#…", "onAccent": "#…" } ], // 1 to 4
  "art": {                            // SVG text; {{bg}} {{bg2}} {{text}} {{muted}} {{accent}} {{accent2}} {{gold}} {{surface}} {{onAccent}} become palette colours
    "hero": "<svg …>…</svg>",         // main illustration
    "corner": "<svg …>…</svg>",       // drawn in all four corners
    "top": "<svg …>…</svg>",          // optional band across the top (toran, bunting)
    "divider": "<svg …>…</svg>",      // optional section divider
    "scene": "<svg …>…</svg>"         // optional backdrop behind the opening scene
  },
  "opener": { "scene": "palace-doors", "duration": 2600 }, // 1200–4500 ms
  "ambient": { "kind": "sparkles", "density": 12, "colors": ["gold", "accent"] }, // 0–30 particles
  "reveal": "rise",                   // rise bloom slide zoom ink fade
  "heroPlace": "bottom"               // bottom top center badge
}
```

**Opening scenes:** `envelope` (envelope and wax seal), `palace-doors`, `scroll`, `trifold` (folded letter), `foil-frame`, `curtain`, `toran` (marigold toran and carved doors), `lotus` (diya and lotus), `giftbox`, `mist` (mountain mist), `blinds`, `countdown` (3-2-1 launch).

**Ambient effects:** `none`, `petals`, `marigold`, `sparkles`, `fireflies`, `hearts`, `shimmer`, `stars`, `embers`, `confetti`, `snow`, `lines`, `warp`.

## Safety rules for designer designs

A designer's design is data, never code:

- Artwork must be SVG text. Functions are refused.
- Before it is shown, artwork is cleaned: scripts, `foreignObject`, iframes, images, links (`href`), `use`, SVG animation elements, event handlers (`onload=` …), `javascript:` and external `url(…)` are removed. The designer is told what was removed.
- Only the listed scenes, ambient effects and reveals are allowed, the opening is capped at 4.5 seconds and particles at 30.
- Colours must be real colours (`#rrggbb` or `rgb()/rgba()`); text that is hard to read against its background (contrast under 4.5:1) gives a warning.
- A designer cannot take the id of an InviteX design or a classic theme, and every designer design must name its author.

`IXMotion.validate(spec)` returns `{ ok, errors, warnings }` in plain words, so the designer upload page can show them directly. `IXMotion.fromJSON(text)` validates and registers in one step.

## Plugging into the marketplace (next step, not built yet)

The marketplace pilot (`supabase/marketplace.sql`, `js/designer.js`, `js/market-host.js`) currently sells *picture* cards. To sell animated designs, the plan is:

1. Designer page: an "Animated design" upload that takes the JSON above (or builds it from a form), runs `IXMotion.validate` live, and shows the scene and a gallery tile with `IXMotion.miniStage` before submitting.
2. Database: store the spec as `jsonb` on the existing design row (one new column, `motion_spec`), go through the existing admin review, and keep the existing licence and Razorpay purchase flow.
3. Guest page: for a published invitation that uses an approved animated design, the snapshot carries the spec and the page calls `IXMotion.fromJSON` before rendering.

No database change is made for this in this release, as asked (engine first, marketplace later).
