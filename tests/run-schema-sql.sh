#!/bin/sh
# The schema, AI-credit, RSVP-question, admin and time-to-first-invitation SQL tests, each on a fresh
# throwaway database and in the order their headers require. Never touches a Supabase project.
# Usage: sh tests/run-schema-sql.sh   (needs a local PostgreSQL superuser for psql, as CI provides)
set -e
fresh() {
  psql -q -d postgres -f tests/supabase-stubs.sql >/dev/null 2>&1 || true
  psql -q -d ivx -c 'create role service_role nologin' >/dev/null 2>&1 || true
  for f in "$@"; do psql -q -d ivx -v ON_ERROR_STOP=1 -f "$f" >/dev/null; done
}
run() { # run <label> <sql file>: the file must finish without an error
  if psql -q -d ivx -v ON_ERROR_STOP=1 -f "$2" >/dev/null 2>/tmp/ivx-sql-err; then echo "PASS $1"; else echo "FAIL $1"; cat /tmp/ivx-sql-err; exit 1; fi
}
fresh supabase/schema.sql
run "schema: owners, guests and replies (schema-test.sql)" tests/schema-test.sql
fresh supabase/schema.sql
run "AI credits: allowance, take, refund, upgrade (ai-credits-test.sql)" tests/ai-credits-test.sql
fresh supabase/schema.sql supabase/admin.sql
run "admin roles and admin-only functions (admin-test.sql)" tests/admin-test.sql
run "schema checks on the admin database (schema-test.sql)" tests/schema-test.sql
run "host RSVP questions (rsvp-questions-test.sql)" tests/rsvp-questions-test.sql
run "time to first invitation (ttfi-test.sql)" tests/ttfi-test.sql
echo "all checks passed"
