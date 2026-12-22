-- pgTAP: independent per-game scheduling with unequal pools, exhaustion, reshuffle, option order,
-- history preservation across an extension pack import, and window limits.
-- Fixture questions (ids 9001+) exist only inside this test transaction.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select * from no_plan();

create function pg_temp.fx_import(p_id text, p_spec jsonb) returns jsonb language sql as $$
  select public.import_pack(
    jsonb_build_object('id', p_id, 'version', 1, 'schemaVersion', 1, 'status', 'reviewed', 'dictionaryVersion', 'guesses-v1',
      'games', (select jsonb_object_agg(k, jsonb_build_object('easy', v -> 1, 'medium', v -> 2, 'hard', v -> 3))
                from jsonb_each(p_spec) as e(k, v))),
    (select jsonb_agg(jsonb_build_object(
       'id', id, 'game', k, 'difficulty', diff, 'topic', 'galaxies',
       'payload', jsonb_build_object('id', id, 'gameId', k, 'difficulty', diff, 'topic', 'galaxies',
                                     'review', jsonb_build_object('status', 'reviewed'))
                  || case when k = 'starspell' then '{"dictionaryVersion":"guesses-v1"}'::jsonb else '{}'::jsonb end,
       'content_hash', encode(extensions.digest(id, 'sha256'), 'hex')))
     from jsonb_each(p_spec) as e(k, v)
     cross join lateral (
       select (case k when 'cosmic_mystery' then 'cm' when 'name_that_space' then 'nts' when 'fact_or_fiction' then 'fof'
                      when 'space_trivia' then 'et' else 'ss' end) || '-' || lpad(((v ->> 0)::int + n - 1)::text, 4, '0') as id,
              case when n <= (v ->> 1)::int then 'easy' when n <= (v ->> 1)::int + (v ->> 2)::int then 'medium' else 'hard' end as diff
       from generate_series(1, (v ->> 1)::int + (v ->> 2)::int + (v ->> 3)::int) as n) q));
$$;

insert into auth.users (id) values ('00000000-0000-4000-8000-0000000000a1');
select public.provision_owner('00000000-0000-4000-8000-0000000000a1');

-- Unequal pools: Mystery 100, three games 20, Starspell 3 (tiny pool to force many reshuffles).
select pg_temp.fx_import('fx-1', '{"cosmic_mystery":[9001,30,45,25],"name_that_space":[9001,6,9,5],
  "fact_or_fiction":[9001,6,9,5],"space_trivia":[9001,6,9,5],"starspell":[9001,1,1,1]}');

-- Back-date launch by 60 days (test-only) so 61 days of history exist, then schedule only through today.
update public.owner_profile set launch_date = starstuff_private.ist_today() - 60;
create temp table t_first as select public.ensure_schedule('00000000-0000-4000-8000-0000000000a1', starstuff_private.ist_today()) as r;
select is((select (r ->> 'through')::date from t_first), starstuff_private.ist_today(), 'explicit through date is honoured');

create temp view v_s as
  select s.*, (s.play_date - o.launch_date + 1) as day_no
  from public.challenge_schedule s cross join public.owner_profile o;

select is((select count(*)::int from v_s where play_date <= starstuff_private.ist_today()), 61 * 5,
          'exactly one assignment per game for each of the 61 days');
select is((select count(distinct question_id)::int from v_s where game = 'cosmic_mystery' and cycle_number = 1), 100,
          'Mystery cycle 1 spans all 100 questions');
select is((select count(*)::int from v_s where game = 'cosmic_mystery'), 100,
          'Mystery unseen cycle is committed whole (100 unique days), not limited by smaller pools');
select is((select max(cycle_number) from v_s where game = 'cosmic_mystery'), 1, 'Mystery stays in its own first cycle');
select is((select count(distinct question_id)::int from v_s where game = 'name_that_space' and day_no between 1 and 20), 20,
          'Name That Space: no repeat until its 20-question pool is exhausted');
select is((select count(distinct question_id)::int from v_s where game = 'name_that_space' and day_no between 21 and 40), 20,
          'Name That Space reshuffle cycle 2 is a permutation of the pool');
select is((select count(distinct question_id)::int from v_s where game = 'name_that_space' and day_no between 41 and 60), 20,
          'Name That Space reshuffle cycle 3 is a permutation of the pool');
select is((select array_agg(distinct cycle_number order by cycle_number) from v_s where game = 'name_that_space'),
          array[1, 2, 3, 4], 'Name That Space cycles are numbered independently (day 61 opens cycle 4)');
select is((select max(cycle_number) from v_s where game = 'starspell'), 21, 'Starspell (pool 3) has its own cycle count');
select is((select count(*)::int from v_s where game = 'starspell'
           group by cycle_number having count(distinct question_id) <> count(*) limit 1), null::int,
          'no question repeats within any Starspell cycle');
select is((select count(*)::int from v_s a join v_s b on b.game = a.game and b.play_date = a.play_date + 1
           where a.question_id = b.question_id), 0, 'no game ever repeats a question on consecutive days');
select ok((select bool_and(day_no between 1 + (cycle_number - 1) * 20 and cycle_number * 20)
           from v_s where game = 'space_trivia'), 'Event Horizon cycles occupy consecutive 20-day blocks');

-- Cycle 1 order is the documented SHA-256 order.
select is((select array_agg(question_id order by play_date) from v_s where game = 'fact_or_fiction' and cycle_number = 1),
          (select array_agg(id order by starstuff_private.schedule_rank('00000000-0000-4000-8000-0000000000a1', 1,
                                       'fact_or_fiction', id) collate "C", id collate "C")
           from public.questions where game = 'fact_or_fiction'),
          'first cycle follows SHA-256(starstuff-schedule-v1|owner|cycle|game|id) order');
select is(starstuff_private.schedule_rank('00000000-0000-4000-8000-0000000000a1', 1, 'cosmic_mystery', 'cm-0001'),
          encode(extensions.digest('starstuff-schedule-v1|00000000-0000-4000-8000-0000000000a1|1|cosmic_mystery|cm-0001', 'sha256'), 'hex'),
          'schedule rank hashes the documented string');

-- Option order.
select ok((select bool_and(option_order is not null and cardinality(option_order) = 4
                           and option_order = starstuff_private.option_order(play_date, game, question_id))
           from v_s where game in ('name_that_space', 'space_trivia')), 'MCQ rows store their deterministic option order');
select ok((select bool_and(option_order is null) from v_s where game not in ('name_that_space', 'space_trivia')),
          'non-MCQ rows have no option order');
select is(starstuff_private.option_order('2026-12-21', 'name_that_space', 'nts-0001'),
          (select array_agg(o order by encode(extensions.digest('starstuff-options-v1|2026-12-21|name_that_space|nts-0001|' || o, 'sha256'), 'hex'))
           from unnest(array['a', 'b', 'c', 'd']) as o),
          'option order is SHA-256(starstuff-options-v1|date|game|question|option) ascending');
select throws_ok($$insert into public.challenge_schedule (owner_id, play_date, game, question_id, option_order, cycle_number)
                   values ('00000000-0000-4000-8000-0000000000a1', '2099-01-01', 'name_that_space', 'nts-9001', array['a','b','c'], 1)$$,
                 '23514', null, 'MCQ option order must be a permutation of four options');

-- Idempotence and immutability.
select is((public.ensure_schedule('00000000-0000-4000-8000-0000000000a1', starstuff_private.ist_today()) ->> 'inserted')::int, 0,
          'repeating the same request inserts nothing');
select throws_like($$update public.challenge_schedule set question_id = question_id$$, 'STARSTUFF:IMMUTABLE%',
                   'assignments cannot be updated');
select throws_like($$delete from public.challenge_schedule$$, 'STARSTUFF:IMMUTABLE%', 'assignments cannot be deleted');

-- Window limits.
select throws_like($$select public.ensure_schedule('00000000-0000-4000-8000-0000000000a1', starstuff_private.ist_today() + 14)$$,
                   'STARSTUFF:DATE_NOT_AVAILABLE%', 'cannot schedule beyond today + 13');
select throws_like($$select public.ensure_schedule('00000000-0000-4000-8000-0000000000a1', starstuff_private.ist_today() - 61)$$,
                   'STARSTUFF:DATE_NOT_AVAILABLE%', 'cannot schedule before launch');

-- ---------------------------------------------------------------- extension pack import
create temp table t_history as select * from public.challenge_schedule;

select is(pg_temp.fx_import('fx-2', '{"name_that_space":[9021,6,9,5],"starspell":[9004,1,0,0]}') ->> 'status', 'imported',
          'extension pack for two games imports without touching others');
select is(pg_temp.fx_import('fx-2', '{"name_that_space":[9021,6,9,5],"starspell":[9004,1,0,0]}') ->> 'status', 'unchanged',
          'extension pack re-import is a no-op');

select lives_ok($$select public.ensure_schedule('00000000-0000-4000-8000-0000000000a1')$$, 'schedule extends through today + 13');
select is((select count(*)::int from t_history h join public.challenge_schedule s using (owner_id, play_date, game)
           where s.question_id = h.question_id and s.option_order is not distinct from h.option_order
             and s.cycle_number = h.cycle_number), (select count(*)::int from t_history),
          'every previously assigned day keeps its question, option order and cycle');
select is((select launch_date from public.owner_profile), starstuff_private.ist_today() - 60, 'launch date is unchanged');
select is((select count(*)::int from public.challenge_schedule
           where game = 'name_that_space' and play_date between starstuff_private.ist_today() + 1 and starstuff_private.ist_today() + 13
             and question_id between 'nts-9021' and 'nts-9040'), 13,
          'new Name That Space questions fill the next unassigned days');
select is((select question_id from public.challenge_schedule
           where game = 'starspell' and play_date = starstuff_private.ist_today() + 1), 'ss-9004',
          'the new Starspell question is used on the next unassigned day');
select is((select count(distinct question_id)::int from public.challenge_schedule
           where game = 'starspell' and play_date between starstuff_private.ist_today() + 2 and starstuff_private.ist_today() + 5), 4,
          'Starspell then reshuffles over the grown pool of 4');
select isnt((select question_id from public.challenge_schedule
             where game = 'starspell' and play_date = starstuff_private.ist_today() + 2), 'ss-9004',
            'the reshuffle does not repeat the new question on the next day');
select is((select count(*)::int from public.challenge_schedule
           where game = 'cosmic_mystery' and question_id like 'nts%'), 0, 'games never borrow questions');
select is((select count(*)::int from public.challenge_schedule s
           where s.play_date <= starstuff_private.ist_today() + 13
           group by s.play_date having count(*) <> 5 limit 1), null::int,
          'every date through today + 13 still has exactly five assignments');

select * from finish();
rollback;
