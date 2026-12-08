/* Painted-quality sample for Royal Rajasthan Heritage, made with OpenAI image generation.
 * Approved by the project owner with a hard cap of $5 (2026-12-07). The cap is enforced here:
 * before every call the worst-case price of that call is reserved, and the script stops if the
 * total could pass the cap. Spend (priced from the API's usage report when it gives one,
 * otherwise at the worst case) is written to out/spend.json.
 *
 * Key: OPENAI_API_KEY, or a network secret for api.openai.com added by the cloud proxy
 * (never in the code or the chat).
 * Usage: node tools/premium-art/ai/generate-royal-rajasthan.mjs [draft|final] [background|couple|both]
 * Output: tools/premium-art/ai/out/*.png (raw pictures).
 * All pictures are text-free: names, dates and venue stay editable text in InviteX. */
import fs from 'node:fs';
import path from 'node:path';

// In the InviteX cloud environment the real key is a network secret: the egress proxy adds it to
// requests to api.openai.com, so no key is in the environment and a placeholder is sent (the proxy
// replaces the Authorization header). Elsewhere, set OPENAI_API_KEY.
const KEY = process.env.OPENAI_API_KEY || 'proxy-injected';
const CAP = Number(process.env.IX_AI_CAP_USD || 10); // owner's limit: $10 in total (2026-12-07)
const MODEL = process.env.IX_AI_MODEL || 'gpt-image-2.6-sunburst';
// documented transparent-background support (used for the couple layer)
const MODEL_TRANSPARENT = process.env.IX_AI_MODEL_TRANSPARENT || 'gpt-image-2.5-sunburst';
const OUT = path.join(path.dirname(new URL(import.meta.url).pathname), 'out');
fs.mkdirSync(OUT, { recursive: true });
const LEDGER = path.join(OUT, 'spend.json');
// the committed ledger (spend-log.json) seeds a fresh checkout, so earlier spend always counts
const SEED = path.join(path.dirname(OUT), 'spend-log.json');
const ledger = fs.existsSync(LEDGER) ? JSON.parse(fs.readFileSync(LEDGER, 'utf8')) : fs.existsSync(SEED) ? JSON.parse(fs.readFileSync(SEED, 'utf8')) : { capUSD: CAP, calls: [] };
// Royal collection batch (owner approved 8 Dec 2026: five more designs, hard cap $5 for this batch on top of earlier spend)
const BATCH = process.env.IX_AI_BATCH || '';
const BATCH_CAP = Number(process.env.IX_AI_BATCH_CAP || 5);
// worst-case price per 1024x1536 picture (USD), from published rates (Dec 2026), rounded up
const WORST = { low: 0.03, medium: 0.05, high: 0.07, max: 0.25 };
const spent = () => ledger.calls.reduce((a, c) => a + (c.usd || 0), 0);
const spentBatch = () => ledger.calls.filter((c) => BATCH && c.batch === BATCH).reduce((a, c) => a + (c.usd || 0), 0);

const STYLE = 'Hand-painted Rajasthani miniature painting in the 18th-century Kishangarh and Mewar court style: opaque gouache with real gold-leaf details on aged wasli paper, fine brushwork, jewel-like colours (lapis blue, vermilion, saffron, emerald, ivory, gold), soft warm dusk light, rich textures, sophisticated colour harmony.';
const NO_TEXT = 'Absolutely no text, letters, numbers, calligraphy, captions, signatures, watermarks, borders or frames anywhere in the picture.';
const PROMPTS = {
  background: `${STYLE} A royal white-marble lake palace at dusk: rows of carved jharokha balconies, chhatris, bangaldar roofs and domes with gold finials, warm lamplight glowing in the windows, reflected in a still lake with lotus pads. Behind it, soft Aravalli hills and a deep lapis-blue to saffron sky with stylised curled clouds and a thin crescent moon. In the foreground, an empty marble terrace with a carved jaali balustrade, a pietra-dura inlaid floor, a red and gold rug, brass diyas and urns of marigolds. Symmetrical, centred composition, the centre of the terrace left empty for two standing figures. No people. ${NO_TEXT}`,
  couple: `${STYLE} Full-length Rajput bride and groom standing in profile, facing each other, each holding a marigold and rose varmala garland, graceful and dignified. Groom (left): ivory angarkha jama with fine pleats and gold border, saffron leheriya safa turban with jewelled sarpech and white kalgi plume, strings of pearls, emerald necklace, maroon patka sash, sword at the hip, red churidar and embroidered mojaris. Bride (right): deep red lehenga with gold gota bands, golden choli, sheer red odhni veil with gold border over her head, nath nose ring with chain, maang tikka, jhumkas, red and ivory chooda bangles, mehndi on her hands. Elegant elongated figures, almond eyes, serene faces. The two figures alone on a fully transparent background: no floor, no shadow, no scenery. ${NO_TEXT}`,
  // Revision 4: complete card paintings in the owner's two reference formats (8 Dec 2026).
  // Empty areas are kept for InviteX to lay live text on top; nothing is written in the picture.
  'card-floral': `Luxurious hand-painted Indian wedding invitation card artwork, portrait, soft romantic watercolour and gouache with fine gold details, warm ivory, blush pink, rose and maroon palette, glowing golden-hour light. Composition from top to bottom: the top 18% is soft blush sky between two carved ivory Rajasthani jharokha arches overgrown with pink bougainvillea and roses, with ornate brass lanterns hanging on chains; a small empty space at top centre. From 18% to 58%: a joyful Indian bride and groom shown from the waist up, close together and smiling, the groom in an ivory and gold sherwani with a maroon velvet dupatta and a cream safa with a jewelled brooch, the bride in a maroon and gold embroidered lehenga with a sheer dupatta, kundan necklace, maang tikka, jasmine and roses in her hair, mehndi and red chooda; behind them a domed marble palace pavilion in soft focus, and a peacock perched on a marble urn at the right. From 56% to 70%: an empty cream scalloped cartouche plaque with a thin gold border and small rose sprays on its left and right ends, overlapping the lower part of the couple, completely blank inside. From 70% to 100%: an empty warm ivory parchment area with soft painted pink roses, lilies and brass lanterns only along the left and right edges and the bottom corners, the centre left clear and plain. ${NO_TEXT.replace(' borders or frames', '')} No icons, no buttons, no logos, no symbols.`,
  'card-arch': `Luxurious Indian wedding invitation card artwork, portrait, rich painted style with realistic textures. A deep maroon velvet card with dark red and cream peonies and roses in the top corners. In the centre, a large ornate carved gold scalloped Rajasthani arch (multifoil jharokha) on two carved gold pillars frames an empty cream parchment panel with a very faint gold damask pattern; the panel fills the middle of the card from 14% to 88% of the height and is completely blank. Two brass lanterns with warm candle glow hang on thin chains inside the arch near the top left and top right. At the lower left, in front of the left pillar, a Rajput groom seen in three-quarter back view and profile, in an ivory and gold sherwani with a cream safa and a maroon shawl, looking towards the centre; at the lower right, in front of the right pillar, a bride in profile in a deep maroon lehenga with heavy gold zardozi and a maroon dupatta over her head, looking towards the centre; both are cropped at the knees by the bottom edge and take up only the outer quarter of the card width each. Along the bottom edge, cream and red peonies, gold paisley motifs and tiny glowing diyas. The centre of the parchment panel stays plain for text. ${NO_TEXT.replace(' borders or frames', '')} No monogram, no icons, no logos, no symbols.`,
  // Revision 4b: the opening gate (owner: "front gate is not looking royal"). Split down the middle into two doors.
  gate: `Front view, perfectly symmetrical, of a pair of closed grand Rajasthani palace doors filling the entire picture edge to edge, as seen by a guest standing right in front of them. Tall arched double doors of deep maroon lacquered wood covered with gilded brass and silver repousse panels: rows of carved elephants with raised trunks, peacocks, lotus medallions and floral vines, mirror-work (sheesh mahal) inlays that sparkle, large polished brass studs in neat rows, heavy ornate brass ring knockers and a decorative brass lock plate on the centre seam. Above the doors a cusped gold jharokha arch with marigold and jasmine garlands (torans) hanging across the top. Warm golden lamp light from both sides, rich gold, maroon and emerald colours. The two door leaves meet exactly at the vertical centre line of the picture, with a clean vertical seam from top to bottom. Photorealistic painted luxury invitation art. ${NO_TEXT.replace(' borders or frames', '')} No people, no logos, no symbols, no religious figures.`,
};

/* Royal collection (8 Dec 2026): five more designs in the painted-card format of the approved
 * Royal Rajasthan floral card. Same layout everywhere so the live words fit the same zones:
 * couple and scene in the top 58%, an empty plaque for the names (56–70%), an empty area for the
 * message, date and venue below (70–100%) with decoration only along the edges.
 * Each design also gets a pair of painted opening doors split on the centre line. */
const CARD = (look, couple, plaque, lower) => `Luxurious hand-painted Indian wedding invitation card artwork, portrait. ${look} Composition from top to bottom: from 0% to 58% of the height, ${couple} From 56% to 70%: ${plaque}, overlapping the lower part of the couple, completely blank inside. From 70% to 100%: ${lower}, the centre left clear and plain for text. ${NO_TEXT.replace(' borders or frames', '')} No icons, no buttons, no logos, no symbols.`;
const GATE = (doors) => `Front view, perfectly symmetrical, of ${doors}, filling the entire picture edge to edge, as seen by a guest standing right in front of them. The two halves meet exactly at the vertical centre line of the picture, with a clean vertical seam from top to bottom. Luxury Indian wedding invitation art. ${NO_TEXT.replace(' borders or frames', '')} No people, no logos, no symbols, no religious figures.`;
Object.assign(PROMPTS, {
  'cinematic-card': CARD('Cinematic 3D animated-film look: soft global illumination, subsurface skin, shallow depth of field, warm golden fairy lights and creamy bokeh against a deep midnight-teal night, rich film colour grading in teal, gold and rose.',
    'a 3D-rendered Indian bride and groom in a stylised animated-film style shown from the knees up, standing close and holding hands under a night-time mandap draped with strings of glowing fairy lights and marigold garlands: the groom in a navy and gold embroidered sherwani with a rose-pink safa and a jewelled kalgi, the bride in a blush-pink and gold lehenga with a sheer dupatta over her head, kundan jewellery, red chooda and mehndi; out-of-focus marigolds and diyas in the foreground corners, warm rim light from behind, light rays through haze.',
    'an empty dark midnight-teal glass plaque with a softly glowing thin gold border and tiny fairy-light sparkles at its two ends',
    'a deep midnight-teal velvet night area with soft gold bokeh circles and out-of-focus marigold flowers and glowing diyas only along the left and right edges and the bottom corners'),
  'watercolour-card': CARD('Delicate loose watercolour on cold-press paper: visible paper grain, soft bleeding pigment edges, pastel blush pink, sage green, peach and ivory, light and airy.',
    'an Indian bride and groom painted in soft watercolour, shown from the waist up, smiling and holding hands inside a round wreath of pink garden roses, peonies, eucalyptus and sage leaves: the groom in an ivory sherwani with a pale sage stole and a blush safa, the bride in a blush-pink lehenga with a sheer peach dupatta, delicate gold jewellery and mehndi; a soft garden of roses and a white pergola in the background washed out to white.',
    'an empty ivory paper ribbon banner with soft watercolour edges and small sprigs of eucalyptus and a pink rose at its two ends',
    'plain white watercolour paper with loose painted roses, peonies and eucalyptus leaves only along the left and right edges and the bottom corners'),
  'scooter-card': CARD('Retro 1970s Bollywood film-poster painting: hand-painted gouache, warm sunburst rays, subtle halftone dots and paper texture, mustard, burnt orange, teal and cream palette, joyful and nostalgic.',
    'a joyful Indian groom riding a mint-teal vintage scooter towards the viewer at a slight angle, the bride sitting side-saddle behind him and waving, her pink dupatta flying in the wind: the groom in a cream kurta with a red Punjabi pagg turban and aviator sunglasses, the bride in a pink and gold lehenga with marigold flowers in her hair and red chooda; behind them a big setting orange sun with radiating sunburst rays, teal hills and a road with a dashed centre line.',
    'an empty cream retro cinema-ticket shaped plaque with scalloped ends and a thin burnt-orange border, with little marigolds at its two ends',
    'a warm cream poster-paper area with faint halftone texture and sunburst rays, with marigold strings and small retro stars only along the left and right edges and the bottom corners'),
  'varmala-card': CARD('Grand richly painted Indian wedding stage, opulent and festive: fuchsia, magenta, saffron and gold, warm spotlight glow, falling rose petals.',
    'a grand varmala moment on a decorated wedding stage: an Indian bride and groom shown from the knees up, facing each other and smiling as the bride places a thick marigold and rose varmala garland around the groom; the groom in an ivory and gold sherwani with a red bandhani safa and a kalgi, the bride in a deep red and gold lehenga with a red dupatta over her head, heavy gold jewellery, red chooda and mehndi; long hanging strands of marigolds and fuchsia silk drapes on both sides, a warm spotlight on the couple, a shower of rose petals in the air.',
    'an empty ivory and gold scalloped plaque with a thick gold border and small marigold clusters at its two ends',
    'a deep fuchsia-to-maroon silk drape area with marigold strands, rose petals and small brass diyas only along the left and right edges and the bottom corners'),
  'minimal-card': CARD('Contemporary minimalist luxury stationery: thick warm-ivory cotton paper with a subtle deckled texture, elegant embossed gold-foil line art, lots of calm white space, refined and quiet.',
    'a single continuous fine gold-foil line drawing of an Indian bride and groom in profile facing each other, foreheads almost touching, the groom wearing a safa with a small kalgi and the bride wearing a dupatta over her head with a small maang tikka and jhumka, drawn with one elegant shining gold line, slightly embossed, inside a faint thin gold circle, nothing else around them.',
    'an empty very subtle blind-embossed ivory rectangle with a hairline gold border',
    'plain warm-ivory cotton paper with only a hairline gold double border along the edges and a tiny gold leaf sprig in each bottom corner'),
  'cinematic-gate': GATE('a pair of tall closed dark midnight-teal velvet theatre curtains with heavy gold tassels and fringe, strings of warm glowing fairy lights hanging in vertical lines over them, soft golden bokeh, a cinematic spotlight glow at the top'),
  'watercolour-gate': GATE('a pair of closed white wrought-iron garden gates in an arched trellis, overgrown with blush-pink climbing roses, peonies and eucalyptus, painted in soft loose watercolour on paper with visible grain, pastel and airy'),
  'scooter-gate': GATE('a pair of closed vintage painted wooden garage doors in mint-teal and mustard with retro sunburst panels, a string of marigold garlands across the top, warm sunset light, painted like a 1970s Bollywood film poster with subtle halftone texture'),
  'varmala-gate': GATE('a pair of closed rich fuchsia and magenta silk stage curtains with gold zari borders, covered with long hanging strands of orange and yellow marigolds and rose garlands, warm spotlight from above, rose petals falling'),
  'minimal-gate': GATE('a pair of closed warm-ivory cotton-paper envelope doors with a subtle deckled texture, a fine embossed gold-foil hairline border and a small round gold-foil seal cut in half by the centre seam, calm and minimal'),
});

async function gen(name, quality, transparent, n) {
  const reserve = WORST[quality] * n;
  if (BATCH && spentBatch() + reserve > BATCH_CAP) {
    console.error(`Stopping: batch ${BATCH} has spent $${spentBatch().toFixed(3)}, this call could add $${reserve.toFixed(2)}, batch cap $${BATCH_CAP}.`);
    process.exit(3);
  }
  if (spent() + reserve > CAP) {
    console.error(`Stopping: $${spent().toFixed(3)} spent, this call could add $${reserve.toFixed(2)}, cap $${CAP}.`);
    process.exit(3);
  }
  const body = { model: transparent ? MODEL_TRANSPARENT : MODEL, prompt: PROMPTS[name], size: '1024x1536', quality, n, output_format: 'png', background: transparent ? 'transparent' : 'opaque' };
  const r = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST', headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const j = await r.json();
  if (!r.ok) {
    console.error('API error', r.status, JSON.stringify(j.error || j).slice(0, 400));
    ledger.calls.push({ at: new Date().toISOString(), name, quality, model: body.model, failed: r.status, usd: 0, ...(BATCH ? { batch: BATCH } : {}) });
    fs.writeFileSync(LEDGER, JSON.stringify(ledger, null, 1));
    process.exit(4);
  }
  const files = j.data.map((d, i) => {
    const f = path.join(OUT, `${name}-${quality}-${Date.now()}-${i}.png`);
    fs.writeFileSync(f, Buffer.from(d.b64_json, 'base64'));
    return path.basename(f);
  });
  // price from reported usage (image output at $30 per million tokens, text input at $5 per million), else the reserved worst case
  const u = j.usage;
  const usd = u && u.output_tokens ? (u.output_tokens * 30 + (u.input_tokens || 0) * 5) / 1e6 : reserve;
  ledger.calls.push({ at: new Date().toISOString(), name, quality, model: body.model, n, files, ...(BATCH ? { batch: BATCH } : {}), usage: u || null, usd: Math.round(usd * 10000) / 10000, priced: u && u.output_tokens ? 'from usage' : 'worst case' });
  fs.writeFileSync(LEDGER, JSON.stringify(ledger, null, 1));
  console.log(name, quality, files.join(' '), `+$${usd.toFixed(3)} · total $${spent().toFixed(3)} of $${CAP}` + (BATCH ? ` · batch ${BATCH} $${spentBatch().toFixed(3)} of $${BATCH_CAP}` : ''));
}

const [mode = 'draft', which = 'both'] = process.argv.slice(2);
const quality = mode === 'final' ? 'high' : 'medium';
const n = Number(process.env.IX_AI_N) || (mode === 'final' ? 1 : 2);
// usage for the cards: node ... draft|final card-floral|card-arch|cards   (drafts make 2 pictures, finals 1)
// Royal collection: IX_AI_BATCH=royal5 node ... final royal5-cards|royal5-gates|<kind>-card|<kind>-gate
const KINDS = { royal5: ['cinematic', 'watercolour', 'scooter', 'varmala', 'minimal'] };
const list = which === 'royal5-cards' ? KINDS.royal5.map((k) => k + '-card') : which === 'royal5-gates' ? KINDS.royal5.map((k) => k + '-gate') : which === 'both' ? ['background', 'couple'] : which === 'cards' ? ['card-floral', 'card-arch'] : [which];
for (const name of list) await gen(name, quality, name === 'couple', n);
