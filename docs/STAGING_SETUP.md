# Staging, kept apart from production

**Why:** until this change, every Cloudflare preview of a branch (for example the staging branch's preview address) used the same `js/config.js` as the live site, so anything created on a preview was saved in the **production** Supabase database.

## What the code does now (no setup needed for this part)

| Where the site is opened | Database it uses | Payments |
|---|---|---|
| `https://invitex.pages.dev` (production) | Production Supabase project | Whatever production is set to (today: Razorpay test mode) |
| Any preview: `<branch>.invitex.pages.dev`, `<commit>.invitex.pages.dev`, `localhost` | The **staging** project in `js/config.js` → `STAGING`. While that is empty: **Demo/Local mode** (data stays in that browser, nothing online) | None online until a staging project exists; then Razorpay **test** keys only |

- The choice is made by the address (`PRODUCTION_HOSTS` in `js/config.js`). Only the exact production address gets production.
- If someone pastes the production project into `STAGING` by mistake, previews refuse it and fall back to Demo/Local mode.
- The WhatsApp link-preview function (`functions/_middleware.js`) follows the same rule. On a preview address it ignores the production Cloudflare variables and uses `STAGING_SUPABASE_URL` / `STAGING_SUPABASE_ANON_KEY` (or the `STAGING` block), or no database at all.
- The payments Edge Function refuses live Razorpay keys and live mode whenever the secret `INVITEX_ENV=staging` is set on that Supabase project.
- The app shows a yellow **Staging** badge and banner on preview addresses.
- Automated tests check all of this on every pull request (`tests/static-checks.mjs`, `tests/og-preview-test.mjs`, `tests/payments-function-test.mjs`).

Today, with `STAGING` empty, previews are safe straight away: they cannot write to production. They also cannot be shared with other phones (Demo/Local mode). To test with real phones and sign-ins on staging, do the steps below once.

## Steps that need your hands (about 20 minutes)

Nothing here touches the production project.

1. **Create the staging Supabase project.** supabase.com → New project → name `invitex-staging`, region Mumbai (ap-south-1), free plan.
2. **Load the database.** In the new project: SQL Editor → run, in this order: `supabase/schema.sql`, `supabase/admin.sql`, `supabase/ai-designs.sql`, `supabase/billing.sql`, `supabase/marketplace.sql`, then `supabase/migrations/20261128_rsvp_integrity.sql`. (The marketplace split migration waits for your review, see the PR.)
3. **Sign-in email (fixes "email rate limit exceeded").** Supabase's built-in email sends only a few emails an hour, which is what blocked sign-up on the preview.
   - Quickest for staging: Authentication → Providers → Email → turn **off** "Confirm email". Test accounts can then sign in straight away with no email.
   - For production later: Authentication → Emails → SMTP settings → use your own email sender (for example Brevo, Resend or Amazon SES, all have free tiers). That removes the limit.
4. **Allowed addresses.** Authentication → URL Configuration:
   - Site URL: the staging branch's preview address (Cloudflare → invitex → Deployments → the staging branch → its *Branch alias* link, ending in `.invitex.pages.dev`)
   - Redirect URLs: add `https://*.invitex.pages.dev/**` and `http://localhost:8765/**`
   (Without these, sign-in and confirmation links send people to the wrong place.)
5. **Payments, test money only.** Edge Functions → Secrets on the **staging** project:
   - `INVITEX_ENV` = `staging`
   - `RAZORPAY_KEY_ID` = your `rzp_test_…` key, `RAZORPAY_KEY_SECRET` = its test secret (Razorpay Dashboard → switch to Test Mode → API Keys)
   - Do **not** set `PAYMENTS_LIVE_ALLOWED`. Never put `rzp_live_…` keys here.
   Then deploy the Edge Functions to this project (`supabase functions deploy --project-ref <staging ref>`), or paste each `supabase/functions/*/index.ts` into the dashboard editor.
6. **Tell the app about it.** Project Settings → API: copy the Project URL and the *publishable* key, and either send them to me to put in `js/config.js` → `STAGING`, or add them in Cloudflare → invitex → Settings → Variables → **Preview** environment as `STAGING_SUPABASE_URL` and `STAGING_SUPABASE_ANON_KEY` (that covers link previews; the website itself reads `js/config.js`).
7. **Make yourself admin on staging** (User manual, Part 3.1), using a staging sign-up.

After step 6, previews save to the staging database and production is untouched.

## Checking it

Open the staging preview, look for the yellow **Staging** badge at the top. Create an invitation there, then check it does **not** appear when you sign in on `https://invitex.pages.dev`.
