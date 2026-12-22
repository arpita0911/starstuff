-- pgTAP: attempt merge policy (master §11) and the read RPCs used by game-api.
-- Fixture questions (ids 9001+) exist only inside this test transaction.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select * from no_plan();

create function pg_temp.fx_import(p_id text, p_n int) returns jsonb language sql as $$
  select public.import_pack(
    jsonb_build_object('id', p_id, 'version', 1, 'schemaVersion', 1, 'status', 'reviewed', 'dictionaryVersion', 'guesses-v1',
      'games', (select jsonb_object_agg(g, jsonb_build_object('easy', p_n, 'medium', 0, 'hard', 0))
                from unnest(array['cosmic_mystery', 'name_that_space', 'fact_or_fiction', 'space_trivia', 'starspell']) as g)),
    (select jsonb_agg(jsonb_build_object(
       'id', id, 'game', g, 'difficulty', 'easy', 'topic', 'galaxies',
       'payload', jsonb_build_object('id', id, 'gameId', g, 'difficulty', 'easy', 'topic', 'galaxies',
                                     'answerLabel', 'Answer ' || id, 'fact', 'Fact ' || id,
                                     'review', jsonb_build_object('status', 'reviewed'))
                  || case when g = 'starspell' then '{"dictionaryVersion":"guesses-v1"}'::jsonb else '{}'::jsonb end,
       'content_hash', encode(extensions.digest(id, 'sha256'), 'hex')))
     from unnest(array['cosmic_mystery', 'name_that_space', 'fact_or_fiction', 'space_trivia', 'starspell']) as g
     cross join lateral (
       select (case g when 'cosmic_mystery' then 'cm' when 'name_that_space' then 'nts' when 'fact_or_fiction' then 'fof'
                      when 'space_trivia' then 'et' else 'ss' end) || '-' || (9000 + n)::text as id
       from generate_series(1, p_n) as n) q));
$$;

insert into auth.users (id) values ('00000000-0000-4000-8000-0000000000b1'), ('00000000-0000-4000-8000-0000000000b2');
select public.provision_owner('00000000-0000-4000-8000-0000000000b1');
select pg_temp.fx_import('fx-m', 10);
update public.owner_profile set launch_date = starstuff_private.ist_today() - 5;
select public.ensure_schedule('00000000-0000-4000-8000-0000000000b1');

-- Key under test: yesterday's Fact or Fiction.
create temp table k as
  select play_date as d, question_id as q from public.challenge_schedule
  where game = 'fact_or_fiction' and play_date = starstuff_private.ist_today() - 1;

create function pg_temp.m(p_base int, p_mut text, p_actions jsonb, p_result jsonb) returns jsonb language sql as $$
  select public.merge_attempt('00000000-0000-4000-8000-0000000000b1', (select d from k), 'fact_or_fiction', (select q from k),
                              p_base, ('00000000-0000-4000-9000-' || lpad(p_mut, 12, '0'))::uuid, p_actions, p_result);
$$;
create function pg_temp.res(p_at text) returns jsonb language sql as $$
  select jsonb_build_object('outcome', 'won', 'completedAt', p_at, 'completionDate', left(p_at, 10),
                            'streakEligible', false, 'answerLabel', 'True');
$$;

-- Actions are opaque to SQL (the Edge Function replays them); strings keep the tests readable.
select is(pg_temp.m(1, '1', '["a1"]', null) ->> 'status', 'rejected', 'nonzero base with no stored attempt is rejected');
select is(pg_temp.m(1, '1', '["a1"]', null) -> 'error' ->> 'code', 'STALE_BASE', 'rejection code is STALE_BASE');
select is(pg_temp.m(0, '1', '["a1"]', null) -> 'attempt' ->> 'revision', '1', 'first snapshot creates revision 1');
select is(pg_temp.m(0, '1', '["a1"]', null) ->> 'status', 'unchanged', 'replaying the same mutation id is idempotent');
select is(pg_temp.m(0, '9', '["a1"]', null) ->> 'status', 'unchanged', 'identical actions under a new mutation id are unchanged');
select is(pg_temp.m(1, '2', '["a1","a2"]', null) -> 'attempt' ->> 'revision', '2', 'draft extending the current draft is applied');
select is(pg_temp.m(1, '3', '["a1","a2","a3"]', null) ->> 'status', 'remote_current', 'draft with a stale base is not applied');
select is(pg_temp.m(2, '4', '["a1","zz"]', null) ->> 'status', 'remote_current', 'diverging draft is not applied');
select is(pg_temp.m(1, '5', '["b1"]', pg_temp.res('2026-01-01T10:00:00.000Z')) -> 'attempt' ->> 'revision', '3',
          'terminal snapshot replaces a draft even with a stale base');
select is(pg_temp.m(3, '6', '["a1","a2","a3"]', null) ->> 'status', 'remote_current', 'a draft never replaces a terminal attempt');
select is(pg_temp.m(3, '7', '["c1"]', pg_temp.res('2026-01-01T11:00:00.000Z')) ->> 'status', 'remote_current',
          'a later completion does not replace an earlier one');
select is(pg_temp.m(3, '8', '["d1"]', pg_temp.res('2026-01-01T09:00:00.000Z')) -> 'attempt' -> 'actions', '["d1"]'::jsonb,
          'the earlier completion wins');

-- completedAt tie: smaller SHA-256 of the actions jsonb text wins, independent of arrival order.
create temp table tie as
  select x as actions from (values ('["e1"]'::jsonb), ('["e2"]'::jsonb)) as v(x)
  order by encode(extensions.digest(x::text, 'sha256'), 'hex') collate "C";
select pg_temp.m(4, '10', (select actions from tie offset 1 limit 1), pg_temp.res('2026-01-01T08:00:00.000Z'));
select is(pg_temp.m(5, '11', (select actions from tie limit 1), pg_temp.res('2026-01-01T08:00:00.000Z')) -> 'attempt' -> 'actions',
          (select actions from tie limit 1), 'tie: smaller action hash wins when it arrives second');
select is(pg_temp.m(6, '12', (select actions from tie offset 1 limit 1), pg_temp.res('2026-01-01T08:00:00.000Z')) ->> 'status',
          'remote_current', 'tie: larger action hash loses when it arrives second');

-- Guards.
select throws_like($$select public.merge_attempt('00000000-0000-4000-8000-0000000000b1', starstuff_private.ist_today() + 1,
                     'fact_or_fiction', (select question_id from public.challenge_schedule
                                         where game = 'fact_or_fiction' and play_date = starstuff_private.ist_today() + 1),
                     0, gen_random_uuid(), '["x"]', null)$$, 'STARSTUFF:DATE_NOT_AVAILABLE%', 'future dates cannot be played');
select throws_like($$select public.merge_attempt('00000000-0000-4000-8000-0000000000b1', (select d from k), 'fact_or_fiction',
                     'fof-9999', 0, gen_random_uuid(), '["x"]', null)$$, 'STARSTUFF:DATE_NOT_AVAILABLE%',
                   'a question that is not the assignment is refused');
select throws_like($$select public.merge_attempt('00000000-0000-4000-8000-0000000000b2', (select d from k), 'fact_or_fiction',
                     (select q from k), 0, gen_random_uuid(), '["x"]', null)$$, 'STARSTUFF:NOT_OWNER%', 'non-owner refused');
select throws_like($$select pg_temp.m(0, '20', (select jsonb_agg(n) from generate_series(1, 11) as n), null)$$,
                   'STARSTUFF:INVALID_ACTION%', 'more than 10 actions refused');
select throws_ok($$select public.merge_attempt('00000000-0000-4000-8000-0000000000b1', starstuff_private.ist_today(), 'starspell',
                   (select question_id from public.challenge_schedule where game = 'starspell' and play_date = starstuff_private.ist_today()),
                   0, gen_random_uuid(), '["x"]', '{"outcome":"draw"}')$$, '23514', null, 'malformed result violates the check');
select throws_ok($$insert into public.game_attempts (owner_id, play_date, game, question_id, revision, last_mutation_id, actions)
                   values ('00000000-0000-4000-8000-0000000000b1', (select d from k), 'cosmic_mystery', (select q from k), 1,
                           gen_random_uuid(), '["x"]')$$, '23503', null, 'attempt must reference its own scheduled question');

-- ---------------------------------------------------------------- read RPCs
create temp table boot as select public.api_bootstrap('00000000-0000-4000-8000-0000000000b1') as b;
select is((select jsonb_array_length(b -> 'assignments') from boot), 70, 'bootstrap returns today + 13 days for five games');
select is((select b ->> 'windowEnd' from boot), to_char(starstuff_private.ist_today() + 13, 'YYYY-MM-DD'), 'window ends at today + 13');
select is((select b ->> 'launchDate' from boot), to_char(starstuff_private.ist_today() - 5, 'YYYY-MM-DD'), 'bootstrap reports launch');
select is((select jsonb_array_length(b -> 'activity') from boot), 1, 'activity lists the one attempt');
select is((select b -> 'activity' -> 0 ->> 'status' from boot), 'won', 'activity status comes from the result');
select is((select b -> 'activity' -> 0 ->> 'answerLabel' from boot), 'Answer ' || (select q from k), 'finished activity carries the answer label');

select pg_temp.m(0, '30', '["x"]', null) ->> 'status';
select public.merge_attempt('00000000-0000-4000-8000-0000000000b1', starstuff_private.ist_today(), 'starspell',
  (select question_id from public.challenge_schedule where game = 'starspell' and play_date = starstuff_private.ist_today()),
  0, gen_random_uuid(), '["draft"]', null);
select is((select a -> 'answerLabel' from jsonb_array_elements(public.api_activity('00000000-0000-4000-8000-0000000000b1') -> 'activity') as a
           where a ->> 'gameId' = 'starspell'), 'null'::jsonb, 'in-progress activity never reveals the answer');

select is(jsonb_array_length(public.api_get_date('00000000-0000-4000-8000-0000000000b1', starstuff_private.ist_today() - 5) -> 'assignments'), 5,
          'launch day is available in the archive');
select throws_like($$select public.api_get_date('00000000-0000-4000-8000-0000000000b1', starstuff_private.ist_today() - 6)$$,
                   'STARSTUFF:DATE_NOT_AVAILABLE%', 'dates before launch are unavailable');
select throws_like($$select public.api_get_date('00000000-0000-4000-8000-0000000000b1', starstuff_private.ist_today() + 1)$$,
                   'STARSTUFF:DATE_NOT_AVAILABLE%', 'future dates are only reachable through the bootstrap window');

select is(jsonb_array_length(public.api_sync_context('00000000-0000-4000-8000-0000000000b1',
            jsonb_build_array(jsonb_build_object('date', to_char(starstuff_private.ist_today(), 'YYYY-MM-DD'), 'gameId', 'starspell'),
                              jsonb_build_object('date', to_char(starstuff_private.ist_today() + 1, 'YYYY-MM-DD'), 'gameId', 'starspell'),
                              jsonb_build_object('date', '1999-01-01', 'gameId', 'starspell'))) -> 'items'), 1,
          'sync context includes only scheduled keys on or before today');
select throws_like($$select public.api_sync_context('00000000-0000-4000-8000-0000000000b1',
                     (select jsonb_agg(jsonb_build_object('date', '2026-01-01', 'gameId', 'starspell')) from generate_series(1, 51)))$$,
                   'STARSTUFF:INVALID_REQUEST%', 'at most 50 sync keys');

-- ---------------------------------------------------------------- reveal answer (migration 0005)
create function pg_temp.reveal(p_mut text, p_actions jsonb, p_outcome text, p_at text) returns jsonb language sql as $$
  select public.merge_attempt('00000000-0000-4000-8000-0000000000b1', starstuff_private.ist_today(), 'name_that_space',
    (select question_id from public.challenge_schedule where game = 'name_that_space' and play_date = starstuff_private.ist_today()),
    case when p_mut = '40' then 0 else 1 end, ('00000000-0000-4000-9000-' || lpad(p_mut, 12, '0'))::uuid, p_actions,
    jsonb_build_object('outcome', p_outcome, 'completedAt', p_at, 'completionDate', to_char(starstuff_private.ist_today(), 'YYYY-MM-DD'),
                       'streakEligible', true, 'answerLabel', 'Answer'));
$$;
select is(pg_temp.reveal('40', '["reveal"]', 'revealed', '2026-01-01T07:00:00.000Z') ->> 'status', 'applied', 'a revealed result is stored');
select is(pg_temp.reveal('40', '["reveal"]', 'revealed', '2026-01-01T07:00:00.000Z') ->> 'status', 'unchanged', 'a duplicate reveal is idempotent');
select is(pg_temp.reveal('41', '["win"]', 'won', '2026-01-01T08:00:00.000Z') ->> 'status', 'remote_current',
          'a later correct guess on another device does not replace an earlier reveal');
select is((select a ->> 'status' from jsonb_array_elements(public.api_activity('00000000-0000-4000-8000-0000000000b1') -> 'activity') as a
           where a ->> 'gameId' = 'name_that_space'), 'revealed', 'activity reports the revealed outcome');
select is((select a ->> 'answerLabel' from jsonb_array_elements(public.api_activity('00000000-0000-4000-8000-0000000000b1') -> 'activity') as a
           where a ->> 'gameId' = 'name_that_space'), 'Answer nts-' || substr((select question_id from public.challenge_schedule
             where game = 'name_that_space' and play_date = starstuff_private.ist_today()), 5), 'a revealed answer is a journal discovery');
select is(pg_temp.reveal('42', '["early-win"]', 'won', '2026-01-01T06:00:00.000Z') -> 'attempt' -> 'result' ->> 'outcome', 'won',
          'an earlier completion still wins over a reveal');

select * from finish();
rollback;
