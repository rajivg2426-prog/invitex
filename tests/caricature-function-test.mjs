// Tests the make-caricature Edge Function with fake Supabase + fake AI providers.
// Run: node tests/caricature-function-test.mjs   (Node 22.18+ runs the .ts file directly)
import { handle, buildPrompt, readPhoto, pickProvider, POSES } from '../supabase/functions/make-caricature/index.ts';
let pass = 0, fail = 0;
const ok = (name, cond, note = '') => { (cond ? pass++ : fail++); console.log((cond ? 'PASS ' : 'FAIL ') + name + (note ? ' — ' + note : '')); };
const png = Buffer.from('fakeimage').toString('base64');
const photo = 'data:image/jpeg;base64,' + Buffer.from('photo-bytes').toString('base64');
function fakeWorld({ tries = 3, aiStatus = 200, aiBody = null } = {}) {
  const st = { used: 0, limit: tries, uploads: [], refunds: 0, logs: [], aiCalls: [] };
  const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s });
  const f = async (url, init = {}) => {
    url = String(url);
    if (url.endsWith('/auth/v1/user')) return init.headers.authorization === 'Bearer good' ? json({ id: 'u1' }) : json({ msg: 'bad' }, 401);
    if (url.includes('/rpc/ai_take_try')) { if (st.used >= st.limit) return json({ ok: false, used: st.used, limit: st.limit }); st.used++; return json({ ok: true, used: st.used, limit: st.limit }); }
    if (url.includes('/rpc/ai_refund_try')) { st.used--; st.refunds++; return json(null); }
    if (url.includes('/rpc/ai_log')) { st.logs.push(JSON.parse(init.body)); return json(null); }
    if (url.includes('/storage/v1/object/')) { st.uploads.push({ url, type: init.headers['content-type'] }); return json({ Key: 'k' }); }
    if (url.includes('generativelanguage.googleapis.com')) { st.aiCalls.push({ url, body: JSON.parse(init.body) }); return aiStatus !== 200 ? new Response(aiBody || 'err', { status: aiStatus }) : json({ candidates: [{ content: { parts: [{ text: 'here' }, { inlineData: { mimeType: 'image/png', data: png } }] } }] }); }
    if (url.includes('api.openai.com')) { st.aiCalls.push({ url, form: init.body }); return json({ data: [{ b64_json: png }, { b64_json: png }] }); }
    throw new Error('unexpected fetch ' + url);
  };
  return { st, f };
}
const env = { SUPABASE_URL: 'https://p.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'svc', GEMINI_API_KEY: 'g' };
const req = (body, auth = 'Bearer good') => new Request('https://p.supabase.co/functions/v1/make-caricature', { method: 'POST', headers: { authorization: auth, 'content-type': 'application/json' }, body: JSON.stringify(body) });

ok('four scene poses', Object.keys(POSES).join() === 'dance,scooter,ghar,varmala');
ok('prompt keeps likeness, plain white background, no text', /likeness/.test(buildPrompt('dance')) && /plain solid pure white/.test(buildPrompt('dance')) && /Do not include any text/.test(buildPrompt('dance')));
ok('scene pose in prompt', /yellow scooter/.test(buildPrompt('scooter')) && /varmala/.test(buildPrompt('varmala')));
ok('unknown scene falls back to dance', buildPrompt('<x>') === buildPrompt('dance'));
ok('photo must be a jpeg/png/webp data URL', readPhoto(photo) && !readPhoto('https://evil.example/x.jpg') && !readPhoto('data:image/svg+xml;base64,PHN2Zz4=') && !readPhoto('data:image/jpeg;base64,' + 'A'.repeat(6_000_000)));
ok('provider picks from the key that exists', pickProvider({ OPENAI_API_KEY: 'o' }) === 'openai' && pickProvider({}) === null);

let w = fakeWorld(); let r = await handle(req({ photo, scene: 'scooter' }), env, w.f); let j = await r.json();
ok('Google: two cartoons by default', r.status === 200 && j.images.length === 2, JSON.stringify(j).slice(0, 120));
ok('the photo and the prompt are sent to Gemini', w.st.aiCalls[0].body.contents[0].parts[1].inline_data.mime_type === 'image/jpeg' && /scooter/.test(w.st.aiCalls[0].body.contents[0].parts[0].text));
ok('cartoons saved in the user folder /u1/cartoon/', w.st.uploads.every((u) => /invite-media\/u1\/cartoon\/.+\.png$/.test(u.url)));
ok('only the cartoons are saved, never the photo', w.st.uploads.length === 2);
ok('one try used and logged', w.st.used === 1 && w.st.logs[0].p_style === 'cartoon-scooter' && w.st.logs[0].p_ok === true);

w = fakeWorld(); r = await handle(req({ photo, scene: 'dance' }), { ...env, GEMINI_API_KEY: '', OPENAI_API_KEY: 'o' }, w.f); j = await r.json();
ok('OpenAI: image edits endpoint with the photo', r.status === 200 && j.images.length === 2 && /images\/edits/.test(w.st.aiCalls[0].url) && w.st.aiCalls[0].form.get('image[]') && w.st.aiCalls[0].form.get('model') === 'gpt-image-2');

w = fakeWorld(); r = await handle(req({ photo }, ''), env, w.f);
ok('signed out → 401', r.status === 401);
w = fakeWorld(); r = await handle(req({ photo: 'nope' }), env, w.f);
ok('bad photo → 400 and no try used', r.status === 400 && w.st.used === 0);
w = fakeWorld({ tries: 0 }); r = await handle(req({ photo }), env, w.f); j = await r.json();
ok('no tries left → 402', r.status === 402 && j.code === 'no_credits');
w = fakeWorld({ aiStatus: 400, aiBody: 'blocked by safety' }); r = await handle(req({ photo }), env, w.f); j = await r.json();
ok('AI refuses → plain message and the try is refunded', r.status === 422 && w.st.refunds === 1 && w.st.used === 0, j.error);
w = fakeWorld(); r = await handle(req({ photo }), { SUPABASE_URL: env.SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY: 'svc' }, w.f);
ok('no AI key → not_configured', r.status === 503);
// a provider that never answers: the request is stopped and the try refunded (Issue: audit D6)
{
  const w2 = fakeWorld();
  const hang = (url, init = {}) => String(url).includes('generativelanguage') ? new Promise((_, rej) => init.signal && init.signal.addEventListener('abort', () => rej(Object.assign(new Error('aborted'), { name: 'AbortError' })))) : w2.f(url, init);
  const t0 = Date.now(); const r2 = await handle(req({ photo }), { ...env, AI_TIMEOUT_MS: '5000' }, hang); const j2 = await r2.json();
  ok('AI that never answers → stopped after the timeout, try refunded', r2.status === 504 && j2.code === 'timeout' && w2.st.refunds === 1 && w2.st.used === 0 && Date.now() - t0 < 9000, `${r2.status} ${Date.now() - t0} ms`);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
