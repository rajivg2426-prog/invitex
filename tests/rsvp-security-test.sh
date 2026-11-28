#!/bin/sh
# RSVP security checks for supabase/schema.sql (PR #40 hardening), on a throwaway local PostgreSQL.
# Never touches the production database. Usage: sh tests/rsvp-security-test.sh [schema.sql]
# Needs: a local PostgreSQL superuser for psql (CI starts one in a container).
SCHEMA=${1:-supabase/schema.sql}
set -e
psql -q -d postgres -f tests/supabase-stubs.sql >/dev/null 2>&1
psql -q -d ivx -v ON_ERROR_STOP=1 -f "$SCHEMA" >/dev/null 2>&1
psql -q -d ivx -v ON_ERROR_STOP=1 >/dev/null <<'SQL'
insert into auth.users(id) values ('11111111-1111-1111-1111-111111111111'),('22222222-2222-2222-2222-222222222222');
insert into invitations(id, owner_id, slug, status, data, published, max_total, max_per_invite) values
 ('aaaaaaaa-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','cap','published','{}','{"text":{"en":{"title":"Cap"}}}', 4, 4),
 ('aaaaaaaa-0000-0000-0000-000000000002','22222222-2222-2222-2222-222222222222','other','published','{}','{"text":{"en":{"title":"Other"}}}', 0, 0),
 ('aaaaaaaa-0000-0000-0000-000000000003','11111111-1111-1111-1111-111111111111','draftish','published','{}',null, 0, 0);
insert into guests(invitation_id, name, phone, token, allowed) values
 ('aaaaaaaa-0000-0000-0000-000000000001','Rakesh','9876543210','tok-cap', 2),
 ('aaaaaaaa-0000-0000-0000-000000000002','Stranger','9000000009','tok-other', 0);
SQL
PASS=0; FAIL=0
check() { if [ "$2" = "$3" ]; then echo "PASS $1"; PASS=$((PASS+1)); else echo "FAIL $1 — got '$2', want '$3'"; FAIL=$((FAIL+1)); fi; }
q() { psql -qtA -d ivx -c "set role anon; $1"; }
check "missing status is refused" "$(q "select public.submit_rsvp('cap','{\"name\":\"No Status\",\"phone\":\"9000000101\",\"consent\":true}')->>'code'")" "required"
check "a personal link from another invitation is refused" "$(q "select public.submit_rsvp('cap','{\"name\":\"Mixed\",\"phone\":\"9000000102\",\"status\":\"yes\",\"adults\":1,\"consent\":true}',null,'tok-other',null)->>'code'")" "notFound"
check "an invitation without a published snapshot takes no replies" "$(q "select public.submit_rsvp('draftish','{\"name\":\"Early\",\"phone\":\"9000000103\",\"status\":\"yes\",\"adults\":1,\"consent\":true}')->>'code'")" "notFound"
TOKEN=$(q "select public.submit_rsvp('cap','{\"name\":\"Rakesh\",\"phone\":\"9876543210\",\"status\":\"yes\",\"adults\":1,\"consent\":true}',null,'tok-cap',null)->>'editToken'")
check "the guest's personal reply is saved" "$( [ -n "$TOKEN" ] && echo yes)" "yes"
check "editing the reply keeps the guest's own limit of 2 (no personal link sent)" "$(q "select public.submit_rsvp('cap','{\"name\":\"Rakesh\",\"phone\":\"9876543210\",\"status\":\"yes\",\"adults\":3,\"consent\":true}',null,null,'$TOKEN')->>'code'")" "maxParty"
check "editing within the limit still works" "$(q "select public.submit_rsvp('cap','{\"name\":\"Rakesh\",\"phone\":\"9876543210\",\"status\":\"yes\",\"adults\":2,\"consent\":true}',null,null,'$TOKEN')->>'status'")" "ok"
# Concurrency: two guests reply at the same moment for the last 2 places (capacity 4, 2 used).
# Guest A's reply is held open for 2 seconds; guest B replies meanwhile.
( psql -qtA -d ivx -c "begin; set role anon; select public.submit_rsvp('cap','{\"name\":\"Guest A\",\"phone\":\"9000000201\",\"status\":\"yes\",\"adults\":2,\"consent\":true}')->>'status'; select pg_sleep(2); commit;" > /tmp/ivx-a.txt 2>&1 ) &
sleep 0.6
B=$(q "select public.submit_rsvp('cap','{\"name\":\"Guest B\",\"phone\":\"9000000202\",\"status\":\"yes\",\"adults\":2,\"consent\":true}')->>'code'")
wait
TOTAL=$(psql -qtA -d ivx -c "select coalesce(sum(adults+children),0) from rsvps where invitation_id='aaaaaaaa-0000-0000-0000-000000000001' and status='yes'")
check "two guests replying at once cannot go over capacity (second one is told it is full)" "$B/$TOTAL" "capacity/4"
echo "$PASS passed, $FAIL failed"
[ "$FAIL" = 0 ]
