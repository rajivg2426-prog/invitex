-- InviteX migration: bring the PRODUCTION database up to the release schema (3.0).
-- Found on 3 Dec 2026 by the pre-change schema check: production had never received two earlier
-- schema.sql updates that the code on main already expects:
--   * PR #42 (28 Nov, custom RSVP questions): column rsvps.answers, and get_rsvp_by_edit_token returning it
--   * 25 Nov paid-sharing "guest-side lock": get_public_invitation and submit_rsvp asking _guest_access()
-- plus the RSVP integrity fixes (20261128_rsvp_integrity.sql, which on its own would fail on production
-- because it writes rsvps.answers).
-- This file supersedes 20261128_rsvp_integrity.sql for production. It is idempotent and runs in one transaction.
-- Changes: one new column with a default (no data rewritten), three functions replaced. No other table or data change.
-- Rollback: migrations/rollback/20261203_production_catchup_rollback.sql (restores production's three functions as of
-- 3 Dec 2026; the new column is kept, empty answers are harmless to the old functions).
begin;
alter table public.rsvps add column if not exists answers jsonb not null default '{}'::jsonb;

create or replace function public.get_public_invitation(p_slug text, p_password text default null, p_guest_token text default null)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare inv invitations; g guests; v_hash text;
begin
  select * into inv from invitations where slug = lower(p_slug) and status = 'published' and published is not null;
  if not found then return jsonb_build_object('status','not_found'); end if;
  if inv.expires_at is not null and inv.expires_at < current_date then
    return jsonb_build_object('status','expired','title', inv.published #>> '{text,en,title}');
  end if;
  if not public._guest_access(inv.id) then
    return jsonb_build_object('status','not_open','title', inv.published #>> '{text,en,title}');
  end if;
  select password_hash into v_hash from invitation_secrets where invitation_id = inv.id;
  if v_hash is not null then
    if p_password is null then return jsonb_build_object('status','password_required'); end if;
    if crypt(p_password, v_hash) <> v_hash then return jsonb_build_object('status','wrong_password'); end if;
  end if;
  if p_guest_token is not null then
    select * into g from guests where token = p_guest_token and invitation_id = inv.id;
    if found and g.opened_at is null then update guests set opened_at = now() where id = g.id; end if;
  end if;
  return jsonb_build_object(
    'status','ok',
    'invitation', inv.published || jsonb_build_object('id', inv.id, 'slug', inv.slug),
    'guest', case when g.id is null then null else jsonb_build_object('name', g.name, 'phone', g.phone, 'email', g.email, 'allowed', g.allowed) end
  );
end $$;

create or replace function public.get_rsvp_by_edit_token(p_slug text, p_edit_token text)
returns jsonb language sql security definer set search_path = public, extensions stable as $$
  select to_jsonb(x) from (
    select r.ref, r.name, r.phone, r.email, r.status, r.adults, r.children, r.extra_names as "extraNames",
           r.food, r.requirements, r.message, r.event_ids as "eventIds", r.consent, r.lang, r.answers
      from rsvps r join invitations i on i.id = r.invitation_id
     where i.slug = lower(p_slug) and r.edit_token_hash = encode(digest(p_edit_token, 'sha256'), 'hex')
  ) x;
$$;

create or replace function public.submit_rsvp(p_slug text, p_payload jsonb, p_password text default null,
                                             p_guest_token text default null, p_edit_token text default null)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  inv invitations; g guests; existing rsvps;
  v_status text := p_payload->>'status';
  v_adults int := least(greatest(coalesce((p_payload->>'adults')::int, 0), 0), 50);
  v_children int := least(greatest(coalesce((p_payload->>'children')::int, 0), 0), 50);
  v_heads int; v_limit int; v_used int; v_ref text; v_token text; v_phone text; v_hash text;
  v_answers jsonb;
begin
  -- (PR #40) lock the invitation row: concurrent replies queue here, so the capacity check below
  -- always sees the replies saved just before it (no overbooking when two guests reply at once)
  select * into inv from invitations where slug = lower(p_slug) and status = 'published' and published is not null for update;
  if not found then return jsonb_build_object('status','error','code','notFound'); end if;
  if not public._guest_access(inv.id) then return jsonb_build_object('status','error','code','notOpen'); end if;
  select password_hash into v_hash from invitation_secrets where invitation_id = inv.id;
  if v_hash is not null and (p_password is null or crypt(p_password, v_hash) <> v_hash) then
    return jsonb_build_object('status','error','code','wrongPassword'); end if;
  if not inv.rsvp_enabled or (inv.rsvp_deadline is not null and inv.rsvp_deadline < current_date)
     or (inv.expires_at is not null and inv.expires_at < current_date) then
    return jsonb_build_object('status','error','code','rsvpClosed'); end if;

  -- validation (mirrors the client)
  if v_status is null or v_status not in ('yes','no','maybe') then return jsonb_build_object('status','error','code','required'); end if;
  if char_length(trim(coalesce(p_payload->>'name',''))) < 2 then return jsonb_build_object('status','error','code','required'); end if;
  v_phone := norm_phone(p_payload->>'phone');
  if length(v_phone) < 10 or length(v_phone) > 15 then return jsonb_build_object('status','error','code','invalidPhone'); end if;
  if coalesce((p_payload->>'consent')::boolean, false) is not true then return jsonb_build_object('status','error','code','needConsent'); end if;
  if v_status = 'no' then v_adults := 0; v_children := 0; end if;
  v_heads := v_adults + v_children;
  if v_status = 'yes' and v_heads < 1 then return jsonb_build_object('status','error','code','needPeople'); end if;

  -- the host's own questions: keep at most 5 short answers, and require the ones marked required (not for "no")
  select coalesce(jsonb_object_agg(a.key, left(trim(a.value), 300)), '{}'::jsonb) into v_answers
    from (select key, value from jsonb_each_text(case when jsonb_typeof(p_payload->'answers') = 'object' then p_payload->'answers' else '{}'::jsonb end)
           where key ~ '^[A-Za-z0-9_-]{1,40}$' and trim(value) <> '' limit 5) a;
  if v_status <> 'no' and exists (
       select 1 from jsonb_array_elements(case when jsonb_typeof(inv.published #> '{settings,questions}') = 'array'
                                               then inv.published #> '{settings,questions}' else '[]'::jsonb end) q
        where coalesce((q->>'required')::boolean, false) and trim(coalesce(q->>'label', '')) <> ''
          and coalesce(v_answers->>(q->>'id'), '') = '') then
    return jsonb_build_object('status','error','code','needAnswer'); end if;

  -- (PR #40) a personal link that does not belong to this invitation is refused, not treated as a general reply
  if p_guest_token is not null then
    select * into g from guests where token = p_guest_token and invitation_id = inv.id;
    if not found then return jsonb_build_object('status','error','code','notFound'); end if;
  end if;

  if p_edit_token is not null then
    select * into existing from rsvps where invitation_id = inv.id and edit_token_hash = encode(digest(p_edit_token, 'sha256'), 'hex');
    if not found then return jsonb_build_object('status','error','code','notFound'); end if;
  elsif exists (select 1 from rsvps where invitation_id = inv.id and ((g.id is not null and guest_id = g.id) or phone_norm = v_phone)) then
    return jsonb_build_object('status','error','code','duplicate');
  end if;

  -- (PR #40) editing a reply keeps the party-size limit of the guest it was first sent for
  if existing.id is not null and existing.guest_id is not null then
    select * into g from guests where id = existing.guest_id and invitation_id = inv.id;
  end if;
  v_limit := coalesce(nullif(g.allowed, 0), inv.max_per_invite);
  if v_status <> 'no' and v_limit > 0 and v_heads > v_limit then
    return jsonb_build_object('status','error','code','maxParty','n', v_limit); end if;
  if v_status = 'yes' and inv.max_total > 0 then
    select coalesce(sum(adults + children), 0) into v_used from rsvps
     where invitation_id = inv.id and status = 'yes' and (existing.id is null or id <> existing.id);
    if v_used + v_heads > inv.max_total then
      return jsonb_build_object('status','error','code','capacity','n', greatest(inv.max_total - v_used, 0)); end if;
  end if;

  if existing.id is not null then
    update rsvps set name = left(trim(p_payload->>'name'),120), phone = left(p_payload->>'phone',20), email = nullif(left(p_payload->>'email',160),''),
      status = v_status, adults = v_adults, children = v_children, extra_names = left(coalesce(p_payload->>'extraNames',''),500),
      food = coalesce(p_payload->>'food',''), requirements = left(coalesce(p_payload->>'requirements',''),500),
      message = left(coalesce(p_payload->>'message',''),1000), lang = coalesce(p_payload->>'lang','en'),
      event_ids = coalesce((select array_agg(x) from jsonb_array_elements_text(p_payload->'eventIds') x), '{}'),
      answers = v_answers
     where id = existing.id;
    return jsonb_build_object('status','ok','ref', existing.ref, 'editToken', p_edit_token, 'updated', true);
  end if;

  v_ref := 'IVX-' || upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 6));
  v_token := encode(gen_random_bytes(18), 'hex');
  insert into rsvps(invitation_id, guest_id, ref, name, phone, email, status, adults, children, extra_names, food,
                    requirements, message, event_ids, answers, lang, consent, edit_token_hash)
  values (inv.id, g.id, v_ref, left(trim(p_payload->>'name'),120), left(p_payload->>'phone',20), nullif(left(p_payload->>'email',160),''),
          v_status, v_adults, v_children, left(coalesce(p_payload->>'extraNames',''),500), coalesce(p_payload->>'food',''),
          left(coalesce(p_payload->>'requirements',''),500), left(coalesce(p_payload->>'message',''),1000),
          coalesce((select array_agg(x) from jsonb_array_elements_text(p_payload->'eventIds') x), '{}'), v_answers,
          coalesce(p_payload->>'lang','en'), true, encode(digest(v_token, 'sha256'), 'hex'));
  return jsonb_build_object('status','ok','ref', v_ref, 'editToken', v_token, 'updated', false);
exception when unique_violation then
  return jsonb_build_object('status','error','code','duplicate');
end $$;

revoke all on function public.submit_rsvp(text,jsonb,text,text,text) from public;
revoke all on function public.get_public_invitation(text,text,text) from public;
revoke all on function public.get_rsvp_by_edit_token(text,text) from public;
grant execute on function public.submit_rsvp(text,jsonb,text,text,text) to anon, authenticated;
grant execute on function public.get_public_invitation(text,text,text) to anon, authenticated;
grant execute on function public.get_rsvp_by_edit_token(text,text) to anon, authenticated;
commit;
