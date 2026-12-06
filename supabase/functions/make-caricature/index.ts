// InviteX – "Make us into cartoons" server step (Supabase Edge Function).
//
// The browser sends one photo of the couple (a JPEG data URL, about 1024 px) and the
// cartoon scene they picked (dance, scooter, ghar or varmala). This function:
//   1. checks the user is signed in,
//   2. takes one AI try from the user's allowance (public.ai_credits, shared with "Design with AI"),
//   3. asks an image AI to redraw the two people as friendly cartoon caricatures in wedding
//      clothes, in the pose of the scene, on a plain white background,
//   4. saves the cartoons in the user's own folder in the invite-media bucket,
//   5. returns their public URLs (and refunds the try if anything failed).
// The browser then removes the white background, so the cartoon dances inside the scene.
//
// The photo is never stored: it is only sent to the image AI for this one request.
// The AI key lives only here, as a Supabase secret.
//
// Secrets (Supabase Dashboard → Edge Functions → Secrets). Set ONE of:
//   GEMINI_API_KEY   Google AI Studio key → Gemini image model (default)
//   OPENAI_API_KEY   OpenAI key → GPT image edits
// Optional:
//   AI_PROVIDER             'google' or 'openai' (only needed when both keys are set)
//   AI_CARICATURE_MODEL     override the model (default gemini-2.5-flash-image or gpt-image-2)
//   AI_CARICATURE_IMAGES    1–3 cartoons per try, default 2
//   ALLOWED_ORIGIN          e.g. https://invitex.pages.dev (default: any origin; set it in production)
//   AI_TIMEOUT_MS           how long to wait for the image AI, default 90000
// Use a PAID-tier Gemini key: on unpaid keys Google may use the photos to improve its products.
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically.
//
// The file has no imports so it can be pasted straight into the dashboard editor.

type Env = Record<string, string | undefined>;
type Fetch = typeof fetch;
const BUCKET = 'invite-media';
const MAX_PHOTO_BYTES = 4_000_000;
// Stop waiting for the image AI well before Supabase stops the function (150 s on the free plan),
// so a slow provider ends in a refunded try instead of a lost one. AI_TIMEOUT_MS overrides it.
const AI_TIMEOUT_MS = 90_000;

// fetch with a deadline: a hung request becomes a clear "took too long" error.
function withTimeout(f: Fetch, ms: number): Fetch {
  return (async (url: any, init: any = {}) => {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    try { return await f(url, { ...init, signal: ctl.signal }); }
    catch (e) {
      if ((e as Error)?.name === 'AbortError') throw new UserError('The AI took too long to draw. Your try was not used. Please try again in a minute.', 504, 'timeout');
      throw e;
    } finally { clearTimeout(t); }
  }) as Fetch;
}

/* ------------------------------------------------------------------ */
/* Prompts                                                             */
/* ------------------------------------------------------------------ */

export const POSES: Record<string, string> = {
  dance: 'standing side by side and dancing happily: the groom raises one hand in the air and holds the bride\'s hand with the other, the bride twirls with one hand raised',
  scooter: 'riding a classic yellow scooter together, the groom driving and wearing sunglasses, the bride sitting side-saddle behind him with one hand on his shoulder, the scooter seen from the side',
  ghar: 'standing side by side in front of a doorway, both smiling and waving at the viewer',
  varmala: 'standing side by side wearing white and red flower varmala garlands, raising their joined hands high in celebration, laughing',
};

export function buildPrompt(scene: string): string {
  const pose = POSES[scene] || POSES.dance;
  return [
    'Redraw the two people in this photo as a cute, friendly cartoon caricature of an Indian bride and groom, keeping their real likeness: face shape, skin tone, hairstyle, glasses, beard or moustache if they have them.',
    'Slightly big heads, big warm smiles, clean bold outlines, soft flat colours with gentle shading, like a premium hand-drawn wedding invitation illustration.',
    'The groom wears an ivory sherwani or kurta (with a safa turban only if he wears one in the photo); the bride wears a lehenga with dupatta, maang tikka, earrings and bangles.',
    `Pose: full body, ${pose}.`,
    'Both people fully visible from head to feet, centred, filling most of the picture.',
    'Background: plain solid pure white only, with nothing else in the picture: no scenery, no shadows on the ground, no frame.',
    'Do not include any text, letters, numbers, signatures, watermarks or logos.',
  ].join(' ');
}

/* ------------------------------------------------------------------ */
/* Image providers                                                     */
/* ------------------------------------------------------------------ */

type Img = { bytes: Uint8Array; mime: string };
function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

class UserError extends Error {
  status: number; code: string;
  constructor(msg: string, status = 400, code = 'error') { super(msg); this.status = status; this.code = code; }
}

async function providerError(r: Response, name: string): Promise<Error> {
  const body = await r.text().catch(() => '');
  console.error(`${name} error`, r.status, body.slice(0, 500));
  if (r.status === 400 && /safety|blocked|policy|moderation|person|minor/i.test(body)) return new UserError('The AI could not draw this photo. Please try a different photo of just the two of you.', 422, 'blocked');
  if (r.status === 401 || r.status === 403) return new UserError('The AI key is not valid. Please check the key in the Supabase secrets.', 502);
  if (r.status === 429) return new UserError('The AI service is busy or the account has run out of credit. Please try again in a minute.', 503);
  return new UserError('The AI service had a problem. Please try again.', 502);
}

// Google Gemini image model: one picture per call, so n calls run side by side.
async function gemini(prompt: string, photo: { mime: string; b64: string }, n: number, env: Env, f: Fetch): Promise<Img[]> {
  const model = env.AI_CARICATURE_MODEL || 'gemini-2.5-flash-image';
  const one = async (): Promise<Img[]> => {
    const r = await f(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY || '' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: photo.mime, data: photo.b64 } }] }],
        generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '3:4' } },
      }),
    });
    if (!r.ok) throw await providerError(r, 'gemini');
    const j = await r.json();
    const parts = (j.candidates?.[0]?.content?.parts || []) as any[];
    return parts.map((p) => p.inlineData || p.inline_data).filter((d) => d && d.data).map((d) => ({ bytes: b64ToBytes(d.data), mime: d.mimeType || d.mime_type || 'image/png' }));
  };
  const all = await Promise.all(Array.from({ length: n }, one));
  return all.flat();
}

async function openAi(prompt: string, photo: { mime: string; b64: string }, n: number, env: Env, f: Fetch): Promise<Img[]> {
  const form = new FormData();
  form.append('model', env.AI_CARICATURE_MODEL || 'gpt-image-2');
  form.append('prompt', prompt);
  form.append('image[]', new Blob([b64ToBytes(photo.b64)], { type: photo.mime }), 'couple.' + (photo.mime === 'image/png' ? 'png' : photo.mime === 'image/webp' ? 'webp' : 'jpg'));
  form.append('n', String(n));
  form.append('size', '1024x1536');
  form.append('quality', 'medium');
  form.append('output_format', 'png');
  const r = await f('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { authorization: `Bearer ${env.OPENAI_API_KEY || ''}` }, body: form });
  if (!r.ok) throw await providerError(r, 'openai');
  const j = await r.json();
  return (j.data || []).filter((d: any) => d.b64_json).map((d: any) => ({ bytes: b64ToBytes(d.b64_json), mime: 'image/png' }));
}

export function pickProvider(env: Env): 'google' | 'openai' | null {
  const p = (env.AI_PROVIDER || '').toLowerCase();
  if (p === 'openai' && env.OPENAI_API_KEY) return 'openai';
  if (p === 'google' && env.GEMINI_API_KEY) return 'google';
  if (env.GEMINI_API_KEY) return 'google';
  if (env.OPENAI_API_KEY) return 'openai';
  return null;
}

// A data URL from the browser → { mime, b64 }. Only JPEG, PNG and WebP, at most 4 MB.
export function readPhoto(v: unknown): { mime: string; b64: string } | null {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(v || ''));
  if (!m) return null;
  if (m[2].length * 0.75 > MAX_PHOTO_BYTES) return null;
  return { mime: m[1], b64: m[2] };
}

/* ------------------------------------------------------------------ */
/* Request handler                                                     */
/* ------------------------------------------------------------------ */

export async function handle(req: Request, env: Env, f: Fetch = fetch): Promise<Response> {
  const cors = {
    'access-control-allow-origin': env.ALLOWED_ORIGIN || '*',
    'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
    'access-control-allow-methods': 'POST, OPTIONS',
    vary: 'origin',
  };
  const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'Use POST.' });

  const SB = (env.SUPABASE_URL || '').replace(/\/$/, '');
  const KEY = env.SUPABASE_SERVICE_ROLE_KEY || '';
  const admin = { apikey: KEY, authorization: `Bearer ${KEY}` };
  const rpc = async (name: string, args: unknown) => {
    const r = await f(`${SB}/rest/v1/rpc/${name}`, { method: 'POST', headers: { ...admin, 'content-type': 'application/json' }, body: JSON.stringify(args) });
    if (!r.ok) throw new Error(`rpc ${name} ${r.status} ${await r.text()}`);
    return r.json();
  };

  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return reply(401, { error: 'Please sign in to make your cartoon.', code: 'auth' });
  const ur = await f(`${SB}/auth/v1/user`, { headers: { apikey: KEY, authorization: `Bearer ${token}` } });
  const user = ur.ok ? await ur.json() : null;
  if (!user?.id) return reply(401, { error: 'Please sign in again to make your cartoon.', code: 'auth' });

  const provider = pickProvider(env);
  if (!provider) return reply(503, { error: 'Making cartoons from photos is not switched on yet (no AI key has been added).', code: 'not_configured' });

  let body: any = {};
  try { body = await req.json(); } catch { /* handled below */ }
  const photo = readPhoto(body.photo);
  if (!photo) return reply(400, { error: 'Please choose a JPG, PNG or WebP photo under 4 MB.', code: 'photo' });
  const scene = POSES[body.scene] ? body.scene : 'dance';
  const prompt = buildPrompt(scene);
  const n = Math.max(1, Math.min(3, parseInt(env.AI_CARICATURE_IMAGES || '2', 10) || 2));

  const take = await rpc('ai_take_try', { p_user: user.id });
  if (!take?.ok) return reply(402, { error: 'You have used all your free AI tries. You can still pick one of the ready cartoon couples.', code: 'no_credits', used: take?.used, limit: take?.limit });

  try {
    const ai = withTimeout(f, Math.max(5_000, parseInt(env.AI_TIMEOUT_MS || '', 10) || AI_TIMEOUT_MS));
    const imgs = provider === 'openai' ? await openAi(prompt, photo, n, env, ai) : await gemini(prompt, photo, n, env, ai);
    if (!imgs.length) throw new UserError('The AI could not draw this photo. Please try a different photo of just the two of you.', 422, 'blocked');
    const batch = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14) + '-' + crypto.randomUUID().slice(0, 6);
    const urls: string[] = [];
    for (let i = 0; i < imgs.length; i++) {
      const ext = imgs[i].mime === 'image/jpeg' ? 'jpg' : imgs[i].mime === 'image/webp' ? 'webp' : 'png';
      const path = `${user.id}/cartoon/${batch}-${i + 1}.${ext}`;
      const up = await f(`${SB}/storage/v1/object/${BUCKET}/${path}`, {
        method: 'POST', headers: { ...admin, 'content-type': imgs[i].mime, 'cache-control': '31536000', 'x-upsert': 'false' }, body: imgs[i].bytes,
      });
      if (!up.ok) throw new Error(`storage ${up.status} ${await up.text()}`);
      urls.push(`${SB}/storage/v1/object/public/${BUCKET}/${path}`);
    }
    await rpc('ai_log', { p_user: user.id, p_style: 'cartoon-' + scene, p_provider: provider, p_images: urls.length, p_ok: true, p_prompt: prompt }).catch((e) => console.error(e));
    return reply(200, { images: urls, used: take.used, limit: take.limit, left: Math.max(0, take.limit - take.used) });
  } catch (e) {
    await rpc('ai_refund_try', { p_user: user.id }).catch((x) => console.error('refund failed', x));
    await rpc('ai_log', { p_user: user.id, p_style: 'cartoon-' + scene, p_provider: provider, p_images: 0, p_ok: false, p_prompt: prompt }).catch(() => {});
    if (e instanceof UserError) return reply(e.status, { error: e.message, code: e.code });
    console.error(e);
    return reply(500, { error: 'Something went wrong while drawing. Your try was not used. Please try again.' });
  }
}

// deno-lint-ignore no-explicit-any
const D = (globalThis as any).Deno;
if (D?.serve) D.serve((req: Request) => handle(req, D.env.toObject()));
