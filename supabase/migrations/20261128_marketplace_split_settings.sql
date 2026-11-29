-- InviteX: make the designer marketplace revenue split configurable from the Admin page (Issue #57).
--
-- NOT YET APPLIED ANYWHERE except the throwaway test database. Needs the owner's approval before it is
-- run on the staging project, and separate approval before production.
--
-- What it does:
--   * adds admin_mk_set_shares(jsonb): the Super Admin can change the designer's share percentages
--     (standard / exclusive / referral / pilot bonus / cap). Every change is written to the admin log.
--   * does NOT change any percentage by itself. Today the standard share is 60% of net revenue.
--     To move to the proposed 50/50 standard split after owner review, run (as Super Admin, in the app or SQL editor):
--         select public.admin_mk_set_shares('{"standard": 50}');
--   * Sales already made keep the percentage stored on their ledger row; only new sales use the new split.
-- Rollback: supabase/migrations/rollback/20261128_marketplace_split_settings_rollback.sql
begin;

create or replace function public.admin_mk_set_shares(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.marketplace_settings := public._mk(); n public.marketplace_settings;
begin
  perform public._require_super_admin();
  n := s;
  if p ? 'standard'  then n.share_standard_pct  := (p->>'standard')::int;  end if;
  if p ? 'exclusive' then n.share_exclusive_pct := (p->>'exclusive')::int; end if;
  if p ? 'referral'  then n.share_referral_pct  := (p->>'referral')::int;  end if;
  if p ? 'bonus'     then n.pilot_bonus_pct     := (p->>'bonus')::int;     end if;
  if p ? 'cap'       then n.share_cap_pct       := (p->>'cap')::int;       end if;
  if n.share_standard_pct not between 0 and 90 or n.share_exclusive_pct not between 0 and 90 or n.share_referral_pct not between 0 and 90
     or n.pilot_bonus_pct not between 0 and 30 or n.share_cap_pct not between 0 and 95 then
    return jsonb_build_object('ok', false, 'code', 'out_of_range');
  end if;
  if n.share_standard_pct > n.share_exclusive_pct or n.share_exclusive_pct > n.share_referral_pct or n.share_referral_pct > n.share_cap_pct then
    return jsonb_build_object('ok', false, 'code', 'order', 'message', 'standard <= exclusive <= referral <= cap');
  end if;
  update public.marketplace_settings set share_standard_pct = n.share_standard_pct, share_exclusive_pct = n.share_exclusive_pct,
    share_referral_pct = n.share_referral_pct, pilot_bonus_pct = n.pilot_bonus_pct, share_cap_pct = n.share_cap_pct, updated_at = now()
   where id = 1;
  perform public._admin_log('marketplace.shares', 'settings', '1', 'designer share',
    jsonb_build_object('before', jsonb_build_object('standard', s.share_standard_pct, 'exclusive', s.share_exclusive_pct, 'referral', s.share_referral_pct, 'bonus', s.pilot_bonus_pct, 'cap', s.share_cap_pct),
                       'after',  jsonb_build_object('standard', n.share_standard_pct, 'exclusive', n.share_exclusive_pct, 'referral', n.share_referral_pct, 'bonus', n.pilot_bonus_pct, 'cap', n.share_cap_pct)));
  return jsonb_build_object('ok', true, 'standard', n.share_standard_pct, 'exclusive', n.share_exclusive_pct, 'referral', n.share_referral_pct, 'bonus', n.pilot_bonus_pct, 'cap', n.share_cap_pct);
end $$;
revoke all on function public.admin_mk_set_shares(jsonb) from public, anon;
grant execute on function public.admin_mk_set_shares(jsonb) to authenticated;

commit;
