-- InviteX release preflight: a READ-ONLY fingerprint of the database you are connected to.
-- Run it, paste its output into the release record, and use it three times:
--   1. before the backup (production)       -> the inventory the backup must match
--   2. on the restore rehearsal project      -> the restored copy must show the same numbers
--   3. just before the migration (production) -> proves you are on the right database, and nothing changed since the backup
-- It changes nothing: everything runs inside a read-only transaction that is rolled back.
-- Supabase does not expose the project reference to SQL; confirm it in the dashboard address
-- (…/project/<ref>/sql) and with the "known invitation" row below.
begin transaction read only;

select check_name, value from (
  select 1 as n, 'database / server time' as check_name, current_database() || ' · ' || to_char(now() at time zone 'UTC', 'YYYY-MM-DD HH24:MI "UTC"') as value
  union all select 2, 'invitations (published / all)', (select count(*) filter (where status = 'published') || ' / ' || count(*) from public.invitations)
  union all select 3, 'guests', (select count(*)::text from public.guests)
  union all select 4, 'rsvps (yes / all, checked in)', (select count(*) filter (where status = 'yes') || ' / ' || count(*) || ', ' || count(*) filter (where checked_in_at is not null) from public.rsvps)
  union all select 5, 'host accounts', (select count(*)::text from auth.users)
  union all select 6, 'newest invitation (slug · updated)', (select coalesce(slug, '(no link name)') || ' · ' || to_char(updated_at at time zone 'UTC', 'YYYY-MM-DD HH24:MI') from public.invitations order by updated_at desc limit 1)
  union all select 7, 'newest reply (ref · created)', (select ref || ' · ' || to_char(created_at at time zone 'UTC', 'YYYY-MM-DD HH24:MI') from public.rsvps order by created_at desc limit 1)
  union all select 8, 'stored files per bucket (count · MB)', (select coalesce(string_agg(b || ': ' || c || ' · ' || mb, '; ' order by b), 'none') from (
      select bucket_id as b, count(*) as c, round(coalesce(sum((metadata->>'size')::bigint), 0) / 1048576.0, 1) as mb from storage.objects group by bucket_id) x)
  union all select 11, 'file checksum list per bucket (md5 of names + eTags)', (select coalesce(string_agg(b || ': ' || h, '; ' order by b), 'none') from (
      select bucket_id as b, md5(string_agg(name || ':' || coalesce(metadata->>'eTag', '') || ':' || coalesce(metadata->>'size', ''), ',' order by name)) as h from storage.objects group by bucket_id) y)
  union all select 9, 'submit_rsvp fingerprint (md5)', (select md5(pg_get_functiondef('public.submit_rsvp(text,jsonb,text,text,text)'::regprocedure)))
  union all select 10, 'rsvp_integrity migration already applied?', (select case when pg_get_functiondef('public.submit_rsvp(text,jsonb,text,text,text)'::regprocedure) like '%published is not null for update%' then 'YES (do not apply again)' else 'no' end)
) t order by n;

rollback;
