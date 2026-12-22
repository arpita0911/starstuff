-- Starstuff 3/4: canonical attempts, atomic merge, and read RPCs used by the game-api Edge Function.
-- Spec: STARSTUFF_MASTER_SPECIFICATION.md §7, §10, §11, §12.
-- The Edge Function replays every snapshot with the shared engine and computes `result` itself;
-- this layer stores, deduplicates and orders. No score fields and no mutable streak counters.

create table public.game_attempts (
  owner_id uuid not null,
  play_date date not null,
  game public.game_id not null,
  question_id text not null,
  revision integer not null check (revision > 0),
  last_mutation_id uuid not null,
  actions jsonb not null check (jsonb_typeof(actions) = 'array' and jsonb_array_length(actions) between 1 and 10),
  result jsonb check (
    result is null or (
      jsonb_typeof(result) = 'object'
      and result ->> 'outcome' in ('won', 'lost')
      and jsonb_typeof(result -> 'completedAt') = 'string'
      and jsonb_typeof(result -> 'completionDate') = 'string'
      and jsonb_typeof(result -> 'streakEligible') = 'boolean'
      and jsonb_typeof(result -> 'answerLabel') = 'string'
    )
  ),
  updated_at timestamptz not null default now(),
  primary key (owner_id, play_date, game),
  foreign key (owner_id, play_date, game, question_id)
    references public.challenge_schedule (owner_id, play_date, game, question_id) on delete restrict
);
create index game_attempts_recent_idx on public.game_attempts (owner_id, play_date desc);

create function starstuff_private.attempt_json(a public.game_attempts) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'date', to_char(a.play_date, 'YYYY-MM-DD'),
    'gameId', a.game,
    'questionId', a.question_id,
    'revision', a.revision,
    'lastMutationId', a.last_mutation_id,
    'actions', a.actions,
    'result', a.result,
    'updatedAt', starstuff_private.iso(a.updated_at));
$$;

-- Compact activity summaries for every attempt through p_through, date asc then fixed game order.
-- Answer label and fact are only included once the attempt is terminal.
create function starstuff_private.activity_json(p_owner_id uuid, p_through date) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  if (select count(*) from public.game_attempts where owner_id = p_owner_id) > 10000 then
    perform starstuff_private.fail('MAINTENANCE', 'activity history exceeds 10,000 attempts; maintenance is required');
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'date', to_char(a.play_date, 'YYYY-MM-DD'),
      'gameId', a.game,
      'questionId', a.question_id,
      'difficulty', q.difficulty,
      'status', coalesce(a.result ->> 'outcome', 'in_progress'),
      'completionDate', a.result -> 'completionDate',
      'streakEligible', coalesce((a.result ->> 'streakEligible')::boolean, false),
      'completedAt', a.result -> 'completedAt',
      'answerLabel', case when a.result is not null then q.payload -> 'answerLabel' end,
      'fact', case when a.result is not null then q.payload -> 'fact' end,
      'topic', q.topic) order by a.play_date, a.game)
    from public.game_attempts a
    join public.questions q on q.id = a.question_id
    where a.owner_id = p_owner_id and a.play_date <= p_through), '[]'::jsonb);
end;
$$;

-- Assignments (raw reviewed payload; the Edge Function projects it to PlayQuestion) with attempts.
create function starstuff_private.assignments_json(p_owner_id uuid, p_from date, p_to date) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'date', to_char(s.play_date, 'YYYY-MM-DD'),
      'gameId', s.game,
      'questionId', s.question_id,
      'optionOrder', to_jsonb(s.option_order),
      'question', q.payload,
      'attempt', case when a.owner_id is not null then starstuff_private.attempt_json(a) end)
    order by s.play_date, s.game), '[]'::jsonb)
  from public.challenge_schedule s
  join public.questions q on q.id = s.question_id
  left join public.game_attempts a
    on a.owner_id = s.owner_id and a.play_date = s.play_date and a.game = s.game
  where s.owner_id = p_owner_id and s.play_date between p_from and p_to;
$$;

-- ---------------------------------------------------------------- API reads
create function public.api_bootstrap(p_owner_id uuid) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_s jsonb := public.ensure_schedule(p_owner_id, null);
  v_today date := (v_s ->> 'today')::date;
begin
  return jsonb_build_object(
    'ownerId', p_owner_id,
    'launchDate', v_s -> 'launchDate',
    'today', v_s -> 'today',
    'serverNow', v_s -> 'serverNow',
    'windowStart', v_s -> 'today',
    'windowEnd', to_char(v_today + 13, 'YYYY-MM-DD'),
    'assignments', starstuff_private.assignments_json(p_owner_id, v_today, v_today + 13),
    'activity', starstuff_private.activity_json(p_owner_id, v_today));
end;
$$;

-- Any date from launch through today (archive or today). Future dates only via the bootstrap window.
create function public.api_get_date(p_owner_id uuid, p_date date) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_s jsonb := public.ensure_schedule(p_owner_id, null);
begin
  if p_date < (v_s ->> 'launchDate')::date or p_date > (v_s ->> 'today')::date then
    perform starstuff_private.fail('DATE_NOT_AVAILABLE', 'date is before launch or in the future');
  end if;
  return jsonb_build_object(
    'date', to_char(p_date, 'YYYY-MM-DD'),
    'today', v_s -> 'today',
    'serverNow', v_s -> 'serverNow',
    'assignments', starstuff_private.assignments_json(p_owner_id, p_date, p_date));
end;
$$;

create function public.api_activity(p_owner_id uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  v_today date := starstuff_private.ist_today();
begin
  perform starstuff_private.get_owner(p_owner_id);
  return jsonb_build_object(
    'today', to_char(v_today, 'YYYY-MM-DD'),
    'serverNow', starstuff_private.iso(now()),
    'activity', starstuff_private.activity_json(p_owner_id, v_today));
end;
$$;

-- Context for validating sync snapshots: the scheduled question and current attempt of each
-- requested (date, game) key on or before today. Keys that are not scheduled are omitted.
create function public.api_sync_context(p_owner_id uuid, p_keys jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  v_profile public.owner_profile := starstuff_private.get_owner(p_owner_id);
  v_today date := starstuff_private.ist_today();
begin
  if jsonb_typeof(p_keys) is distinct from 'array' or jsonb_array_length(p_keys) > 50 then
    perform starstuff_private.fail('INVALID_REQUEST', 'keys must be an array of at most 50 items');
  end if;
  return jsonb_build_object(
    'today', to_char(v_today, 'YYYY-MM-DD'),
    'serverNow', starstuff_private.iso(now()),
    'launchDate', v_profile.launch_date,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'date', to_char(s.play_date, 'YYYY-MM-DD'),
        'gameId', s.game,
        'questionId', s.question_id,
        'question', q.payload,
        'attempt', case when a.owner_id is not null then starstuff_private.attempt_json(a) end))
      from jsonb_array_elements(p_keys) as k(item)
      join public.challenge_schedule s
        on s.owner_id = p_owner_id
       and to_char(s.play_date, 'YYYY-MM-DD') = k.item ->> 'date'
       and s.game::text = k.item ->> 'gameId'
      join public.questions q on q.id = s.question_id
      left join public.game_attempts a
        on a.owner_id = s.owner_id and a.play_date = s.play_date and a.game = s.game
      where s.play_date <= v_today), '[]'::jsonb));
end;
$$;

-- ---------------------------------------------------------------- merge
create function starstuff_private.is_prefix(p_prefix jsonb, p_full jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_array_length(p_prefix) <= jsonb_array_length(p_full)
     and p_prefix = coalesce((select jsonb_agg(e order by i) from jsonb_array_elements(p_full) with ordinality as t(e, i)
                              where i <= jsonb_array_length(p_prefix)), '[]'::jsonb);
$$;

-- Service-only atomic merge of one validated snapshot. Policy (master §11):
--   no row: base 0 -> insert revision 1; otherwise rejected (STALE_BASE)
--   same mutation id or identical actions -> unchanged
--   existing terminal + incoming draft -> remote_current
--   both terminal -> keep the earlier completedAt; tie -> smaller SHA-256 of the actions' jsonb text
--   existing draft + incoming terminal -> applied (even with a stale base revision)
--   both drafts -> applied only if base revision is current and existing actions are a prefix
create function public.merge_attempt(p_owner_id uuid, p_play_date date, p_game public.game_id, p_question_id text,
                                     p_base_revision integer, p_mutation_id uuid, p_actions jsonb, p_result jsonb)
returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_row public.game_attempts;
  v_result jsonb := case when jsonb_typeof(p_result) = 'object' then p_result end;
  v_accept boolean := false;
  v_in_at timestamptz;
  v_ex_at timestamptz;
begin
  perform starstuff_private.get_owner(p_owner_id);
  if jsonb_typeof(p_actions) is distinct from 'array' or jsonb_array_length(p_actions) not between 1 and 10
     or p_base_revision is null or p_base_revision < 0 or p_mutation_id is null then
    perform starstuff_private.fail('INVALID_ACTION', 'malformed snapshot');
  end if;
  if p_result is not null and jsonb_typeof(p_result) not in ('object', 'null') then
    perform starstuff_private.fail('INVALID_ACTION', 'malformed result');
  end if;
  if p_play_date > starstuff_private.ist_today() then
    perform starstuff_private.fail('DATE_NOT_AVAILABLE', 'cannot record attempts for future dates');
  end if;
  if not exists (select 1 from public.challenge_schedule
                 where owner_id = p_owner_id and play_date = p_play_date and game = p_game and question_id = p_question_id) then
    perform starstuff_private.fail('DATE_NOT_AVAILABLE', 'no such assignment');
  end if;

  perform pg_advisory_xact_lock(hashtextextended(
    'starstuff-attempt|' || p_owner_id::text || '|' || p_play_date::text || '|' || p_game::text, 0));

  select * into v_row from public.game_attempts
  where owner_id = p_owner_id and play_date = p_play_date and game = p_game
  for update;

  if not found then
    if p_base_revision <> 0 then
      return jsonb_build_object('status', 'rejected', 'attempt', null,
        'error', jsonb_build_object('code', 'STALE_BASE', 'message', 'no stored attempt matches this base revision'));
    end if;
    insert into public.game_attempts (owner_id, play_date, game, question_id, revision, last_mutation_id, actions, result)
    values (p_owner_id, p_play_date, p_game, p_question_id, 1, p_mutation_id, p_actions, v_result)
    returning * into v_row;
    return jsonb_build_object('status', 'applied', 'attempt', starstuff_private.attempt_json(v_row));
  end if;

  if v_row.last_mutation_id = p_mutation_id or v_row.actions = p_actions then
    return jsonb_build_object('status', 'unchanged', 'attempt', starstuff_private.attempt_json(v_row));
  end if;

  if v_row.result is not null and v_result is null then
    v_accept := false;
  elsif v_row.result is not null and v_result is not null then
    v_in_at := (v_result ->> 'completedAt')::timestamptz;
    v_ex_at := (v_row.result ->> 'completedAt')::timestamptz;
    v_accept := v_in_at < v_ex_at
      or (v_in_at = v_ex_at and starstuff_private.sha256_hex(p_actions::text) collate "C"
                                < starstuff_private.sha256_hex(v_row.actions::text) collate "C");
  elsif v_result is not null then
    v_accept := true;
  else
    v_accept := p_base_revision = v_row.revision and starstuff_private.is_prefix(v_row.actions, p_actions);
  end if;

  if not v_accept then
    return jsonb_build_object('status', 'remote_current', 'attempt', starstuff_private.attempt_json(v_row));
  end if;

  update public.game_attempts
  set revision = revision + 1, last_mutation_id = p_mutation_id, actions = p_actions, result = v_result, updated_at = now()
  where owner_id = p_owner_id and play_date = p_play_date and game = p_game
  returning * into v_row;
  return jsonb_build_object('status', 'applied', 'attempt', starstuff_private.attempt_json(v_row));
end;
$$;

alter table public.game_attempts enable row level security;
revoke all on table public.game_attempts from public, anon, authenticated;
grant select, insert, update on table public.game_attempts to service_role;

revoke all on all functions in schema starstuff_private from public, anon, authenticated;
grant execute on all functions in schema starstuff_private to service_role;
revoke all on function public.api_bootstrap(uuid), public.api_get_date(uuid, date), public.api_activity(uuid),
  public.api_sync_context(uuid, jsonb),
  public.merge_attempt(uuid, date, public.game_id, text, integer, uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.api_bootstrap(uuid), public.api_get_date(uuid, date), public.api_activity(uuid),
  public.api_sync_context(uuid, jsonb),
  public.merge_attempt(uuid, date, public.game_id, text, integer, uuid, jsonb, jsonb) to service_role;
