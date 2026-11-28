-- Rollback for 20261128_marketplace_split_settings.sql: removes the settings function.
-- It does not change the percentages; if the standard share was changed, set it back first:
--   select public.admin_mk_set_shares('{"standard": 60}');
begin;
drop function if exists public.admin_mk_set_shares(jsonb);
commit;
