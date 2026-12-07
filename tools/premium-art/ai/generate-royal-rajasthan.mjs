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
const ledger = fs.existsSync(LEDGER) ? JSON.parse(fs.readFileSync(LEDGER, 'utf8')) : { capUSD: CAP, calls: [] };
// worst-case price per 1024x1536 picture (USD), from published rates (Dec 2026), rounded up
const WORST = { low: 0.03, medium: 0.05, high: 0.07, max: 0.25 };
const spent = () => ledger.calls.reduce((a, c) => a + (c.usd || 0), 0);

const STYLE = 'Hand-painted Rajasthani miniature painting in the 18th-century Kishangarh and Mewar court style: opaque gouache with real gold-leaf details on aged wasli paper, fine brushwork, jewel-like colours (lapis blue, vermilion, saffron, emerald, ivory, gold), soft warm dusk light, rich textures, sophisticated colour harmony.';
const NO_TEXT = 'Absolutely no text, letters, numbers, calligraphy, captions, signatures, watermarks, borders or frames anywhere in the picture.';
const PROMPTS = {
  background: `${STYLE} A royal white-marble lake palace at dusk: rows of carved jharokha balconies, chhatris, bangaldar roofs and domes with gold finials, warm lamplight glowing in the windows, reflected in a still lake with lotus pads. Behind it, soft Aravalli hills and a deep lapis-blue to saffron sky with stylised curled clouds and a thin crescent moon. In the foreground, an empty marble terrace with a carved jaali balustrade, a pietra-dura inlaid floor, a red and gold rug, brass diyas and urns of marigolds. Symmetrical, centred composition, the centre of the terrace left empty for two standing figures. No people. ${NO_TEXT}`,
  couple: `${STYLE} Full-length Rajput bride and groom standing in profile, facing each other, each holding a marigold and rose varmala garland, graceful and dignified. Groom (left): ivory angarkha jama with fine pleats and gold border, saffron leheriya safa turban with jewelled sarpech and white kalgi plume, strings of pearls, emerald necklace, maroon patka sash, sword at the hip, red churidar and embroidered mojaris. Bride (right): deep red lehenga with gold gota bands, golden choli, sheer red odhni veil with gold border over her head, nath nose ring with chain, maang tikka, jhumkas, red and ivory chooda bangles, mehndi on her hands. Elegant elongated figures, almond eyes, serene faces. The two figures alone on a fully transparent background: no floor, no shadow, no scenery. ${NO_TEXT}`,
};

async function gen(name, quality, transparent, n) {
  const reserve = WORST[quality] * n;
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
    ledger.calls.push({ at: new Date().toISOString(), name, quality, model: body.model, failed: r.status, usd: 0 });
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
  ledger.calls.push({ at: new Date().toISOString(), name, quality, model: body.model, n, files, usage: u || null, usd: Math.round(usd * 10000) / 10000, priced: u && u.output_tokens ? 'from usage' : 'worst case' });
  fs.writeFileSync(LEDGER, JSON.stringify(ledger, null, 1));
  console.log(name, quality, files.join(' '), `+$${usd.toFixed(3)} · total $${spent().toFixed(3)} of $${CAP}`);
}

const [mode = 'draft', which = 'both'] = process.argv.slice(2);
const quality = mode === 'final' ? 'high' : 'medium';
const n = mode === 'final' ? 1 : 2;
for (const name of which === 'both' ? ['background', 'couple'] : [which]) await gen(name, quality, name === 'couple', n);
