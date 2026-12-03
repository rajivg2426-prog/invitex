/* Static production checks (from PR #40, adapted): the public config points at the right
 * places and the RSVP database function keeps its security rules. No network, no database.
 * Run: node tests/static-checks.mjs */
import fs from 'node:fs';
import vm from 'node:vm';
const res = []; const ok = (t, c, n = '') => { res.push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + t + (n ? ' — ' + n : '')); };
const CONFIG_JS = fs.readFileSync('js/config.js', 'utf8');
const cfgAt = (hostname) => { const ctx = { window: {}, location: { hostname }, console: { error() {} } }; vm.runInNewContext(CONFIG_JS, ctx); return ctx.window.INVITEX_CONFIG; };
const c = cfgAt('invitex.pages.dev');
ok('production address uses production', c.ENV === 'production');
ok('Supabase URL is a supabase.co project', /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(c.SUPABASE_URL));
ok('browser key is the publishable key, never a secret/service key', /^sb_publishable_/.test(c.SUPABASE_ANON_KEY) && !/sb_secret_|service_role|rzp_live_|rzp_test_/.test(CONFIG_JS.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')));
ok('public links use https', /^https:\/\//.test(c.PUBLIC_BASE_URL));
ok('India time zone by default', c.DEFAULT_TIMEZONE === 'Asia/Kolkata');
// Staging isolation (Issue #57): previews, branches and local runs never reach the production database
for (const h of ['staging-invitex-release-2026-11-28.invitex.pages.dev', 'feature-invitex-premium-experience.invitex.pages.dev', '1a2b3c4d.invitex.pages.dev', 'localhost', '127.0.0.1', 'invitex.pages.dev.evil.example', '']) {
  const s = cfgAt(h);
  ok(`staging isolation: "${h || '(no host)'}" is staging and not the production database`, s.ENV === 'staging' && s.SUPABASE_URL !== c.SUPABASE_URL && s.SUPABASE_ANON_KEY !== c.SUPABASE_ANON_KEY, s.SUPABASE_URL || 'Demo/Local mode');
}
{
  // works whether STAGING is empty (Demo/Local) or already points at the staging project
  const poisoned = CONFIG_JS.replace(/(var STAGING = \{\s*(?:\/\/.*\s*)*SUPABASE_URL: )'[^']*'/, `$1'${c.SUPABASE_URL}'`).replace(/(var STAGING = \{[\s\S]*?SUPABASE_ANON_KEY: )'[^']*'/, `$1'${c.SUPABASE_ANON_KEY}'`);
  const ctx = { window: {}, location: { hostname: 'x.invitex.pages.dev' }, console: { error() {} } }; vm.runInNewContext(poisoned, ctx);
  ok('staging isolation: if someone pastes the production project into STAGING, previews fall back to Demo/Local mode', poisoned !== CONFIG_JS && ctx.window.INVITEX_CONFIG.SUPABASE_URL === '');
}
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
