-- Starstuff 4/4: optional Web Push reminders (opt-in per device). Spec: STARSTUFF_MASTER_SPECIFICATION.md §8, §13.
-- No cron secret or job is created here; docs/DEPLOYMENT.md has the owner-run Vault + pg_cron template.

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.owner_profile (owner_id) on delete cascade,
  device_id uuid not null,
  -- Known browser push services only (validated again in the Edge Function):
  -- FCM (Chrome/Android), Apple Web Push, Mozilla autopush, Windows Push Notification Services (Edge).
  endpoint text not null unique check (
    length(endpoint) <= 1000
    and endpoint ~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*web\.push\.apple\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)/[^[:space:]]+$'
  ),
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{87}$'),
  auth_key text not null check (auth_key ~ '^[A-Za-z0-9_-]{22}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, device_id)
);

create table public.reminder_deliveries (
  subscription_id uuid not null references public.push_subscriptions (id) on delete cascade,
  play_date date not null,
  status text not null check (status in ('pending', 'sent', 'failed')),
  attempted_at timestamptz not null default now(),
  status_code integer,
  primary key (subscription_id, play_date)
);

-- Register or replace this device's subscription (at most 10 per owner).
create function public.push_register(p_owner_id uuid, p_device_id uuid, p_endpoint text, p_p256dh text, p_auth text)
returns jsonb
language plpgsql set search_path = '' as $$
begin
  perform starstuff_private.lock_owner(p_owner_id);
  -- The same endpoint moving to another device id replaces the old row.
  delete from public.push_subscriptions
  where endpoint = p_endpoint and not (owner_id = p_owner_id and device_id = p_device_id);
  insert into public.push_subscriptions (owner_id, device_id, endpoint, p256dh, auth_key)
  values (p_owner_id, p_device_id, p_endpoint, p_p256dh, p_auth)
  on conflict (owner_id, device_id) do update
    set endpoint = excluded.endpoint, p256dh = excluded.p256dh, auth_key = excluded.auth_key, updated_at = now();
  if (select count(*) from public.push_subscriptions where owner_id = p_owner_id) > 10 then
    perform starstuff_private.fail('PUSH_LIMIT', 'at most 10 devices can receive reminders');
  end if;
  return jsonb_build_object('enabled', true);
end;
$$;

create function public.push_unregister(p_owner_id uuid, p_device_id uuid) returns jsonb
language plpgsql set search_path = '' as $$
begin
  perform starstuff_private.get_owner(p_owner_id);
  delete from public.push_subscriptions where owner_id = p_owner_id and device_id = p_device_id;
  return jsonb_build_object('enabled', false);
end;
$$;

create function public.push_status(p_owner_id uuid, p_device_id uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform starstuff_private.get_owner(p_owner_id);
  return jsonb_build_object('enabled',
    exists (select 1 from public.push_subscriptions where owner_id = p_owner_id and device_id = p_device_id));
end;
$$;

-- Called by send-reminders after the cron secret check. At 19:xx IST, unless the owner has
-- finished all of today's games, claims one delivery per subscription for today (at most once,
-- even if the job runs twice) and returns the claimed subscriptions. Prunes claims > 90 days old.
create function public.reminder_claim(p_now timestamptz default null) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_now timestamptz := coalesce(p_now, now());
  v_local timestamp := v_now at time zone 'Asia/Kolkata';
  v_date date := starstuff_private.ist_date(v_now);
  v_hour integer := extract(hour from v_local)::integer;
  v_profile public.owner_profile;
  v_scheduled integer;
  v_finished integer;
  v_deliveries jsonb;
begin
  delete from public.reminder_deliveries where play_date < v_date - 90;
  if v_hour <> 19 then
    return jsonb_build_object('playDate', v_date, 'skipped', 'wrong_hour', 'deliveries', '[]'::jsonb);
  end if;
  select * into v_profile from public.owner_profile where singleton;
  if not found or v_profile.launch_date is null then
    return jsonb_build_object('playDate', v_date, 'skipped', 'not_launched', 'deliveries', '[]'::jsonb);
  end if;
  select count(*) into v_scheduled from public.challenge_schedule where owner_id = v_profile.owner_id and play_date = v_date;
  select count(*) into v_finished from public.game_attempts
  where owner_id = v_profile.owner_id and play_date = v_date and result is not null;
  if v_scheduled > 0 and v_finished >= v_scheduled then
    return jsonb_build_object('playDate', v_date, 'skipped', 'all_complete', 'deliveries', '[]'::jsonb);
  end if;

  with claimed as (
    insert into public.reminder_deliveries (subscription_id, play_date, status)
    select id, v_date, 'pending' from public.push_subscriptions where owner_id = v_profile.owner_id
    on conflict (subscription_id, play_date) do nothing
    returning subscription_id
  )
  select jsonb_agg(jsonb_build_object('subscriptionId', p.id, 'endpoint', p.endpoint, 'p256dh', p.p256dh, 'auth', p.auth_key)
                   order by p.created_at, p.id)
  into v_deliveries
  from claimed c join public.push_subscriptions p on p.id = c.subscription_id;
  return jsonb_build_object('playDate', v_date, 'skipped', null, 'deliveries', coalesce(v_deliveries, '[]'::jsonb));
end;
$$;

-- Records a delivery outcome; 404/410 from the push service removes the dead subscription.
create function public.reminder_record(p_subscription_id uuid, p_play_date date, p_status text, p_status_code integer)
returns jsonb
language plpgsql set search_path = '' as $$
begin
  if p_status not in ('sent', 'failed') then
    perform starstuff_private.fail('INVALID_REQUEST', 'status must be sent or failed');
  end if;
  if p_status_code in (404, 410) then
    delete from public.push_subscriptions where id = p_subscription_id;
    return jsonb_build_object('removed', true);
  end if;
  update public.reminder_deliveries
  set status = p_status, status_code = p_status_code, attempted_at = now()
  where subscription_id = p_subscription_id and play_date = p_play_date;
  return jsonb_build_object('removed', false);
end;
$$;

alter table public.push_subscriptions enable row level security;
alter table public.reminder_deliveries enable row level security;
revoke all on table public.push_subscriptions, public.reminder_deliveries from public, anon, authenticated;
grant select, insert, update, delete on table public.push_subscriptions, public.reminder_deliveries to service_role;

revoke all on all functions in schema starstuff_private from public, anon, authenticated;
grant execute on all functions in schema starstuff_private to service_role;
revoke all on function public.push_register(uuid, uuid, text, text, text), public.push_unregister(uuid, uuid),
  public.push_status(uuid, uuid), public.reminder_claim(timestamptz), public.reminder_record(uuid, date, text, integer)
  from public, anon, authenticated;
grant execute on function public.push_register(uuid, uuid, text, text, text), public.push_unregister(uuid, uuid),
  public.push_status(uuid, uuid), public.reminder_claim(timestamptz), public.reminder_record(uuid, date, text, integer)
  to service_role;
