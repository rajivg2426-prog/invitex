-- ROLLBACK for 20261203_production_catchup.sql: puts production's three guest functions back exactly as they were
-- on 3 Dec 2026 (taken from the production schema dump; submit_rsvp md5 8c01917aec611516835b9554942ba3f3).
-- Use only if replies or the guest page misbehave after the catch-up. The rsvps.answers column is kept: the old
-- functions ignore it, and dropping it would delete any answers saved in between.
begin;
CREATE OR REPLACE FUNCTION public.get_public_invitation(p_slug text, p_password text DEFAULT NULL::text, p_guest_token text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare inv invitations; g guests; v_hash text;
begin
  select * into inv from invitations where slug = lower(p_slug) and status = 'published' and published is not null;
  if not found then return jsonb_build_object('status','not_found'); end if;
  if inv.expires_at is not null and inv.expires_at < current_date then
    return jsonb_build_object('status','expired','title', inv.published #>> '{text,en,title}');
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
end $function$

;

CREATE OR REPLACE FUNCTION public.get_rsvp_by_edit_token(p_slug text, p_edit_token text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
  select to_jsonb(x) from (
    select r.ref, r.name, r.phone, r.email, r.status, r.adults, r.children, r.extra_names as "extraNames",
           r.food, r.requirements, r.message, r.event_ids as "eventIds", r.consent, r.lang
      from rsvps r join invitations i on i.id = r.invitation_id
     where i.slug = lower(p_slug) and r.edit_token_hash = encode(digest(p_edit_token, 'sha256'), 'hex')
  ) x;
$function$

;

CREATE OR REPLACE FUNCTION public.submit_rsvp(p_slug text, p_payload jsonb, p_password text DEFAULT NULL::text, p_guest_token text DEFAULT NULL::text, p_edit_token text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare
  inv invitations; g guests; existing rsvps;
  v_status text := p_payload->>'status';
  v_adults int := least(greatest(coalesce((p_payload->>'adults')::int, 0), 0), 50);
  v_children int := least(greatest(coalesce((p_payload->>'children')::int, 0), 0), 50);
  v_heads int; v_limit int; v_used int; v_ref text; v_token text; v_phone text; v_hash text;
begin
  select * into inv from invitations where slug = lower(p_slug) and status = 'published';
  if not found then return jsonb_build_object('status','error','code','notFound'); end if;
  select password_hash into v_hash from invitation_secrets where invitation_id = inv.id;
  if v_hash is not null and (p_password is null or crypt(p_password, v_hash) <> v_hash) then
    return jsonb_build_object('status','error','code','wrongPassword'); end if;
  if not inv.rsvp_enabled or (inv.rsvp_deadline is not null and inv.rsvp_deadline < current_date)
     or (inv.expires_at is not null and inv.expires_at < current_date) then
    return jsonb_build_object('status','error','code','rsvpClosed'); end if;

  -- validation (mirrors the client)
  if v_status not in ('yes','no','maybe') then return jsonb_build_object('status','error','code','required'); end if;
  if char_length(trim(coalesce(p_payload->>'name',''))) < 2 then return jsonb_build_object('status','error','code','required'); end if;
  v_phone := norm_phone(p_payload->>'phone');
  if length(v_phone) < 10 or length(v_phone) > 15 then return jsonb_build_object('status','error','code','invalidPhone'); end if;
  if coalesce((p_payload->>'consent')::boolean, false) is not true then return jsonb_build_object('status','error','code','needConsent'); end if;
  if v_status = 'no' then v_adults := 0; v_children := 0; end if;
  v_heads := v_adults + v_children;
  if v_status = 'yes' and v_heads < 1 then return jsonb_build_object('status','error','code','needPeople'); end if;

  if p_guest_token is not null then select * into g from guests where token = p_guest_token and invitation_id = inv.id; end if;

  if p_edit_token is not null then
    select * into existing from rsvps where invitation_id = inv.id and edit_token_hash = encode(digest(p_edit_token, 'sha256'), 'hex');
    if not found then return jsonb_build_object('status','error','code','notFound'); end if;
  elsif exists (select 1 from rsvps where invitation_id = inv.id and ((g.id is not null and guest_id = g.id) or phone_norm = v_phone)) then
    return jsonb_build_object('status','error','code','duplicate');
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
      event_ids = coalesce((select array_agg(x) from jsonb_array_elements_text(p_payload->'eventIds') x), '{}')
     where id = existing.id;
    return jsonb_build_object('status','ok','ref', existing.ref, 'editToken', p_edit_token, 'updated', true);
  end if;

  v_ref := 'IVX-' || upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 6));
  v_token := encode(gen_random_bytes(18), 'hex');
  insert into rsvps(invitation_id, guest_id, ref, name, phone, email, status, adults, children, extra_names, food,
                    requirements, message, event_ids, lang, consent, edit_token_hash)
  values (inv.id, g.id, v_ref, left(trim(p_payload->>'name'),120), left(p_payload->>'phone',20), nullif(left(p_payload->>'email',160),''),
          v_status, v_adults, v_children, left(coalesce(p_payload->>'extraNames',''),500), coalesce(p_payload->>'food',''),
          left(coalesce(p_payload->>'requirements',''),500), left(coalesce(p_payload->>'message',''),1000),
          coalesce((select array_agg(x) from jsonb_array_elements_text(p_payload->'eventIds') x), '{}'),
          coalesce(p_payload->>'lang','en'), true, encode(digest(v_token, 'sha256'), 'hex'));
  return jsonb_build_object('status','ok','ref', v_ref, 'editToken', v_token, 'updated', false);
exception when unique_violation then
  return jsonb_build_object('status','error','code','duplicate');
end $function$

;

revoke all on function public.submit_rsvp(text,jsonb,text,text,text) from public;
revoke all on function public.get_public_invitation(text,text,text) from public;
revoke all on function public.get_rsvp_by_edit_token(text,text) from public;
grant execute on function public.submit_rsvp(text,jsonb,text,text,text) to anon, authenticated;
grant execute on function public.get_public_invitation(text,text,text) to anon, authenticated;
grant execute on function public.get_rsvp_by_edit_token(text,text) to anon, authenticated;
commit;
