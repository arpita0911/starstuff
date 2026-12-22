-- Starstuff 1/4: core schema, owner singleton, immutable reviewed content, pack import.
-- Spec: docs/spec/STARSTUFF_MASTER_SPECIFICATION.md §8, staged plan docs/STAGED_CONTENT_PLAN.md.
-- Security model: RLS on every table with no client policies; anon/authenticated get no table or
-- function privileges; only service_role (Edge Functions and owner CLI) may execute the RPCs.
-- Functions are SECURITY INVOKER with an empty search_path and fully qualified names.

create extension if not exists pgcrypto with schema extensions;

create schema if not exists starstuff_private;
revoke all on schema starstuff_private from public, anon, authenticated;
grant usage on schema starstuff_private to service_role;

-- Enum order is the fixed game order used for sorting.
create type public.game_id as enum ('cosmic_mystery', 'name_that_space', 'fact_or_fiction', 'space_trivia', 'starspell');
create type public.difficulty as enum ('easy', 'medium', 'hard');

-- ---------------------------------------------------------------- helpers
-- Raise a typed error: message "STARSTUFF:<CODE>: <detail>" (parsed by the Edge Function).
create function starstuff_private.fail(p_code text, p_detail text) returns void
language plpgsql volatile set search_path = '' as $$
begin
  raise exception using errcode = 'P0001', message = 'STARSTUFF:' || p_code || ': ' || p_detail;
end;
$$;

-- The IST calendar date of an instant. Days change at 00:00 Asia/Kolkata (18:30 UTC).
create function starstuff_private.ist_date(p_ts timestamptz) returns date
language sql immutable set search_path = '' as $$
  select (p_ts at time zone 'Asia/Kolkata')::date;
$$;

create function starstuff_private.ist_today() returns date
language sql stable set search_path = '' as $$
  select starstuff_private.ist_date(now());
$$;

create function starstuff_private.iso(p_ts timestamptz) returns text
language sql immutable set search_path = '' as $$
  select to_char(p_ts at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
$$;

create function starstuff_private.sha256_hex(p_text text) returns text
language sql immutable set search_path = '' as $$
  select encode(extensions.digest(convert_to(p_text, 'UTF8'), 'sha256'), 'hex');
$$;

create function starstuff_private.id_prefix(p_game public.game_id) returns text
language sql immutable set search_path = '' as $$
  select case p_game
    when 'cosmic_mystery' then 'cm'
    when 'name_that_space' then 'nts'
    when 'fact_or_fiction' then 'fof'
    when 'space_trivia' then 'et'
    when 'starspell' then 'ss'
  end;
$$;

create function starstuff_private.reject_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  perform starstuff_private.fail('IMMUTABLE', tg_table_name || ' rows are immutable once published');
  return null;
end;
$$;

-- ---------------------------------------------------------------- owner
create table public.owner_profile (
  singleton boolean primary key default true check (singleton),
  owner_id uuid not null unique references auth.users (id) on delete restrict,
  launch_date date,
  created_at timestamptz not null default now()
);

create function starstuff_private.lock_owner(p_owner_id uuid) returns public.owner_profile
language plpgsql set search_path = '' as $$
declare
  v_profile public.owner_profile;
begin
  select * into v_profile from public.owner_profile where singleton for update;
  if not found or p_owner_id is null or v_profile.owner_id <> p_owner_id then
    perform starstuff_private.fail('NOT_OWNER', 'not the provisioned owner');
  end if;
  return v_profile;
end;
$$;

create function starstuff_private.get_owner(p_owner_id uuid) returns public.owner_profile
language plpgsql stable set search_path = '' as $$
declare
  v_profile public.owner_profile;
begin
  select * into v_profile from public.owner_profile where singleton;
  if not found or p_owner_id is null or v_profile.owner_id <> p_owner_id then
    perform starstuff_private.fail('NOT_OWNER', 'not the provisioned owner');
  end if;
  return v_profile;
end;
$$;

-- Admin-only: bind the single owner to an existing Auth user (npm run owner:provision).
create function public.provision_owner(p_user_id uuid) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_profile public.owner_profile;
begin
  perform pg_advisory_xact_lock(hashtextextended('starstuff-owner', 0));
  select * into v_profile from public.owner_profile where singleton;
  if found then
    if v_profile.owner_id = p_user_id then
      return jsonb_build_object('status', 'unchanged', 'ownerId', p_user_id);
    end if;
    perform starstuff_private.fail('OWNER_EXISTS', 'a different owner is already provisioned');
  end if;
  insert into public.owner_profile (owner_id) values (p_user_id);
  return jsonb_build_object('status', 'created', 'ownerId', p_user_id);
end;
$$;

-- Admin-only: the provisioned owner id (or null).
create function public.owner_status() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('ownerId', (select owner_id from public.owner_profile where singleton),
                            'launchDate', (select launch_date from public.owner_profile where singleton));
$$;

-- ---------------------------------------------------------------- content
create table public.content_packs (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,63}$'),
  version integer not null check (version > 0),
  manifest jsonb not null check (jsonb_typeof(manifest) = 'object' and manifest ->> 'id' = id and manifest ->> 'status' = 'reviewed'),
  published_at timestamptz not null default now()
);

create table public.questions (
  id text primary key check (id ~ '^(cm|nts|fof|et|ss)-[0-9]{4,}$'),
  pack_id text not null references public.content_packs (id) on delete restrict,
  game public.game_id not null,
  difficulty public.difficulty not null,
  topic text not null check (topic in ('stellar_physics', 'compact_objects', 'galaxies', 'cosmology', 'gravity',
    'planetary', 'observation', 'solar', 'exploration', 'astrobiology')),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  content_hash text not null check (content_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  unique (id, game),
  constraint questions_payload_matches check (
    payload ->> 'id' = id
    and payload ->> 'gameId' = game::text
    and payload ->> 'difficulty' = difficulty::text
    and payload ->> 'topic' = topic
    and payload -> 'review' ->> 'status' = 'reviewed'
  ),
  constraint questions_prefix_matches check (split_part(id, '-', 1) = starstuff_private.id_prefix(game))
);
create index questions_game_idx on public.questions (game);
create index questions_pack_idx on public.questions (pack_id);

create trigger content_packs_immutable before update or delete on public.content_packs
  for each row execute function starstuff_private.reject_change();
create trigger questions_immutable before update or delete on public.questions
  for each row execute function starstuff_private.reject_change();

-- Atomic, idempotent import of one reviewed pack. The CLI (scripts/import-pack.ts) has already run
-- the full content validators and computed content_hash = SHA-256 of the canonical record JSON.
-- Re-importing the identical pack is a no-op; any conflicting ID or changed record fails.
create function public.import_pack(p_manifest jsonb, p_records jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_id text := p_manifest ->> 'id';
  v_version integer;
  v_pack public.content_packs;
  v_bad text;
  v_counts jsonb;
  v_total integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('starstuff-import', 0));

  if jsonb_typeof(p_manifest) is distinct from 'object' or v_id is null or v_id !~ '^[a-z0-9][a-z0-9-]{1,63}$' then
    perform starstuff_private.fail('INVALID_PACK', 'manifest id is missing or malformed');
  end if;
  if p_manifest ->> 'status' is distinct from 'reviewed' then
    perform starstuff_private.fail('INVALID_PACK', 'only reviewed packs can be imported');
  end if;
  if p_manifest ->> 'schemaVersion' is distinct from '1' then
    perform starstuff_private.fail('INVALID_PACK', 'unsupported schemaVersion');
  end if;
  if jsonb_typeof(p_manifest -> 'version') is distinct from 'number' or (p_manifest ->> 'version')::numeric <= 0
     or (p_manifest ->> 'version')::numeric <> trunc((p_manifest ->> 'version')::numeric) then
    perform starstuff_private.fail('INVALID_PACK', 'version must be a positive integer');
  end if;
  v_version := (p_manifest ->> 'version')::integer;
  if jsonb_typeof(p_manifest -> 'games') is distinct from 'object' then
    perform starstuff_private.fail('INVALID_PACK', 'manifest games missing');
  end if;
  if jsonb_typeof(p_records) is distinct from 'array' or jsonb_array_length(p_records) = 0 then
    perform starstuff_private.fail('INVALID_PACK', 'records must be a non-empty array');
  end if;

  -- Shape of every record.
  select coalesce(r ->> 'id', '?') into v_bad
  from jsonb_array_elements(p_records) as t(r)
  where jsonb_typeof(r) is distinct from 'object'
     or (select array_agg(k order by k) from jsonb_object_keys(r) as k) is distinct from
        array['content_hash', 'difficulty', 'game', 'id', 'payload', 'topic']
     or jsonb_typeof(r -> 'payload') is distinct from 'object'
     or r ->> 'game' not in (select unnest(enum_range(null::public.game_id))::text)
     or r ->> 'difficulty' not in ('easy', 'medium', 'hard')
     or r -> 'payload' ->> 'id' is distinct from r ->> 'id'
     or r -> 'payload' ->> 'gameId' is distinct from r ->> 'game'
     or r -> 'payload' ->> 'difficulty' is distinct from r ->> 'difficulty'
     or r -> 'payload' ->> 'topic' is distinct from r ->> 'topic'
     or r -> 'payload' -> 'review' ->> 'status' is distinct from 'reviewed'
     or (r ->> 'game' = 'starspell' and r -> 'payload' ->> 'dictionaryVersion' is distinct from p_manifest ->> 'dictionaryVersion')
     or coalesce(r ->> 'content_hash', '') !~ '^[0-9a-f]{64}$'
  limit 1;
  if found then
    perform starstuff_private.fail('INVALID_PACK', 'malformed record ' || v_bad);
  end if;

  if (select count(distinct r ->> 'id') from jsonb_array_elements(p_records) as t(r)) <> jsonb_array_length(p_records) then
    perform starstuff_private.fail('INVALID_PACK', 'duplicate record ids in pack');
  end if;

  -- Per-game, per-difficulty counts must equal this pack's own manifest (games may differ).
  select g::text into v_bad
  from unnest(enum_range(null::public.game_id)) as g
  cross join (values ('easy'), ('medium'), ('hard')) as d(difficulty)
  -- A game absent from an extension pack's manifest counts as zero records.
  where coalesce((p_manifest -> 'games' -> g::text ->> d.difficulty)::integer, 0) <>
        (select count(*) from jsonb_array_elements(p_records) as t(r)
          where r ->> 'game' = g::text and r ->> 'difficulty' = d.difficulty)
  limit 1;
  if found then
    perform starstuff_private.fail('INVALID_PACK', 'record counts do not match the manifest for ' || v_bad);
  end if;

  select * into v_pack from public.content_packs where id = v_id;
  if found then
    if v_pack.manifest = p_manifest and v_pack.version = v_version
       and (select count(*) from public.questions where pack_id = v_id) = jsonb_array_length(p_records)
       and not exists (
         select 1 from jsonb_array_elements(p_records) as t(r)
         where not exists (select 1 from public.questions q
                           where q.id = r ->> 'id' and q.pack_id = v_id and q.content_hash = r ->> 'content_hash')) then
      return jsonb_build_object('status', 'unchanged', 'pack', v_id, 'records', jsonb_array_length(p_records));
    end if;
    perform starstuff_private.fail('PACK_CONFLICT', 'pack ' || v_id || ' is already published with different content');
  end if;

  select string_agg(r ->> 'id', ', ' order by r ->> 'id') into v_bad
  from jsonb_array_elements(p_records) as t(r)
  where exists (select 1 from public.questions q where q.id = r ->> 'id');
  if v_bad is not null then
    perform starstuff_private.fail('ID_CONFLICT', 'question ids already published: ' || left(v_bad, 300));
  end if;

  insert into public.content_packs (id, version, manifest) values (v_id, v_version, p_manifest);
  insert into public.questions (id, pack_id, game, difficulty, topic, payload, content_hash)
  select r ->> 'id', v_id, (r ->> 'game')::public.game_id, (r ->> 'difficulty')::public.difficulty,
         r ->> 'topic', r -> 'payload', r ->> 'content_hash'
  from jsonb_array_elements(p_records) as t(r);
  get diagnostics v_total = row_count;

  select jsonb_object_agg(game, n) into v_counts
  from (select game::text as game, count(*) as n from public.questions where pack_id = v_id group by game) c;
  return jsonb_build_object('status', 'imported', 'pack', v_id, 'records', v_total, 'games', v_counts);
end;
$$;

-- Admin-only: per-game pool sizes and packs (for import verification and the handoff).
create function public.content_status() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'packs', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'version', version) order by published_at, id)
                       from public.content_packs), '[]'::jsonb),
    'games', coalesce((select jsonb_object_agg(game, n) from (
                        select game::text as game, count(*) as n from public.questions group by game) c), '{}'::jsonb));
$$;

-- ---------------------------------------------------------------- privileges
alter table public.owner_profile enable row level security;
alter table public.content_packs enable row level security;
alter table public.questions enable row level security;

revoke all on table public.owner_profile, public.content_packs, public.questions from public, anon, authenticated;
grant select, insert, update on table public.owner_profile to service_role;
grant select, insert on table public.content_packs, public.questions to service_role;

revoke all on all functions in schema starstuff_private from public, anon, authenticated;
grant execute on all functions in schema starstuff_private to service_role;

revoke all on function public.provision_owner(uuid), public.owner_status(), public.import_pack(jsonb, jsonb),
  public.content_status() from public, anon, authenticated;
grant execute on function public.provision_owner(uuid), public.owner_status(), public.import_pack(jsonb, jsonb),
  public.content_status() to service_role;
