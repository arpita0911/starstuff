-- Starstuff 2/4: immutable per-owner daily schedule with independent per-game pools.
-- Spec: STARSTUFF_MASTER_SPECIFICATION.md §5 (option order) and §9 (scheduling), adapted by the
-- owner's staged plan (docs/STAGED_CONTENT_PLAN.md §3): every game has its own pool, cycle
-- numbering and schedule end; pools are never required to be equal.
--
-- Per game, appending after the game's current schedule end:
--   * Unseen cycle: if the game has reviewed questions never assigned to this owner, all of them are
--     appended at once, ordered by SHA-256("starstuff-schedule-v1|owner|cycle|game|questionId")
--     (tie: question id). No question repeats until the game's pool is exhausted.
--   * Fallback reshuffle: when nothing is unseen, a fresh cycle over the whole pool in the same hash
--     order (swapping the first two if the first equals the previous day's question) is committed
--     ONE DAY AT A TIME, only up to the requested date. A later pack's unseen questions therefore
--     take over from the next unassigned day.
-- Committed rows are never changed or deleted. There is no midnight job.

create table public.challenge_schedule (
  owner_id uuid not null references public.owner_profile (owner_id) on delete restrict,
  play_date date not null,
  game public.game_id not null,
  question_id text not null,
  option_order text[],
  cycle_number integer not null check (cycle_number > 0),
  created_at timestamptz not null default now(),
  primary key (owner_id, play_date, game),
  unique (owner_id, play_date, game, question_id),
  foreign key (question_id, game) references public.questions (id, game) on delete restrict,
  constraint schedule_option_order check (
    case when game in ('name_that_space', 'space_trivia')
      then option_order is not null and cardinality(option_order) = 4 and option_order @> array['a', 'b', 'c', 'd']
      else option_order is null
    end
  )
);
create index challenge_schedule_question_idx on public.challenge_schedule (owner_id, game, question_id);
create index challenge_schedule_cycle_idx on public.challenge_schedule (owner_id, game, cycle_number);

create trigger challenge_schedule_immutable before update or delete on public.challenge_schedule
  for each row execute function starstuff_private.reject_change();

-- Persisted option order: SHA-256 hex ascending of "starstuff-options-v1|date|game|question|option".
create function starstuff_private.option_order(p_date date, p_game public.game_id, p_question_id text) returns text[]
language sql immutable set search_path = '' as $$
  select case when p_game in ('name_that_space', 'space_trivia') then (
    select array_agg(o order by starstuff_private.sha256_hex(
      'starstuff-options-v1|' || to_char(p_date, 'YYYY-MM-DD') || '|' || p_game::text || '|' || p_question_id || '|' || o) collate "C",
      o collate "C")
    from unnest(array['a', 'b', 'c', 'd']) as o)
  end;
$$;

create function starstuff_private.schedule_rank(p_owner_id uuid, p_cycle integer, p_game public.game_id, p_question_id text) returns text
language sql immutable set search_path = '' as $$
  select starstuff_private.sha256_hex('starstuff-schedule-v1|' || p_owner_id::text || '|' || p_cycle::text || '|'
                                      || p_game::text || '|' || p_question_id);
$$;

-- Deterministic order of the whole pool for a reshuffle cycle, after the boundary swap.
create function starstuff_private.cycle_order(p_owner_id uuid, p_game public.game_id, p_cycle integer, p_prev_last text)
returns table (pos integer, question_id text)
language sql stable set search_path = '' as $$
  with ranked as (
    select q.id, row_number() over (order by starstuff_private.schedule_rank(p_owner_id, p_cycle, p_game, q.id) collate "C",
                                             q.id collate "C")::integer as rn
    from public.questions q where q.game = p_game
  ), n as (select count(*)::integer as total from ranked),
  swap as (
    select (p_prev_last is not null and n.total > 1 and exists (select 1 from ranked where rn = 1 and id = p_prev_last)) as yes
    from n
  )
  select case when swap.yes and r.rn = 1 then 2 when swap.yes and r.rn = 2 then 1 else r.rn end, r.id
  from ranked r cross join swap;
$$;

-- Extends one game's schedule through p_through. Returns the number of rows inserted.
create function starstuff_private.extend_game_schedule(p_owner_id uuid, p_game public.game_id, p_launch date,
                                                      p_through date, p_budget integer)
returns integer
language plpgsql set search_path = '' as $$
declare
  v_total integer;
  v_last record;
  v_end date;
  v_unseen integer;
  v_cycle integer;
  v_used integer;
  v_prev_last text;
  v_next text;
  v_inserted integer := 0;
  v_n integer;
begin
  select count(*) into v_total from public.questions where game = p_game;
  if v_total = 0 then
    return 0;
  end if;

  loop
    select s.play_date, s.question_id, s.cycle_number into v_last
    from public.challenge_schedule s
    where s.owner_id = p_owner_id and s.game = p_game
    order by s.play_date desc limit 1;
    v_end := coalesce(v_last.play_date, p_launch - 1);
    exit when v_end >= p_through;

    select count(*) into v_unseen
    from public.questions q
    where q.game = p_game
      and not exists (select 1 from public.challenge_schedule s
                      where s.owner_id = p_owner_id and s.game = p_game and s.question_id = q.id);

    if v_unseen > 0 then
      -- New unseen cycle, committed whole.
      v_cycle := coalesce(v_last.cycle_number, 0) + 1;
      insert into public.challenge_schedule (owner_id, play_date, game, question_id, option_order, cycle_number)
      select p_owner_id, v_end + u.rn, p_game, u.id, starstuff_private.option_order(v_end + u.rn, p_game, u.id), v_cycle
      from (
        select q.id, row_number() over (order by starstuff_private.schedule_rank(p_owner_id, v_cycle, p_game, q.id) collate "C",
                                                 q.id collate "C")::integer as rn
        from public.questions q
        where q.game = p_game
          and not exists (select 1 from public.challenge_schedule s
                          where s.owner_id = p_owner_id and s.game = p_game and s.question_id = q.id)
      ) u;
      get diagnostics v_n = row_count;
      v_inserted := v_inserted + v_n;
    else
      -- Fallback reshuffle, one day at a time.
      v_cycle := v_last.cycle_number;
      select count(*) into v_used from public.challenge_schedule
      where owner_id = p_owner_id and game = p_game and cycle_number = v_cycle;
      -- The current cycle is a reshuffle if its questions were already assigned in an earlier cycle.
      if v_used < v_total and exists (
           select 1 from public.challenge_schedule s
           where s.owner_id = p_owner_id and s.game = p_game and s.cycle_number < v_cycle
             and s.question_id = v_last.question_id) then
        select s.question_id into v_prev_last from public.challenge_schedule s
        where s.owner_id = p_owner_id and s.game = p_game and s.cycle_number = v_cycle - 1
        order by s.play_date desc limit 1;
      else
        v_cycle := v_cycle + 1;
        v_prev_last := v_last.question_id;
      end if;

      select c.question_id into v_next
      from starstuff_private.cycle_order(p_owner_id, p_game, v_cycle, v_prev_last) c
      where not exists (select 1 from public.challenge_schedule s
                        where s.owner_id = p_owner_id and s.game = p_game and s.cycle_number = v_cycle
                          and s.question_id = c.question_id)
      order by c.pos limit 1;

      insert into public.challenge_schedule (owner_id, play_date, game, question_id, option_order, cycle_number)
      values (p_owner_id, v_end + 1, p_game, v_next, starstuff_private.option_order(v_end + 1, p_game, v_next), v_cycle);
      v_inserted := v_inserted + 1;
    end if;

    if v_inserted > p_budget then
      perform starstuff_private.fail('SCHEDULE_LIMIT', 'too many days to schedule in one request; retry to continue');
    end if;
  end loop;
  return v_inserted;
end;
$$;

-- Service-only: initialise launchDate on first use and extend every game's schedule through
-- p_through (default: IST today + 13). Locks the owner; safe under concurrency.
create function public.ensure_schedule(p_owner_id uuid, p_through date default null) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_profile public.owner_profile;
  v_today date := starstuff_private.ist_today();
  v_through date;
  v_inserted integer := 0;
  v_game public.game_id;
  v_bad date;
begin
  perform pg_advisory_xact_lock(hashtextextended('starstuff-schedule|' || coalesce(p_owner_id::text, ''), 0));
  v_profile := starstuff_private.lock_owner(p_owner_id);

  if v_profile.launch_date is null then
    if exists (select 1 from unnest(enum_range(null::public.game_id)) as g
               where not exists (select 1 from public.questions q where q.game = g)) then
      perform starstuff_private.fail('CONTENT_NOT_READY', 'every game needs reviewed content before launch');
    end if;
    update public.owner_profile set launch_date = v_today where singleton returning * into v_profile;
  end if;

  v_through := coalesce(p_through, v_today + 13);
  if v_through < v_profile.launch_date or v_through > v_today + 13 then
    perform starstuff_private.fail('DATE_NOT_AVAILABLE', 'date is outside the schedulable range');
  end if;

  foreach v_game in array enum_range(null::public.game_id) loop
    v_inserted := v_inserted + starstuff_private.extend_game_schedule(p_owner_id, v_game, v_profile.launch_date, v_through, 5000);
  end loop;

  -- Integrity: exactly one row per game on every date from launch through v_through.
  select d::date into v_bad
  from generate_series(v_profile.launch_date, v_through, interval '1 day') as d
  left join (select play_date, count(*) as n from public.challenge_schedule
             where owner_id = p_owner_id and play_date <= v_through group by play_date) c on c.play_date = d::date
  where coalesce(c.n, 0) <> 5
  limit 1;
  if found then
    perform starstuff_private.fail('INTERNAL', 'schedule integrity check failed');
  end if;

  return jsonb_build_object(
    'launchDate', v_profile.launch_date,
    'today', v_today,
    'serverNow', starstuff_private.iso(now()),
    'through', v_through,
    'inserted', v_inserted);
end;
$$;

alter table public.challenge_schedule enable row level security;
revoke all on table public.challenge_schedule from public, anon, authenticated;
grant select, insert on table public.challenge_schedule to service_role;

revoke all on all functions in schema starstuff_private from public, anon, authenticated;
grant execute on all functions in schema starstuff_private to service_role;
revoke all on function public.ensure_schedule(uuid, date) from public, anon, authenticated;
grant execute on function public.ensure_schedule(uuid, date) to service_role;
