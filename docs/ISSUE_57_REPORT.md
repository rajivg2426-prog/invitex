# Issue #57 release gate: what was built, how it was checked, how to undo it

Branch `feature/invitex-premium-experience`, based on `staging/invitex-release-2026-11-28` (PR #56). Nothing was merged into `main`, deployed to production, or run against the production Supabase database. No real payments.

## 1. Staging isolated from production (done first)

| Change | File |
|---|---|
| Database chosen by site address. Only `invitex.pages.dev` uses production. Every preview (`*.invitex.pages.dev`), `localhost` and test run uses `STAGING`, which is empty, so previews run in Demo/Local mode until a staging project exists. Production values pasted into `STAGING` by mistake are refused. | `js/config.js` |
| WhatsApp link previews follow the same rule and ignore production Cloudflare variables on preview addresses | `functions/_middleware.js` |
| Payments function refuses live Razorpay keys or live mode when `INVITEX_ENV=staging` | `supabase/functions/sharing-campaign/index.ts` |
| Yellow "Staging" badge and banner on preview addresses; plain message for Supabase's "email rate limit exceeded" | `js/app.js` |
| Owner steps (new Supabase project, sign-in email, redirect URLs, Razorpay test keys) | `docs/STAGING_SETUP.md` |

Tests: `tests/static-checks.mjs` (7 addresses checked, plus the "production pasted into staging" case), `tests/og-preview-test.mjs` (3 new), `tests/payments-function-test.mjs` (2 new).

## 2. Three-minute creation

- Step 2 opens with a **Quick details** card: names, date, time, venue, city. The wording is already written. The full form (family names, more events, address, Maps, contact, languages) is one tap away under **All details** (a host who opens it once keeps it open on that device; invitations with several events or already published open it automatically).
- The link name is picked automatically (from the names, or occasion + date for Hindi/Punjabi-only names), so Publish works without inventing one.
- "Write my wording" is reachable from the quick card.
- Autosave was already in place ("Saving soon… ✓ Saved").

**Timing** (`tests/quick-create-timing.js`): 10 first-time-host personas (wedding, Hindi names, birthday, housewarming, puja with a slow older typist, anniversary, engagement and birthday on premium designs, corporate, Lohri gathering; 8 on phone, 2 on computer), each from the home page to "Send on WhatsApp". Measured app time plus modelled human time (reading each screen, choosing a design, typing every character at 1.5–3.5 characters a second).

| | Creation (no sign-up) | Sign-up (modelled separately) |
|---|---|---|
| Median | **95 s** (target ≤ 180 s) | 21 s + waiting for the confirmation email |
| p90 | 131 s | 29 s |
| Failures | 0 of 10 | – |

Honest limit: these are scripted personas, not 10 real people. The issue asks for at least 10 real first-time users; that needs real people on the staging site. The Admin page already measures it for real hosts ("Time to first invitation", median minutes from creating to publishing), so a small user test on staging gives the real number.

## 3. Premium designs

`tests/premium-audit-e2e.js`: all 12 designs at **360, 390, 768 px and 1366 px**, with a couple photo (portrait and landscape), in **English, Hindi and Punjabi** (all three at 360 px). For each: nothing wider than the screen, names fit, photo fills its frame without stretching, decorations not drawn over words, no empty gap under the photo, opening plays, Skip works. Plus reduced motion (all 12 open at once, no particles) and a slow connection (photo and fonts delayed 4 s: the opening shows at once and opens; the photo arrives afterwards).

Defects found and fixed:

| Defect | Designs | Fix |
|---|---|---|
| No way to skip the opening animation once it started | all 12 | Skip button (top right, 44 px) and tap anywhere / Esc; in English, Hindi, Punjabi |
| With a couple photo, bottom corner decorations drawn over the venue line | emerald-vows, candy-celebration and others at 768 px and computer | room kept below the text for the corners |
| With a couple photo, a large empty gap between photo and names | midnight-gala | the gap is now only kept when the design's artwork is shown |

Result after the fixes: 76 of 76 checks pass in Chromium. Contact sheets (one image per width) are in the CI artifact `invitex-staging-<browser>` under `premium-audit-<browser>/sheets/`.

## 4. One-tap RSVP

`tests/rsvp-integrity-e2e.js` (16 checks): direct link with no sign-in; identified guest has no required boxes and replies with one tap; a double tap saves once; clear confirmation with Change; editing changes the same reply; family-size limit refused (typed or with +); dropped connection shows a plain message in the guest's language and the retry saves once; general link needs only name and mobile; the same mobile from another phone is told it already replied; Hindi personal link. The database rules from PR #40 are still covered by `tests/rsvp-security-test.sh`.

## 5. Marketplace, payments, AI, music, WhatsApp, existing invitations

All existing suites still run in CI (unit, database, Chromium, WebKit). Five older browser tests now open "All details" first, because they drive the full form.

**Configurable 50/50 split, not applied:** `supabase/migrations/20261128_marketplace_split_settings.sql` adds `admin_mk_set_shares` (Super Admin only, logged, range and order checked). It does not change any percentage by itself; the standard share stays 60% until the owner runs `select public.admin_mk_set_shares('{"standard": 50}');`. Tested on the throwaway database (`tests/marketplace-split-test.sql`): a host can't change it, a sandbox ₹149 sale books ₹61.37 royalty and ₹61.38 for InviteX, earlier sales keep their old percentage, a refund reverses the royalty, the rollback removes the function.

## 6. Rollback

| What | How |
|---|---|
| Website changes | Revert this PR's merge commit on the staging branch (nothing reaches production until staging is merged into `main` with approval). |
| Staging config | `js/config.js` is one file; reverting it restores the old single config. |
| Payments guard | Only active when `INVITEX_ENV=staging` is set, so it changes nothing in production. |
| Split migration | Not applied. If applied later: `supabase/migrations/rollback/20261128_marketplace_split_settings_rollback.sql` (set the share back to 60 first). |

## 7. Needs the owner

1. Create the staging Supabase project and do the steps in `docs/STAGING_SETUP.md` (about 20 minutes).
2. Decide on the 50/50 split and approve running the migration on staging.
3. A short test on staging with real first-time users for the real three-minute number.
