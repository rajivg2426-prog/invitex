-- Configurable designer revenue split (Issue #57), on the throwaway test database only.
-- Runs after tests/marketplace-test.sql (sh tests/run-marketplace-split-sql.sh). Fake Razorpay ids, no real money.
-- Ends with "marketplace split: all checks passed".
\set ON_ERROR_STOP 1
\i supabase/migrations/20261128_marketplace_split_settings.sql
insert into auth.users(id, email) values ('a5000000-0000-0000-0000-0000000000a5', 'host5@example.test') on conflict do nothing;
insert into public.profiles(user_id) values ('a5000000-0000-0000-0000-0000000000a5') on conflict do nothing;
do $$
declare r jsonb; v_design uuid; v_lic uuid; v_old int; n int;
  ad constant text := 'f0000000-0000-0000-0000-00000000000f';
  h5 constant text := 'a5000000-0000-0000-0000-0000000000a5';
begin
  select id into v_design from public.designs where status = 'live' order by created_at limit 1;
  assert v_design is not null, 'a live design from marketplace-test.sql';
  update public.designs set exclusive = false, exclusive_until = null where id = v_design;
  update public.designers set pilot_bonus_until = null where user_id = (select designer_id from public.designs where id = v_design);
  select count(*) into v_old from public.designer_ledger where kind = 'sale' and share_pct <> 50;

  -- only the Super Admin can change the split
  perform set_config('request.jwt.uid', h5, false);
  begin perform public.admin_mk_set_shares('{"standard":50}'); raise exception 'FAIL: a host changed the split';
  exception when insufficient_privilege then raise notice 'ok: a host cannot change the split'; end;
  perform set_config('request.jwt.uid', ad, false);
  assert public.admin_mk_set_shares('{"standard":95}')->>'code' = 'out_of_range', 'out of range refused';
  assert public.admin_mk_set_shares('{"standard":75}')->>'code' = 'order', 'standard above exclusive refused';
  assert (public._mk()).share_standard_pct = 60, 'refused changes leave the split as it was';
  r := public.admin_mk_set_shares('{"standard":50}');
  assert (r->>'ok')::boolean and (r->>'standard')::int = 50 and (public._mk()).share_standard_pct = 50, 'set to 50: ' || r::text;
  assert exists (select 1 from public.admin_log where action = 'marketplace.shares' and details->'before'->>'standard' = '60' and details->'after'->>'standard' = '50'), 'change is in the admin log';
  raise notice 'ok: Super Admin set the standard split to 50/50, logged';

  -- a sandbox sale: ₹149, Razorpay fee ₹3.52 → GST 22.73, net 122.75 → designer 61.37, InviteX 61.38
  r := public._svc_design_sale(h5::uuid, v_design, 14900, 352, 'razorpay', 'pay_split_50');
  assert (r->>'ok')::boolean, 'sale ' || r::text; v_lic := (r->>'license')::uuid;
  assert (r->'split'->>'pct')::int = 50 and (r->'split'->>'net')::int = 12275 and (r->'split'->>'designer')::int = 6137 and (r->'split'->>'platform')::int = 6138, '50/50 split: ' || (r->'split')::text;
  assert (select amount_paise from public.designer_ledger where license_id = v_lic and kind = 'sale') = 6137, 'royalty booked in the ledger';
  raise notice 'ok: 50/50 sale books 6137 paise royalty for the designer, 6138 for InviteX';
  -- earlier sales keep the share they were sold at
  select count(*) into n from public.designer_ledger where kind = 'sale' and share_pct <> 50;
  assert n = v_old and n > 0, 'earlier sales keep their old percentage';
  raise notice 'ok: earlier sales keep their percentage';
  -- refund inside the pending window reverses the royalty
  r := public._svc_design_refund(v_lic, 'host');
  assert (r->>'reversed')::int = 6137, 'refund reverses the royalty: ' || r::text;
  assert (select sum(amount_paise) from public.designer_ledger where license_id = v_lic) = 0, 'net royalty after refund is zero';
  raise notice 'ok: refund reverses the 50/50 royalty';
  -- and back
  assert (public.admin_mk_set_shares('{"standard":60}')->>'standard')::int = 60, 'set back to 60';
  raise notice 'marketplace split: all checks passed';
end $$;
\i supabase/migrations/rollback/20261128_marketplace_split_settings_rollback.sql
do $$ begin
  assert not exists (select 1 from pg_proc where proname = 'admin_mk_set_shares'), 'rollback removes the function';
  raise notice 'ok: rollback removes admin_mk_set_shares';
end $$;
