# InviteX release 2026-11-28: production deployment and rollback plan

**Status: prepared, not deployed.** Nothing in this release has been merged into `main`, deployed to production, or run against the production Supabase database. Each step marked 🔒 needs the owner's explicit approval.

## 1. What is in the release

The branch `staging/invitex-release-2026-11-28` contains everything on `main` today (PRs #45–#54: pages.dev links, admin error display, card image fix, one-message WhatsApp sharing with per-version `&c=` previews, sample music and video library, default occasion music) plus:

| Change | Where | Database change? |
|---|---|---|
| Premium Motion Engine and 12 premium animated designs (replaces the 12 copied themes from PR #55, same ids) | `js/motion/*`, `css/motion.css`, `js/invite.js`, `js/themes.js` | No |
| Gallery: Premium animated filter, Opening animation filter, live looping previews | `js/gallery.js`, `js/wizard.js`, `css/app.css` | No |
| Editor in three steps: Choose, Personalise, Preview & Share (old 5-step links still work) | `js/wizard.js` | No |
| RSVP integrity hardening from PR #40 | `supabase/schema.sql`, `supabase/migrations/20261128_rsvp_integrity.sql` | **Yes: replaces one function** |
| AI design race fixes from PR #40 | `js/wizard.js` | No |
| Staging regression workflow (Chromium + WebKit, desktop + phone, database) | `.github/workflows/staging-regression.yml`, `tests/*` | No |

## 2. Before going live (go / no-go checklist)

1. **CI green** on the staging pull request: *Staging regression* (unit, database, Chromium, WebKit) and the existing *InviteX Playwright* workflow.
2. **Look at the Cloudflare preview** for the staging branch on a real Android phone and an iPhone: open one premium design and one classic design as a guest, tap Open, reply Yes, check the WhatsApp preview of a shared link.
   - ⚠️ The preview build uses the same `js/config.js` as production, so **anything created on the preview URL is saved in the production database**. Test with a throwaway account and delete the test invitation afterwards, or (better, for future releases) create a separate Supabase project for staging and point the staging branch at it.
3. **Payments stay in Razorpay test mode.** This release does not touch payment keys or prices.
4. **Owner sign-off** on the screenshots and test results in the pull request.

## 3. Deployment steps

| # | Step | Who | Approval |
|---|---|---|---|
| 1 | Take a database backup: Supabase dashboard → Database → Backups (or `pg_dump` of the `public` schema). Also save the current function: `select pg_get_functiondef('public.submit_rsvp(text,jsonb,text,text,text)'::regprocedure);` | Owner / developer | 🔒 |
| 2 | Apply `supabase/migrations/20261128_rsvp_integrity.sql` in the Supabase SQL editor. It only replaces `submit_rsvp`; no table, column or row changes; runs in one transaction. | Developer | 🔒 |
| 3 | Smoke test the database: publish a test invitation, reply Yes from a phone, edit the reply, reply again from a second phone with the same number (must say "already replied"). | Developer | |
| 4 | Merge the staging pull request into `main`. Cloudflare Pages builds and deploys `main` automatically (about 1–2 minutes). | Owner | 🔒 |
| 5 | Production smoke test (15 minutes): home page loads; create an invitation and pick a premium design; the three steps work; publish; open the guest link on a phone; the opening animation plays; RSVP works; WhatsApp share shows the card preview; music starts on first tap; admin page loads; Razorpay test checkout opens. | Owner + developer | |

The database step goes first on purpose: the new function accepts everything the current app sends, so the old app and the new app both work with it.

## 4. Rollback

| Problem | Rollback | Time |
|---|---|---|
| Anything wrong with the website (design, editor, guest page) | Cloudflare Pages → invitex → Deployments → the previous production deployment → **Rollback to this deployment**. Then revert the merge commit on `main` so the next deploy does not bring it back. | 1 minute |
| RSVP replies fail or behave differently | Run `supabase/migrations/rollback/20261128_rsvp_integrity_rollback.sql` in the Supabase SQL editor. It puts back the exact previous `submit_rsvp`. No data is lost: replies saved in between stay. | 1 minute |
| Database in a bad state (not expected: no data changes) | Restore the backup from step 1. | 10–30 minutes |

Both SQL files were tested on a throwaway PostgreSQL 16: the migration and the rollback apply cleanly, in either order, on top of the current schema.

## 5. After going live

- Watch the Admin → Activity and Usage screens for the first day (new invitations, replies).
- Ask two or three real hosts to try a premium design on their own phones.
- Existing invitations are unaffected: classic designs are unchanged, and the 12 premium ids were only ever on staging.

## 6. Known limits and follow-ups

- WebKit (Safari) tests run in GitHub Actions; they could not run in the build sandbox because the WebKit download was blocked there.
- Marketplace designers can't upload animated designs yet. The engine and the JSON format are ready (`docs/PREMIUM_ENGINE.md`); hooking them into the designer page, review and purchase flow is the next step and needs one new database column.
- A separate staging Supabase project is recommended so staging tests never write to production.
