#!/bin/bash
# InviteX regression runner (used by .github/workflows/staging-regression.yml, also runs locally).
#
#   bash tests/run-regression.sh unit              # no browser, no database
#   bash tests/run-regression.sh db                # needs a local PostgreSQL superuser for psql
#   bash tests/run-regression.sh browser chromium  # needs the site served at $BASE (default http://localhost:8765/)
#   bash tests/run-regression.sh browser webkit
#
# Every suite runs even if an earlier one fails; the script fails at the end if any did.
# A table of results is written to $SUMMARY (GitHub's job summary in CI).
# Everything uses Demo/Local mode, fake payment providers and a throwaway database:
# nothing here touches the production Supabase project, Razorpay or Cloudflare.
GROUP=${1:-unit}; BROWSER=${2:-chromium}
export BASE=${BASE:-http://localhost:8765/}
OUT=${OUT:-tests/e2e-output/regression}; mkdir -p "$OUT/logs"
SUMMARY=${GITHUB_STEP_SUMMARY:-$OUT/summary.md}
FAILED=0
echo "### ${GROUP}$( [ "$GROUP" = browser ] && echo " ($BROWSER)")" >> "$SUMMARY"
echo "| Suite | Result | Checks passed | Checks failed |" >> "$SUMMARY"
echo "|---|---|---|---|" >> "$SUMMARY"

run() { # run <name> <command…>
  local name=$1; shift
  local log="$OUT/logs/${GROUP}-${BROWSER}-${name//[^A-Za-z0-9._-]/_}.log"
  echo "::group::$name"
  "$@" > "$log" 2>&1; local code=$?
  cat "$log"
  echo "::endgroup::"
  local p f
  p=$(grep -cE '^(PASS|ok )|^ok:|NOTICE:  (ok|PASS)|all checks passed' "$log"); f=$(grep -cE '^(FAIL|CRASH|not ok)|FAIL[: ]' "$log")
  if [ $code -eq 0 ]; then echo "| $name | ✅ pass | $p | $f |" >> "$SUMMARY"; else echo "| $name | ❌ fail (exit $code) | $p | $f |" >> "$SUMMARY"; FAILED=1; echo "::error::$name failed"; fi
}

case $GROUP in
  unit)
    run "JavaScript syntax" bash -c 'set -e; for f in $(git ls-files "js/*.js" | grep -v "js/vendor/"); do node --check "$f"; done; echo "PASS all app scripts parse"'
    run "Production config & RSVP invariants (PR #40)" node tests/static-checks.mjs
    run "Motion engine & 12 premium designs" node tests/motion-engine-test.mjs
    run "WhatsApp link previews" node tests/og-preview-test.mjs
    run "Copy engine" node tests/copy-engine-test.mjs
    run "Copy Edge Function" node tests/copy-function-test.mjs
    run "AI art Edge Function" node tests/ai-function-test.mjs
    run "Cartoon couple Edge Function (make-caricature)" node tests/caricature-function-test.mjs
    ;;
  db)
    run "RSVP security (PR #40)" sh tests/rsvp-security-test.sh
    run "Paid sharing database" sh tests/run-billing-sql.sh
    run "Marketplace database" sh tests/run-marketplace-sql.sh
    run "Payments Edge Functions (fake Razorpay)" bash -c 'sh tests/run-billing-sql.sh >/dev/null && node tests/payments-function-test.mjs'
    run "Design purchase Edge Function (fake Razorpay)" bash -c 'sh tests/run-marketplace-sql.sh >/dev/null && node tests/design-purchase-function-test.mjs'
    run "Configurable 50/50 designer split, sandbox sale + refund (Issue #57)" sh tests/run-marketplace-split-sql.sh
    run "Schema, AI credits, admin, RSVP questions, time to first invitation" sh tests/run-schema-sql.sh
    ;;
  browser)
    export BROWSER
    if [ "$BROWSER" = chromium ]; then
      # the full browser suite (written for Chromium)
      for t in e2e.js design-studio.js design-studio-e2e.js studio-e2e.js ai-studio.js ai-design-e2e.js reference-image.js calligraphy.js calligraphy-e2e.js calligraphy-pages-e2e.js calligraphy-export-e2e.js copy-studio-e2e.js copy-v2-e2e.js home-e2e.js settings-e2e.js sample-library-e2e.js whatsapp-card-e2e.js share-link-card-e2e.js share-card-photo-e2e.js simple-home-e2e.js invite-order-e2e.js; do
        run "$t" node "tests/$t"
      done
      if command -v psql >/dev/null && psql -d postgres -c 'select 1' >/dev/null 2>&1; then
        run "admin-e2e.js" bash -c 'freshdb() { psql -q -d postgres -f tests/supabase-stubs.sql >/dev/null 2>&1; psql -q -d ivx -c "create role service_role nologin" >/dev/null 2>&1; for f in supabase/schema.sql supabase/admin.sql tests/admin-seed.sql; do psql -q -d ivx -v ON_ERROR_STOP=1 -f $f >/dev/null || exit 1; done; }; freshdb && node tests/admin-e2e.js'
        run "designer-e2e.js" bash -c 'sh tests/run-marketplace-sql.sh >/dev/null && psql -q -d ivx -f tests/admin-seed.sql >/dev/null && node tests/designer-e2e.js'
        run "marketplace-admin-e2e.js" bash -c 'sh tests/run-marketplace-sql.sh >/dev/null && psql -q -d ivx -f tests/admin-seed.sql >/dev/null && node tests/marketplace-admin-e2e.js'
        run "billing-e2e.mjs" bash -c 'sh tests/run-billing-sql.sh >/dev/null && node tests/billing-e2e.mjs'
        run "designer-card-e2e.mjs" bash -c 'sh tests/run-marketplace-sql.sh >/dev/null && node tests/designer-card-e2e.mjs'
      fi
    fi
    # guest-side suites run in both engines; premium designs on phone and desktop
    for t in guest-v2-e2e.js rsvp-onetap.js rsvp-integrity-e2e.js v24-e2e.js premium-gallery-e2e.js welcome-merge-e2e.js; do run "$t ($BROWSER)" node "tests/$t"; done
    # Cartoon Couple: the 4 scenes on the guest page, own cartoon, editor, reduced motion (PR #69/#70)
    run "caricature-e2e.js ($BROWSER)" node tests/caricature-e2e.js "tests/e2e-output/caricature-$BROWSER"
    # InviteX 3.2 premium artistic pilot: Royal Rajasthan Heritage (layers, en/hi/pa, long names, own photo and colour, reduced motion, editor, publish + RSVP + QR), with a recording
    run "heritage-e2e.js ($BROWSER)" env RECORD=1 node tests/heritage-e2e.js "tests/e2e-output/heritage-$BROWSER"
    # InviteX 3.2 Royal collection: the pilot + five painted designs (doors, painted card, live words in en/hi/pa, long names, photo, share card, reduced motion, editor)
    run "royal-collection-e2e.js ($BROWSER, six designs)" node tests/royal-collection-e2e.js "tests/e2e-output/royal-collection-$BROWSER"
    # check-in QR scanner: real InviteX passes through ZXing/jsQR, photo upload, Undo; live fake camera in Chromium
    run "qr-checkin-e2e.js ($BROWSER)" node tests/qr-checkin-e2e.js "tests/e2e-output/qr-checkin-$BROWSER"
    # check-in in online mode: real supabase-js + real database rules in a throwaway PostgreSQL, with network delay
    if command -v psql >/dev/null && psql -d postgres -c 'select 1' >/dev/null 2>&1; then
      run "checkin-online-e2e.js ($BROWSER)" node tests/checkin-online-e2e.js "tests/e2e-output/checkin-online-$BROWSER"
      run "password-e2e.js ($BROWSER)" node tests/password-e2e.js
    fi
    # Issue #57: three-minute creation (10 personas, timing table) and the 12-design audit at 360/390/768/1366 px
    run "quick-create-timing.js ($BROWSER)" node tests/quick-create-timing.js "tests/e2e-output/quick-create-$BROWSER"
    run "premium-audit-e2e.js ($BROWSER, 360/390/768/1366 px, en/hi/pa)" node tests/premium-audit-e2e.js "tests/e2e-output/premium-audit-$BROWSER"
    run "premium-customise-e2e.js ($BROWSER: gallery search; photo, colour, font, wording on all 12 designs)" node tests/premium-customise-e2e.js "tests/e2e-output/premium-customise-$BROWSER"
    run "premium-designs-e2e.js ($BROWSER, phone)" env DEVICE=phone node tests/premium-designs-e2e.js "tests/e2e-output/premium-$BROWSER-phone"
    run "premium-designs-e2e.js ($BROWSER, desktop)" env DEVICE=desktop SHOTS=0 node tests/premium-designs-e2e.js "tests/e2e-output/premium-$BROWSER-desktop"
    # InviteX 4.0: all 16 templates at 320/360/390/430/1366 px, every palette, long names, hi/pa, photo, calm and reduced motion, versions
    run "v4-design-e2e.js ($BROWSER, 16 templates, 320-1366 px)" node tests/v4-design-e2e.js "tests/e2e-output/v4-design-$BROWSER"
    ;;
  firefox)
    # Firefox: the guest page design suite (the full browser suite was written for Chromium and WebKit)
    run "v4-design-e2e.js (firefox, 16 templates, 320-1366 px)" env BROWSER=firefox node tests/v4-design-e2e.js "tests/e2e-output/v4-design-firefox"
    ;;
esac
echo "" >> "$SUMMARY"
exit $FAILED
