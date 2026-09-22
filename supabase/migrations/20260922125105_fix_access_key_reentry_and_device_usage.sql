-- Fix access-key re-entry semantics.
-- A redeemed device may resume the key during the same expiry window
-- without consuming another device-use slot. New devices consume one slot.
-- Device-lock mode remains an explicit admin option.

create or replace function public.redeem_access_key(p_code text, p_session_token text, p_device_token text)
returns table(id uuid, plan text, expires_at timestamptz, session_token text)
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_row public.access_keys%rowtype;
  v_now timestamptz := now();
  v_exp timestamptz;
  v_lock boolean := false;
  v_existing_session public.access_key_sessions%rowtype;
begin
  if length(trim(p_session_token)) < 16 then raise exception 'Invalid session token'; end if;
  if length(trim(p_device_token)) < 16 then raise exception 'Invalid device token'; end if;

  select coalesce(a.access_key_device_lock_enabled, false)
    into v_lock
  from public.app_settings a
  where a.id = true;

  select * into v_row
  from public.access_keys
  where code = upper(trim(p_code))
  for update;

  if not found then raise exception 'Invalid access key'; end if;

  if v_row.expires_at is not null and v_row.expires_at <= v_now then
    update public.access_keys
      set status = 'EXPIRED', updated_at = v_now
      where public.access_keys.id = v_row.id and status = 'ACTIVE';
    raise exception 'Access key has expired';
  end if;

  if v_row.status <> 'ACTIVE' then raise exception 'Access key is not active'; end if;

  v_exp := coalesce(v_row.expires_at, v_now + make_interval(hours => v_row.duration_hours));

  select s.* into v_existing_session
  from public.access_key_sessions s
  where s.access_key_id = v_row.id
    and s.device_token = p_device_token
  limit 1;

  if found then
    update public.access_key_sessions s
      set session_token = p_session_token
      where s.id = v_existing_session.id;

    update public.access_keys ak
      set expires_at = v_exp,
          session_token = p_session_token,
          session_created_at = v_now,
          updated_at = v_now
      where ak.id = v_row.id;

    return query select v_row.id, v_row.plan, v_exp, p_session_token;
    return;
  end if;

  if v_lock and exists (
    select 1 from public.access_key_sessions s
    where s.access_key_id = v_row.id
      and s.device_token <> p_device_token
  ) then
    raise exception 'Access key is locked to another device';
  end if;

  if v_row.uses >= v_row.max_uses then
    raise exception 'Access key has reached its usage limit';
  end if;

  insert into public.access_key_sessions(access_key_id, device_token, session_token, created_at)
    values (v_row.id, p_device_token, p_session_token, v_now);

  update public.access_keys ak
    set uses = ak.uses + 1,
        activated_at = coalesce(ak.activated_at, v_now),
        expires_at = v_exp,
        session_token = p_session_token,
        session_created_at = v_now,
        updated_at = v_now
    where ak.id = v_row.id;

  return query select v_row.id, v_row.plan, v_exp, p_session_token;
end;
$function$;

drop function if exists public.redeem_access_key(text, text);
