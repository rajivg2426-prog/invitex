# Cartoon Couple invitations

Animated cartoon (caricature) bride and groom on the invitation, with the couple's names in big letters (English, हिन्दी or ਪੰਜਾਬੀ) and wedding music.

![All four scenes on a phone](screenshots/cartoon-couple/all-scenes-phone.jpg)

## For hosts: three taps

In step 1 of the editor, choose **💃 Cartoon couple**, then:

1. **Pick a scene**
   - *Dancing Couple · Palace Arch*: the couple dances under a Rajasthani jharokha, with palms, hanging vines, swinging lamps, birds and a peacock.
   - *Scooter Ride · Finally!*: the couple rides in on a yellow scooter under a leafy wreath, clouds drifting and birds flying across.
   - *Shaadi ka Ghar · Old City*: a colourful old-city house dressed in marigold strings with a "शादी का घर" sign, a taxi driving past, the couple waving at the door.
   - *Varmala · Jewelled Arch*: a jewelled gold arch on teal velvet, the couple in varmala garlands raising their joined hands while the gems twinkle.
2. **Who is the couple?** One of six ready couples (glasses, safa, beard, nath, skin tones), or **your own cartoon**:
   - *Make the two of you into cartoons* (online version): choose a photo of the couple, tick the consent box, tap **Make our cartoon**. AI draws two cartoons in the pose of the scene; tap one to use it. Uses one of the shared free AI tries.
   - *Already have a cartoon?* Upload it. A plain background is removed in the browser, so the cartoon stands inside the scene.
3. **Words above your names** (optional): "शुभ विवाह", "Finally!", "The Most Awaited Wedding of the Family"… each scene has its own default in all three languages.

The names in big letters are the card title (step 2). Picking a scene also sets dhol or shehnai music unless the host already chose a track. The four scenes are also in the design gallery as premium animated designs, each with 2–3 colour choices.

Guests see the opening animation (palace doors, envelope, toran or curtain), then the scene: the couple dances, rides, waves or jumps, birds fly, clouds drift. Phones set to *reduce motion*, *Animation: none* and print get a still picture.

## Switching on "make cartoons from a photo"

It uses the same AI key and free-tries table as *Design with AI* ([AI_DESIGNS_SETUP.md](AI_DESIGNS_SETUP.md)). If that is already set up, only one more step is needed:

1. Supabase dashboard → **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Name it exactly **`make-caricature`**.
3. Paste all of [`supabase/functions/make-caricature/index.ts`](../supabase/functions/make-caricature/index.ts) and click **Deploy function**.
4. In the function's settings, turn **off** "Enforce JWT verification" (the function checks the sign-in itself), and save.

5. Test it on **staging** first (deploy the same function to the staging Supabase project, sign in on a staging preview address and make one cartoon from a consented photo).
6. When it works, set `AI_IMAGES: true` for that project in [`js/config.js`](../js/config.js) (`STAGING` or `PRODUCTION`) and publish the site.

While `AI_IMAGES` is `false` (the default), hosts are not offered "Make our cartoon": they pick a ready couple or upload a cartoon they already have. The same switch controls *Design with AI*, so switch it on only when both `make-caricature` and `generate-card-art` are deployed on that project.

Recommended secrets: `ALLOWED_ORIGIN` = `https://invitex.pages.dev` in production. Use a **paid-tier** Gemini key: on unpaid keys Google may use the photos to improve its products.

Optional secrets: `AI_TIMEOUT_MS` (how long to wait for the image AI, default 90000; a try that times out is refunded), `AI_CARICATURE_MODEL` (default `gemini-2.5-flash-image` with a Google key, `gpt-image-2` with an OpenAI key), `AI_CARICATURE_IMAGES` (1–3 cartoons per try, default 2).

Cost: about one or two image generations per try (roughly ₹3–10 per try, depending on the provider and model; check current prices at https://ai.google.dev/pricing or https://openai.com/api/pricing).

**Privacy:** the photo is sent only to the image AI provider (Google Gemini or OpenAI) for that one request and is never stored by InviteX; the consent checkbox says so. Only the finished cartoons are saved, in the host's own folder (`invite-media/<user-id>/cartoon/`). The host must confirm that everyone in the photo agrees.

## For developers

| File | What it does |
|---|---|
| `js/motion/caricature.js` | `window.IXCaricature`: the six ready couples, the four scenes (SVG), the guest page opening section, the background remover, and registering the scenes with the Motion Engine. |
| `css/caricature.css` | The stage layout and every movement (CSS keyframes on SVG groups). |
| `js/cartoon-panel.js` | The "Cartoon couple" panel in step 1. |
| `supabase/functions/make-caricature/index.ts` | The server step that turns a photo into cartoons. |
| `tests/caricature-e2e.js` | Every scene on a phone, own cartoon, the editor flow, reduced motion. Serves the files itself: `node tests/caricature-e2e.js`. |
| `tests/caricature-function-test.mjs` | The server step with fake Supabase and fake AI. |

Data: `inv.design.couple = { look: 'specs' | 'safa' | … | 'own' }`, `inv.media.couple` (the own cartoon picture, a media ref like any other), `inv.text[lang].coupleLine` (the words above the names). No database change.

All artwork is original InviteX artwork drawn in code. It was inspired by the general style of popular cartoon wedding reels, without copying any creator's artwork, characters or watermark.
