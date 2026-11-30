/* A small local stand-in for the Supabase HTTP API, for browser tests of InviteX's online mode.
 *
 * The browser runs the real supabase-js client and the real js/store.js SupabaseStore. Its
 * /rest/v1 requests are turned into SQL and run in a throwaway local PostgreSQL that has the real
 * supabase/*.sql applied, as the role in the request's token ("anon" or "authenticated", with
 * auth.uid() = the token's sub). So Row Level Security and the SECURITY DEFINER functions are the
 * real ones. /auth/v1 is just enough for an existing session (user, refresh, logout).
 * Nothing here talks to a real Supabase project.
 *
 * Needs psql reaching a local PostgreSQL superuser (PGHOST/PGUSER/PGPASSWORD as in CI).
 *   const fake = await require('./support/fake-supabase').start({ port: 8766, root });
 *   fake.url, fake.anonKey, fake.sessionFor(uid, { expired }), fake.sql(text), fake.offline(true|false), fake.stop()
 */
const http = require('http'), fs = require('fs'), path = require('path'), { execFile, execFileSync } = require('child_process');

const DB = process.env.FAKE_SUPABASE_DB || 'ivx';
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (payload) => `${b64u({ alg: 'HS256', typ: 'JWT' })}.${b64u(payload)}.test-signature`;
const claims = (auth) => { try { return JSON.parse(Buffer.from(String(auth || '').replace(/^Bearer\s+/i, '').split('.')[1], 'base64url').toString()); } catch (e) { return null; } };
const lit = (v) => (v === null || v === undefined ? 'null' : `'${(typeof v === 'object' ? JSON.stringify(v) : String(v)).replace(/'/g, "''")}'`);
const ident = (s) => { if (!/^[a-z_][a-z0-9_]*$/.test(s)) throw Object.assign(new Error('bad identifier ' + s), { status: 400 }); return s; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webp': 'image/webp' };

function psql(sqlText, { superuser = false } = {}) {
  return new Promise((resolve) => {
    execFile('psql', ['-d', DB, '-Atq', '-v', 'ON_ERROR_STOP=1'], { maxBuffer: 64 << 20 }, (err, stdout, stderr) => {
      if (err) { const m = /ERROR:\s+([^\n]*)/.exec(stderr || ''); resolve({ error: { message: m ? m[1] : (stderr || err.message).trim(), code: 'P0001' } }); return; }
      const line = stdout.split('\n').find((l) => l.startsWith('@@'));
      resolve({ data: line ? JSON.parse(line.slice(2)) : null });
    }).stdin.end(sqlText);
  });
}
const asRole = (c) => {
  const role = c && c.role === 'authenticated' ? 'authenticated' : 'anon';
  return `set role ${role}; select set_config('request.jwt.uid', ${lit(role === 'authenticated' ? c.sub : '')}, false) \\g /dev/null\n`;
};

// PostgREST filters used by the app: col=eq.v, neq, gt, gte, lt, lte, is.null, in.(a,b)
function where(params) {
  const out = [];
  for (const [k, v] of params) {
    if (['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'].includes(k)) continue;
    const col = ident(k);
    const m = /^(not\.)?(eq|neq|gt|gte|lt|lte|is|in|like|ilike)\.(.*)$/s.exec(v);
    if (!m) throw Object.assign(new Error('unsupported filter ' + k + '=' + v), { status: 400 });
    const [, not, op, val] = m;
    let e;
    if (op === 'is') e = `${col} is ${val === 'null' ? 'null' : val === 'true' ? 'true' : 'false'}`;
    else if (op === 'in') e = `${col}::text in (${val.replace(/^\(|\)$/g, '').split(',').map((x) => lit(x.replace(/^"|"$/g, ''))).join(',') || 'null'})`;
    else e = `${col}::text ${{ eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=', like: 'like', ilike: 'ilike' }[op]} ${lit(val)}`;
    out.push(not ? `not (${e})` : e);
  }
  return out.length ? ' where ' + out.join(' and ') : '';
}
function orderLimit(params) {
  let s = '';
  const o = params.get('order');
  if (o) s += ' order by ' + o.split(',').map((p) => { const [c, dir, nulls] = p.split('.'); return `${ident(c)} ${dir === 'desc' ? 'desc' : 'asc'}${nulls === 'nullslast' ? ' nulls last' : nulls === 'nullsfirst' ? ' nulls first' : ''}`; }).join(', ');
  if (params.get('limit')) s += ' limit ' + (+params.get('limit') | 0);
  if (params.get('offset')) s += ' offset ' + (+params.get('offset') | 0);
  return s;
}

async function rest(req, body, url, c) {
  const parts = url.pathname.replace(/^\/rest\/v1\/?/, '').split('/');
  const params = url.searchParams;
  const single = /vnd\.pgrst\.object/.test(req.headers.accept || '');
  const wrap = (q) => `${asRole(c)}select '@@' || coalesce((select json_agg(t) from (${q}) t), '[]')::jsonb::text;`;
  const wrapW = (cte) => `${asRole(c)}with w as (${cte} returning *) select '@@' || coalesce((select json_agg(t) from w t), '[]')::jsonb::text;`;
  let r;
  if (parts[0] === 'rpc') {
    const fn = ident(parts[1]);
    const args = body ? JSON.parse(body) : Object.fromEntries(params);
    const named = Object.entries(args).map(([k, v]) => `${ident(k)} => ${lit(v)}`).join(', ');
    const meta = await psql(`select '@@' || coalesce((select json_build_object('set', proretset, 'scalar', t.typtype <> 'c' and p.prorettype <> 'record'::regtype) from pg_proc p join pg_type t on t.oid = p.prorettype where p.proname = ${lit(fn)} and p.pronamespace = 'public'::regnamespace limit 1), 'null')::text;`);
    if (!meta.data) return { status: 404, json: { code: 'PGRST202', message: `Could not find the function public.${fn} in the schema cache` } };
    r = meta.data.set
      ? await psql(`${asRole(c)}select '@@' || coalesce((select json_agg(x) from public.${fn}(${named}) x), '[]')::jsonb::text;`)
      : await psql(`${asRole(c)}select '@@' || coalesce(to_jsonb(public.${fn}(${named})), 'null'::jsonb)::text;`);
    if (r.error) return { status: 400, json: r.error };
    return { status: 200, json: r.data };
  }
  const table = 'public.' + ident(parts[0]);
  if (req.method === 'GET' || req.method === 'HEAD') {
    r = await psql(wrap(`select * from ${table}${where(params)}${orderLimit(params)}`));
  } else if (req.method === 'PATCH') {
    const obj = JSON.parse(body || '{}');
    const sets = Object.keys(obj).map((k) => `${ident(k)} = (json_populate_record(null::${table}, ${lit(obj)})).${k}`).join(', ');
    r = await psql(wrapW(`update ${table} set ${sets}${where(params)}`));
  } else if (req.method === 'DELETE') {
    r = await psql(wrapW(`delete from ${table}${where(params)}`));
  } else if (req.method === 'POST') {
    const rows = [].concat(JSON.parse(body || '[]'));
    const cols = [...new Set(rows.flatMap((x) => Object.keys(x)))].map(ident);
    const upsert = /resolution=merge-duplicates/.test(req.headers.prefer || '');
    const conflict = params.get('on_conflict') || 'id';
    const set = cols.filter((x) => x !== conflict).map((x) => `${x} = excluded.${x}`).join(', ');
    r = await psql(wrapW(`insert into ${table} (${cols.join(', ')}) select ${cols.join(', ')} from json_populate_recordset(null::${table}, ${lit(rows)})${upsert ? ` on conflict (${ident(conflict)}) do update set ${set || cols[0] + ' = excluded.' + cols[0]}` : ''}`));
  } else return { status: 405, json: { message: 'method' } };
  if (r.error) return { status: /violates row-level security|permission denied/.test(r.error.message) ? 403 : 400, json: r.error };
  if (single) {
    if (r.data.length !== 1) return { status: 406, json: { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned', details: `The result contains ${r.data.length} rows` } };
    return { status: 200, json: r.data[0] };
  }
  return { status: 200, json: req.method === 'POST' && !/return=representation/.test(req.headers.prefer || '') ? null : r.data };
}

function start({ port = 8766, root = path.join(__dirname, '..', '..') } = {}) {
  const state = { offline: false, delayMs: 0, log: [], auth: [] };
  const server = http.createServer((req, rsp) => {
    const url = new URL(req.url, 'http://x');
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
    if (req.method === 'OPTIONS') { rsp.writeHead(204, cors); rsp.end(); return; }
    let body = '';
    req.on('data', (d) => (body += d));
    req.on('end', async () => {
      const send = (status, json) => { rsp.writeHead(status, { ...cors, 'content-type': 'application/json' }); rsp.end(json === null || json === undefined ? '' : JSON.stringify(json)); };
      try {
        if (/^\/(rest|auth|storage|functions)\/v1\//.test(url.pathname)) {
          if (state.offline) { req.socket.destroy(); return; }            // like losing the connection
          if (state.delayMs) await new Promise((r) => setTimeout(r, state.delayMs));
          const c = claims(req.headers.authorization);
          state.log.push(`${req.method} ${url.pathname}${url.search} as ${c && c.role === 'authenticated' ? c.sub.slice(0, 8) : 'anon'}`);
          if (c && c.exp && c.exp * 1000 < Date.now()) return send(401, { code: 'PGRST301', message: 'JWT expired' });
          if (url.pathname.startsWith('/rest/v1/')) { const r = await rest(req, body, url, c); return send(r.status, r.json); }
          if (url.pathname === '/auth/v1/recover') { state.auth.push({ recover: JSON.parse(body || '{}'), redirect_to: url.searchParams.get('redirect_to') }); return send(200, {}); }
          if (url.pathname === '/auth/v1/user') {
            if (!c || c.role !== 'authenticated') return send(401, { code: 401, msg: 'invalid JWT' });
            if (req.method === 'PUT') { const b = JSON.parse(body || '{}'); state.auth.push({ update: c.sub, password: b.password ? 'set(' + b.password.length + ')' : '' }); }
            return send(200, { id: c.sub, aud: 'authenticated', role: 'authenticated', email: c.email || 'host@example.com', user_metadata: {}, app_metadata: {} });
          }
          if (url.pathname === '/auth/v1/token') return send(400, { error: 'invalid_grant', error_description: 'Invalid Refresh Token: Refresh Token Not Found' });
          if (url.pathname === '/auth/v1/logout') return send(204, null);
          if (url.pathname.startsWith('/storage/v1/object/list')) return send(200, []);
          return send(404, { message: 'not available in the test stand-in' });
        }
        // static files of the app
        let p = path.normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
        if (p.endsWith('/')) p += 'index.html';
        const f = path.join(root, p);
        if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rsp.writeHead(404); rsp.end('not found'); return; }
        rsp.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
        fs.createReadStream(f).pipe(rsp);
      } catch (e) { send(e.status || 500, { message: e.message }); }
    });
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve({
    url: `http://localhost:${port}`,
    anonKey: jwt({ role: 'anon', iss: 'invitex-test' }),
    // what supabase-js keeps in localStorage after signing in
    sessionFor(uid, { expired = false, email = 'host@example.com' } = {}) {
      const exp = Math.floor(Date.now() / 1000) + (expired ? -3600 : 3600 * 24);
      return { access_token: jwt({ sub: uid, role: 'authenticated', email, exp, aud: 'authenticated' }), token_type: 'bearer', expires_in: expired ? -3600 : 86400, expires_at: exp, refresh_token: 'test-refresh-' + uid.slice(0, 8), user: { id: uid, aud: 'authenticated', role: 'authenticated', email, user_metadata: {}, app_metadata: {} } };
    },
    sql: (q) => psql(q.includes('@@') ? q : q + `\nselect '@@null';`),
    offline(on) { state.offline = !!on; },
    delay(ms) { state.delayMs = ms; },
    log: state.log,
    auth: state.auth, // password reset requests and password changes (lengths only)
    stop: () => new Promise((r) => server.close(r)),
  })));
}

// Fresh throwaway database with the real schema (same files as the CI database jobs)
function freshDb(root = path.join(__dirname, '..', '..')) {
  const run = (args, input) => execFileSync('psql', args, { cwd: root, input, stdio: ['pipe', 'pipe', 'pipe'] });
  run(['-q', '-d', 'postgres', '-f', 'tests/supabase-stubs.sql']);
  try { run(['-q', '-d', DB, '-c', 'create role service_role nologin']); } catch (e) { /* exists */ }
  for (const f of ['supabase/schema.sql', 'supabase/admin.sql', 'supabase/ai-designs.sql', 'supabase/billing.sql', 'supabase/marketplace.sql']) run(['-q', '-d', DB, '-v', 'ON_ERROR_STOP=1', '-f', f]);
}

module.exports = { start, freshDb, jwt };
