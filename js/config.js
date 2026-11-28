/*
 * InviteX runtime configuration, chosen by the address the site is opened on.
 *
 *  - PRODUCTION is used ONLY on the production addresses in PRODUCTION_HOSTS.
 *  - Every other address (Cloudflare branch previews like
 *    staging-invitex-release-2026-11-28.invitex.pages.dev, the per-commit
 *    previews like 1a2b3c4d.invitex.pages.dev, localhost, test runs) uses STAGING.
 *  - While STAGING is empty the site runs in Demo/Local mode (data stays in that
 *    browser), so a preview can never write to the production database.
 *    To give staging its own online database, create a second Supabase project and
 *    paste its address and publishable key into STAGING (see docs/STAGING_SETUP.md).
 *
 * Keys here are public "publishable" keys. All protection comes from Row Level
 * Security and the SECURITY DEFINER functions in supabase/schema.sql.
 * NEVER put a secret / service_role key, or any Razorpay key, in this file.
 * Razorpay keys live only as Supabase Edge Function secrets: live keys in the
 * production project, test keys (rzp_test_…) in the staging project.
 */
(function () {
  var PRODUCTION_HOSTS = ['invitex.pages.dev'];

  var PRODUCTION = {
    SUPABASE_URL: 'https://elevbhlcxqnqgfsqplrk.supabase.co',
    SUPABASE_ANON_KEY: 'sb_publishable_pAu9_dgaoDzj2DyvA7sGug_sEe5kWF8',
    PUBLIC_BASE_URL: 'https://invitex.pages.dev/',
  };

  var STAGING = {
    // Paste the STAGING Supabase project's values here (never the production ones).
    SUPABASE_URL: '',
    SUPABASE_ANON_KEY: '',
    // Empty: guest links use the preview address they were made on.
    PUBLIC_BASE_URL: '',
  };

  var host = (typeof location !== 'undefined' && location.hostname) || '';
  var isProd = PRODUCTION_HOSTS.indexOf(host) !== -1;
  var pick = isProd ? PRODUCTION : STAGING;
  // Safety net: staging must never be pointed at the production project.
  if (!isProd && pick.SUPABASE_URL && pick.SUPABASE_URL.replace(/\/$/, '') === PRODUCTION.SUPABASE_URL) {
    pick = { SUPABASE_URL: '', SUPABASE_ANON_KEY: '', PUBLIC_BASE_URL: '' };
    if (typeof console !== 'undefined') console.error('InviteX: staging was set to the production database. Using Demo/Local mode instead.');
  }

  window.INVITEX_CONFIG = {
    ENV: isProd ? 'production' : 'staging',
    SUPABASE_URL: pick.SUPABASE_URL,
    SUPABASE_ANON_KEY: pick.SUPABASE_ANON_KEY,
    MEDIA_BUCKET: 'invite-media',
    // Absolute public URL where invite.html is hosted. Empty: the current site address.
    PUBLIC_BASE_URL: pick.PUBLIC_BASE_URL,
    DEFAULT_TIMEZONE: 'Asia/Kolkata',
  };
})();
