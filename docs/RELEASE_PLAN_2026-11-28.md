# InviteX release: staging → production (PR #64)

**Status: prepared, not executed.** Nothing in this release has been merged into `main`, deployed to production, or run against the production Supabase database. Every step marked 🔒 needs the owner's explicit approval. Steps are done in order; a step that fails stops the release.

Release commit: `8d6043a` on `staging/invitex-release-2026-11-28` (PR #64 → `main`).
Current production: commit `ba4bb2d` (28 Nov 2026), Cloudflare deployment `94dffd3f`.

| Project | Supabase reference | Used by |
|---|---|---|
| **Production** | `elevbhlcxqnqgfsqplrk` | `invitex.pages.dev` only |
| Staging | `xkviizlddngtffomjyxn` | every other address (previews, staging alias) |

## 1. What is in the release

| PR | Change | Database change? |
|---|---|---|
| #55, #56 | Premium Motion Engine, 12 animated designs, 3-step editor, RSVP hardening, staging CI | **Yes: `submit_rsvp` (see §3)** |
| #58 | 3-minute creation, premium design fixes, one-tap RSVP checks; `js/config.js` picks the database by address | No |
| #59 | QR scanner: ZXing decoder with BarcodeDetector/jsQR fallbacks, scan from photo, Undo | No |
| #60 | Smarter gallery search, readable colours on any background | No |
| #61, #62 | One check-in engine for camera, photo and typed reference; clear messages; confirmation card; staging-only diagnostics | No |
| #63 | Forgot password, new-password screen from the reset email, Change password in Settings | No (Supabase Auth settings, §5) |

Not part of this release: `20261128_marketplace_split_settings.sql` (no code calls it) and a redeploy of the `sharing-campaign` function (its change only affects staging). Both are optional and separate.

## 2. Entry criteria (all must be true before step 1)

- [ ] PR #64: all CI checks green (unit, database, Chromium, WebKit, Cloudflare preview).
- [ ] Deployed staging build matches the release: the manual *Deployed staging build check* shows 60/60 files identical for the staging address.
- [ ] **Real-phone QR check-in on staging, all three required:**
  - [x] OnePlus, Chrome — passed 1 Dec 2026 (rajeev)
  - [ ] Samsung phone, Samsung Internet
  - [ ] iPhone, Safari
  Each test: open the guest's confirmation screen on another device, tap **Start scanning** on the phone, hold the QR in the frame → the green "Welcome! Guest checked in successfully." card with name, reference, adults, children and time; tap **Undo** → "Check-in undone"; scan again → checked in; scan a third time → "Already checked in". The **Scan from photo** button must be visible (proves the new build).
- [ ] **Password reset on staging:** Forgot password? → email arrives → link opens the staging address → Choose a new password → sign in with it. Settings → Account → Password changes it again.
- [ ] Owner has read this plan and the PR #64 review.

## 3. Backups with restoration evidence 🔒

A backup counts only when it has been read back and its contents match the live inventory.

1. **Inventory (production).** In the Supabase dashboard, open the SQL editor and check the address bar reads `…/project/elevbhlcxqnqgfsqplrk/…`. Run `supabase/release/preflight_fingerprint.sql` (read-only: it runs inside a read-only transaction and rolls back). Save the output as **Fingerprint A**. Note the time.
2. **Database backup.** Either confirm today's backup under Database → Backups (Pro plan and above), **and** take a portable copy you hold yourself:
   `supabase db dump --db-url "$PROD_DB_URL" -f prod-roles.sql --role-only`
   `supabase db dump --db-url "$PROD_DB_URL" -f prod-schema.sql`
   `supabase db dump --db-url "$PROD_DB_URL" -f prod-data.sql --use-copy --data-only`
   (`$PROD_DB_URL` is the connection string from Project Settings → Database; keep it out of chat, tickets and the repository.)
3. **Save the current function** (the exact text the rollback must match):
   `select pg_get_functiondef('public.submit_rsvp(text,jsonb,text,text,text)'::regprocedure);` → save as `submit_rsvp_before.sql`.
4. **Media backup.** Download every storage bucket (`invite-media`, and `designer-previews`, `designer-art`, `designer-source` if present), e.g. with the Supabase CLI linked to the production project: `supabase storage cp -r ss:///invite-media ./backup/invite-media --experimental`. Count the files: `find backup/<bucket> -type f | wc -l` per bucket. The counts must equal row 8 of Fingerprint A. Also record a checksum (SHA-256) of every downloaded file, so the copy can be checked again later without the live project.
5. **Readability check.** `head prod-data.sql` shows `COPY` blocks; `grep -c '^COPY' prod-data.sql` is non-zero; every file is non-empty; the dump files and media folder are copied to a second place (not the laptop alone).
6. **Restore rehearsal (strongly recommended).** Create a separate throwaway Supabase project (not staging, not production). Restore into it:
   `psql --single-transaction -v ON_ERROR_STOP=1 -d "$REHEARSAL_DB_URL" -f prod-roles.sql -f prod-schema.sql -c 'SET session_replication_role = replica' -f prod-data.sql`
   Upload the media folders to the same bucket names. Run `preflight_fingerprint.sql` there → **Fingerprint B**.
   **Pass:** rows 2–9 of A and B are identical (row 1 differs by time only; row 9, the function fingerprint, must match because the restore copies the function text). Row 11 (file names, sizes and eTags per bucket) should match too; if it differs only because re-uploaded files got new eTags, compare the SHA-256 list of the files downloaded back from the rehearsal project with the list from step 4 instead. Keep the rehearsal project until the release is verified, then delete it (never delete or overwrite the production backup).
7. **Record.** Keep Fingerprint A, B, the file counts and where the backup is stored, in the release record.

Stop if any count differs or a file can't be read.

## 4. Database change: confirm the exact database first 🔒

Never run the migration because a SQL editor happens to be open. Before running it:

1. The SQL editor's address bar shows **`elevbhlcxqnqgfsqplrk`** (production). The project name in the top bar is the production project.
2. Run `supabase/release/preflight_fingerprint.sql` again → **Fingerprint C**.
   - Rows 2–8 are equal to Fingerprint A, or only slightly higher (new replies since the backup). A large difference, or a newest invitation you don't recognise as production, means you are on the wrong database: **stop**.
   - Row 9 equals Fingerprint A's (the function hasn't changed since the backup).
   - Row 10 says **no**. If it says YES, the migration is already applied: do not run it again.
3. Run `supabase/migrations/20261128_rsvp_integrity.sql` (one transaction; replaces only `submit_rsvp`; no table or data change).
4. Run the preflight once more → **Fingerprint D**: rows 2–8 unchanged, row 9 different, row 10 **YES**.
5. **Database smoke test** on the current production site (old app, new function): reply Yes to a test invitation, edit the reply, reply again with the same phone number → "already replied".

The database step goes before the website step on purpose: the new function accepts everything the current production app sends.

## 5. Supabase Auth settings (production) 🔒

- Authentication → URL Configuration: **Site URL** `https://invitex.pages.dev`; **Redirect URLs** include `https://invitex.pages.dev/**`.
- Authentication → Emails → SMTP: a working sender. Send a password reset to yourself and confirm it arrives.
- Edge Functions → Secrets: `INVITEX_ENV` is not `staging`; `ALLOWED_ORIGIN` includes `https://invitex.pages.dev`; Razorpay keys and `PAYMENTS_LIVE_ALLOWED` are in the mode you intend.
- Cloudflare Pages → invitex → Settings: production branch is `main`.

## 6. Deploy 🔒

Merge PR #64 into `main`. Cloudflare Pages deploys `invitex.pages.dev` in 1–2 minutes. Wait for the *Cloudflare Pages* check on `main` to show the new deployment.

## 7. Production acceptance (about 20 minutes, on real phones)

- [ ] The top badge says **Production** (not Staging). The manual *Deployed staging build check* with `hosts=invitex.pages.dev` shows 60/60 files identical to the release.
- [ ] Create an invitation with a premium design, publish, open the guest link on a phone, reply Yes; the WhatsApp preview shows the card.
- [ ] **QR check-in** on a phone: scan the guest's pass → Welcome card; Undo; scan again; "Already checked in" on a repeat.
- [ ] **Password:** Forgot password? → email → link opens `invitex.pages.dev` → Choose a new password → sign in with it.
- [ ] Admin page loads; Razorpay checkout opens in the intended mode.
- [ ] Note the results (device, browser, time) in the release record.

Any failure → §8.

## 8. Rollback

| Problem | Action | Time |
|---|---|---|
| Website, scanner, editor or guest page wrong | Cloudflare Pages → invitex → Deployments → deployment of `ba4bb2d` (`94dffd3f`) → **Rollback to this deployment**; then revert the PR #64 merge on `main` so the next deploy doesn't bring it back. | 1 min |
| Replies fail or behave differently | Run `supabase/migrations/rollback/20261128_rsvp_integrity_rollback.sql` on production (same project check as §4). Preflight row 9 must then equal Fingerprint A's. Replies saved in between are kept. | 1 min |
| Reset emails open the wrong address | Fix Site URL and Redirect URLs (§5). | 2 min |
| Database damaged (not expected: nothing changes tables or data) | Restore from §3 (the rehearsal in §3.6 is the practised procedure). | 30–60 min |

The migration and its rollback were tested on a throwaway PostgreSQL 16: both apply cleanly, in either order, and the preflight detects each state (row 10).

## 9. After going live

- Watch Admin → Activity and Usage for the first day.
- Keep the backup and the fingerprints for at least 30 days.
- Samsung Internet and iPhone Safari results go into the device record alongside OnePlus.
