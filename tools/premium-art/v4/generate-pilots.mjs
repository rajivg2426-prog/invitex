/* InviteX 4.0 pilot artwork, made with OpenAI image generation (same approach as PR 75's
 * tools/premium-art/ai/generate-royal-rajasthan.mjs).
 * Owner approval (8 Dec 2026): up to $1.20 for the four pilots. The cap is enforced here: before
 * every call the worst-case price is reserved and the script stops if the round could pass the cap.
 * Spend is priced from the API's usage report and written to tools/premium-art/v4/spend-log.json.
 *
 * Key: never in code, chat or logs. In the InviteX cloud environment the egress proxy adds it to
 * requests to api.openai.com (a placeholder is sent here). Elsewhere set OPENAI_API_KEY.
 * Usage: node tools/premium-art/v4/generate-pilots.mjs draft|final <layer>[,<layer>...]
 * Output: tools/premium-art/v4/out/*.png (raw, not in git). All pictures are text-free. */
import fs from 'node:fs';
import path from 'node:path';

const KEY = process.env.OPENAI_API_KEY || 'proxy-injected';
const CAP = Number(process.env.IX_V4_CAP_USD || 1.2);
const MODEL = process.env.IX_AI_MODEL || 'gpt-image-2.6-sunburst';
const MODEL_TRANSPARENT = process.env.IX_AI_MODEL_TRANSPARENT || 'gpt-image-2.5-sunburst';
const HERE = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join(HERE, 'out');
fs.mkdirSync(OUT, { recursive: true });
const LEDGER = path.join(HERE, 'spend-log.json');
const ledger = fs.existsSync(LEDGER) ? JSON.parse(fs.readFileSync(LEDGER, 'utf8')) : { capUSD: CAP, approved: '2026-12-08 by owner (decision card)', calls: [] };
const WORST = { medium: 0.05, high: 0.07 };
let pending = 0; // worst case of calls still running, so parallel calls cannot pass the cap together
const spent = () => ledger.calls.reduce((a, c) => a + (c.usd || 0), 0);

const NO_TEXT = 'Absolutely no text, letters, numbers, calligraphy, monograms, captions, signatures, watermarks or logos anywhere in the picture.';
const SAFE = (zone) => `Leave ${zone} calm, plain and uncluttered so invitation text can be placed there later.`;
const L = {
  // 1 Ivory Heirloom: embossed paper, pearl textures, botanical gold foil
  'ivory-scene': { transparent: false, prompt: `Luxury fine-art wedding stationery photograph, portrait. A heavy deckle-edged ivory cotton paper card lying flat, with a subtle blind-embossed damask pattern, a thin hand-gilded gold foil filigree frame inset from the edge, and soft natural window light from the upper left casting gentle shadows. Around the edges, styled flat-lay details: white garden roses and ranunculus, sprigs of olive and eucalyptus in muted sage, scattered freshwater pearls, a loose ivory silk ribbon and a small pearl-white wax seal with a botanical impression. Warm ivory, champagne gold, pearl and muted sage palette, very refined and quiet. ${SAFE('the central 70% of the card')} ${NO_TEXT}` },
  'ivory-fg': { transparent: true, prompt: `Fine-art still life cut-out on a fully transparent background: an elegant curved spray of white garden roses, cream ranunculus, olive leaves and eucalyptus, with a draped ivory silk ribbon and a few freshwater pearls, arranged as a low horizontal swag wider than it is tall, as if lying across the bottom edge of a card. Soft natural light, realistic photographic detail. No background, no table, no shadow plane. ${NO_TEXT}` },
  // 2 Varmala: grand floral stage + painted couple
  'varmala-scene': { transparent: false, prompt: `Elegant painted illustration in a refined contemporary Indian miniature-meets-watercolour style, portrait. A grand, empty wedding varmala stage at dusk: a tall carved ivory and gold arch draped with cascading strings of marigolds, white jasmine and pink roses, crystal chandeliers and brass lanterns glowing warmly, sheer ivory and blush drapes, a low floral-lined dais with a deep maroon carpet at the bottom centre, rose petals on the steps. Soft golden light, sophisticated colour harmony of ivory, blush, marigold, maroon and gold. No people. ${SAFE('the top 30% (soft drapes and sky) ')} Keep the bottom-centre dais clear for two standing figures. ${NO_TEXT}` },
  'varmala-couple': { transparent: true, prompt: `Elegant painted illustration in a refined contemporary Indian miniature-meets-watercolour style: a graceful Indian bride and groom standing facing each other in three-quarter view, the bride placing a marigold and rose varmala garland around the groom's neck while he smiles; natural adult human proportions (about 7.5 heads tall), serene dignified faces. Groom: ivory and gold sherwani, pale gold safa with a jewelled brooch, pearl mala, maroon dupatta over one shoulder. Bride: deep red and gold lehenga with zardozi, sheer red dupatta over her head, kundan necklace, maang tikka, red chooda, mehndi. Full length, both figures alone on a fully transparent background, no floor, no shadow, no scenery. ${NO_TEXT}` },
  // 3 Candy Celebration: Gen Z premium 3D
  'candy-scene': { transparent: false, prompt: `Premium contemporary 3D render, portrait, soft studio lighting, Gen Z pastel aesthetic. A dreamy set of glossy pastel arches and plinths in peach, lilac, mint and butter yellow, with chrome and pearlescent balloons, a sculpted glossy number-free cake on a pedestal at the bottom centre, curled holographic ribbons and a few sprinkles floating. Clean matte backdrop, soft shadows, tactile materials (glossy, chrome, frosted acrylic), playful but sophisticated. ${SAFE('the middle 45% between the top balloons and the bottom cake')} ${NO_TEXT}` },
  'candy-fg': { transparent: true, prompt: `Premium 3D render cut-out on a fully transparent background, soft studio lighting: a playful cluster of glossy pastel and chrome balloons (peach, lilac, mint, pearl), curled holographic ribbons and a few floating glossy confetti shapes (stars, hearts, squiggles), arranged in a loose diagonal bunch. Tactile materials, crisp edges. No background, no floor, no shadow plane. ${NO_TEXT}` },
  // 4 Executive Reveal: modern architecture, corporate luxury
  'exec-scene': { transparent: false, prompt: `Cinematic architectural photograph, portrait. A modern luxury corporate venue at blue hour: a soaring double-height lobby with floor-to-ceiling glass, slender bronze fins, polished dark stone floor reflecting warm linear lights, a sculptural spiral staircase at one side, and a glimpse of a city skyline through the glass. Deep navy, graphite, warm brass and soft white palette, calm, premium, minimal. No people. ${SAFE('the upper 45% (dark glass and sky)')} ${NO_TEXT}` },
  'exec-fg': { transparent: true, prompt: `Minimal luxury cut-out on a fully transparent background: a slender architectural frame made of brushed brass and smoked glass panels, forming a tall open rectangular portal with thin vertical fins, seen straight on, realistic metal reflections. No background, no floor, no shadow plane, nothing inside the portal. ${NO_TEXT}` },
};

async function gen(name, quality, n) {
  const spec = L[name]; if (!spec) throw new Error('unknown layer ' + name);
  const reserve = WORST[quality] * n;
  if (spent() + pending + reserve > CAP) { console.error(`Stopping: $${spent().toFixed(3)} spent, this call could add $${reserve.toFixed(2)}, cap $${CAP}.`); process.exit(3); }
  pending += reserve;
  const body = { model: spec.transparent ? MODEL_TRANSPARENT : MODEL, prompt: spec.prompt, size: '1024x1536', quality, n, output_format: 'png', background: spec.transparent ? 'transparent' : 'opaque' };
  const r = await fetch('https://api.openai.com/v1/images/generations', { method: 'POST', headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json();
  pending -= reserve;
  if (!r.ok) {
    console.error('API error', r.status, JSON.stringify(j.error || j).slice(0, 300));
    ledger.calls.push({ at: new Date().toISOString(), name, quality, model: body.model, failed: r.status, usd: 0 });
    fs.writeFileSync(LEDGER, JSON.stringify(ledger, null, 1));
    return;
  }
  const files = j.data.map((d, i) => { const f = path.join(OUT, `${name}-${quality}-${i}-${Date.now()}.png`); fs.writeFileSync(f, Buffer.from(d.b64_json, 'base64')); return path.basename(f); });
  const u = j.usage;
  const usd = u && u.output_tokens ? (u.output_tokens * 30 + (u.input_tokens || 0) * 5) / 1e6 : reserve;
  ledger.calls.push({ at: new Date().toISOString(), name, quality, model: body.model, n, files, usage: u || null, usd: Math.round(usd * 10000) / 10000, priced: u && u.output_tokens ? 'from usage' : 'worst case' });
  fs.writeFileSync(LEDGER, JSON.stringify(ledger, null, 1));
  console.log(name, quality, files.join(' '), `+$${usd.toFixed(3)} · round total $${spent().toFixed(3)} of $${CAP}`);
}

const [mode = 'draft', which = Object.keys(L).join(',')] = process.argv.slice(2);
const quality = mode === 'final' ? 'high' : 'medium';
const n = mode === 'final' ? 1 : 2;
await Promise.all(which.split(',').map((name) => gen(name, quality, n)));
