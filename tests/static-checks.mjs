/* Static production checks (from PR #40, adapted): the public config points at the right
 * places and the RSVP database function keeps its security rules. No network, no database.
 * Run: node tests/static-checks.mjs */
import fs from 'node:fs';
import vm from 'node:vm';
const res = []; const ok = (t, c, n = '') => { res.push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + t + (n ? ' — ' + n : '')); };
const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync('js/config.js', 'utf8'), ctx);
const c = ctx.window.INVITEX_CONFIG;
ok('Supabase URL is a supabase.co project', /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(c.SUPABASE_URL));
ok('browser key is the publishable key, never a secret/service key', /^sb_publishable_/.test(c.SUPABASE_ANON_KEY) && !Object.values(c).some((v) => /sb_secret_|service_role/.test(String(v))));
ok('public links use https', /^https:\/\//.test(c.PUBLIC_BASE_URL));
ok('India time zone by default', c.DEFAULT_TIMEZONE === 'Asia/Kolkata');
const sql = fs.readFileSync('supabase/schema.sql', 'utf8');
const rpc = sql.split('create or replace function public.submit_rsvp(')[1].split('end $$;')[0];
ok('RSVP: invitation row is locked while a reply is saved', rpc.includes('published is not null for update'));
ok('RSVP: a missing status is refused', rpc.includes('v_status is null or'));
ok('RSVP: a personal link from another invitation is refused', /select \* into g from guests where token = p_guest_token and invitation_id = inv\.id;\s+if not found then return jsonb_build_object\('status','error','code','notFound'\)/.test(rpc));
ok('RSVP: an edited reply keeps its guest\'s limit', rpc.includes('where id = existing.guest_id and invitation_id = inv.id'));
for (const t of ['invitations', 'guests', 'rsvps', 'invitation_secrets']) ok(`row level security is on for ${t}`, new RegExp('alter table public\\.' + t + '\\s+enable row level security', 'i').test(sql));
const mig = fs.readFileSync('supabase/migrations/20261128_rsvp_integrity.sql', 'utf8');
ok('the production migration has the same function as schema.sql', mig.includes(rpc.trim().slice(0, 4000)));
const failed = res.filter((x) => !x).length;
console.log(`\n${res.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
