-- pgTAP: schema, privileges, RLS, immutability, owner provisioning, pack import, IST date.
-- Fixture questions (ids 9001+) exist only inside this test transaction; they are never production content.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select * from no_plan();

-- ---------------------------------------------------------------- fixture helpers
create function pg_temp.fx_records(p_game text, p_prefix text, p_start int, p_easy int, p_medium int, p_hard int)
returns jsonb language sql as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', id, 'game', p_game, 'difficulty', diff, 'topic', 'galaxies',
    'payload', jsonb_build_object('id', id, 'gameId', p_game, 'difficulty', diff, 'topic', 'galaxies',
                                  'answerLabel', 'Fixture ' || id, 'fact', 'Fixture fact ' || id,
                                  'review', jsonb_build_object('status', 'reviewed'))
               || case when p_game = 'starspell' then '{"dictionaryVersion":"guesses-v1"}'::jsonb else '{}'::jsonb end,
    'content_hash', encode(extensions.digest(id, 'sha256'), 'hex')) order by id), '[]'::jsonb)
  from (select p_prefix || '-' || lpad((p_start + n - 1)::text, 4, '0') as id,
               case when n <= p_easy then 'easy' when n <= p_easy + p_medium then 'medium' else 'hard' end as diff
        from generate_series(1, p_easy + p_medium + p_hard) as n) x;
$$;

-- p_spec: {"cosmic_mystery": [start, easy, medium, hard], ...}
create function pg_temp.fx_manifest(p_id text, p_spec jsonb) returns jsonb language sql as $$
  select jsonb_build_object('id', p_id, 'version', 1, 'schemaVersion', 1, 'status', 'reviewed',
    'dictionaryVersion', 'guesses-v1',
    'games', coalesce((select jsonb_object_agg(k, jsonb_build_object('easy', v -> 1, 'medium', v -> 2, 'hard', v -> 3))
                       from jsonb_each(p_spec) as e(k, v)), '{}'::jsonb));
$$;

create function pg_temp.fx_pack_records(p_spec jsonb) returns jsonb language sql as $$
  select coalesce(jsonb_agg(r), '[]'::jsonb)
  from jsonb_each(p_spec) as e(k, v)
  cross join lateral jsonb_array_elements(pg_temp.fx_records(k,
    case k when 'cosmic_mystery' then 'cm' when 'name_that_space' then 'nts' when 'fact_or_fiction' then 'fof'
           when 'space_trivia' then 'et' else 'ss' end,
    (v ->> 0)::int, (v ->> 1)::int, (v ->> 2)::int, (v ->> 3)::int)) as r;
$$;

create function pg_temp.sqlstate_as(p_role text, p_sql text) returns text language plpgsql as $$
begin
  execute format('set local role %I', p_role);
  execute p_sql;
  reset role;
  return 'ok';
exception when others then
  reset role;
  return sqlstate;
end;
$$;

-- ---------------------------------------------------------------- structure
select has_table('public', t, 'table ' || t || ' exists')
from unnest(array['owner_profile', 'content_packs', 'questions', 'challenge_schedule', 'game_attempts',
                  'push_subscriptions', 'reminder_deliveries']) as t;
select hasnt_table('public', t, 'no score or mutable streak table ' || t)
from unnest(array['scores', 'leaderboard', 'streaks', 'user_stats']) as t;
select is((select count(*)::int from information_schema.columns
           where table_schema = 'public' and column_name ~ '(score|points|streak)'), 0,
          'no score, points or streak columns are stored');

select is((select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity), 0,
          'RLS is enabled on every public table');
select is((select count(*)::int from pg_policies where schemaname = 'public'), 0,
          'no RLS policies exist, so clients get no row access');
select is((select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
           cross join (values ('anon'), ('authenticated')) as r(role)
           cross join (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'), ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')) as p(priv)
           where n.nspname = 'public' and c.relkind = 'r' and has_table_privilege(r.role, c.oid, p.priv)), 0,
          'anon and authenticated hold no table privileges');
select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           cross join (values ('anon'), ('authenticated')) as r(role)
           where n.nspname in ('public', 'starstuff_private') and has_function_privilege(r.role, p.oid, 'EXECUTE')), 0,
          'anon and authenticated cannot execute any Starstuff function');
select ok(not has_schema_privilege('anon', 'starstuff_private', 'USAGE')
          and not has_schema_privilege('authenticated', 'starstuff_private', 'USAGE'),
          'private schema is not usable by client roles');
select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname in ('public', 'starstuff_private') and p.prosecdef), 0,
          'no SECURITY DEFINER functions');
select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname in ('public', 'starstuff_private')
             and not coalesce(p.proconfig @> array['search_path=""'], false)), 0,
          'every function pins an empty search_path');
select ok(has_function_privilege('service_role', 'public.import_pack(jsonb, jsonb)', 'EXECUTE')
          and has_function_privilege('service_role', 'public.api_bootstrap(uuid)', 'EXECUTE'),
          'service_role can execute the API RPCs');

select is(pg_temp.sqlstate_as('anon', 'select 1 from public.questions'), '42501', 'anon cannot read questions');
select is(pg_temp.sqlstate_as('authenticated', 'select 1 from public.game_attempts'), '42501',
          'authenticated cannot read attempts directly');
select is(pg_temp.sqlstate_as('authenticated', 'select public.api_bootstrap(gen_random_uuid())'), '42501',
          'authenticated cannot call API RPCs directly');
select is(pg_temp.sqlstate_as('anon', $$select public.import_pack('{}'::jsonb, '[]'::jsonb)$$), '42501',
          'anon cannot import content');
select is(pg_temp.sqlstate_as('authenticated', $$insert into public.owner_profile (owner_id) values (gen_random_uuid())$$),
          '42501', 'authenticated cannot provision an owner');

-- ---------------------------------------------------------------- IST date
select is(starstuff_private.ist_date('2026-12-21T18:29:59.999Z'), date '2026-12-21', '23:59:59.999 IST is still the same day');
select is(starstuff_private.ist_date('2026-12-21T18:30:00.000Z'), date '2026-12-22', '00:00 IST (18:30 UTC) starts the next day');
select is(starstuff_private.ist_date('2026-12-31T18:30:00Z'), date '2027-01-01', 'IST year rollover');
select is(starstuff_private.iso('2026-12-21T18:30:00Z'), '2026-12-21T18:30:00.000Z', 'iso() emits UTC with milliseconds');

-- ---------------------------------------------------------------- owner
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-000000000001', 'owner@example.test'),
  ('00000000-0000-4000-8000-000000000002', 'other@example.test');
select is(public.provision_owner('00000000-0000-4000-8000-000000000001') ->> 'status', 'created', 'owner provisioned');
select is(public.provision_owner('00000000-0000-4000-8000-000000000001') ->> 'status', 'unchanged', 'provisioning is idempotent');
select throws_like($$select public.provision_owner('00000000-0000-4000-8000-000000000002')$$,
                   'STARSTUFF:OWNER_EXISTS%', 'a second owner is refused');
select throws_ok($$insert into public.owner_profile (singleton, owner_id) values (false, '00000000-0000-4000-8000-000000000002')$$,
                 '23514', null, 'owner_profile is a singleton');
select throws_like($$select public.ensure_schedule('00000000-0000-4000-8000-000000000002')$$,
                   'STARSTUFF:NOT_OWNER%', 'non-owner cannot schedule');

-- ---------------------------------------------------------------- import
select throws_like($$select public.ensure_schedule('00000000-0000-4000-8000-000000000001')$$,
                   'STARSTUFF:CONTENT_NOT_READY%', 'launch is refused with no content');

select is(public.import_pack(pg_temp.fx_manifest('fx-a', '{"cosmic_mystery":[9001,3,4,3]}'),
                             pg_temp.fx_pack_records('{"cosmic_mystery":[9001,3,4,3]}')) ->> 'status',
          'imported', 'single-game pack imports');
select throws_like($$select public.ensure_schedule('00000000-0000-4000-8000-000000000001')$$,
                   'STARSTUFF:CONTENT_NOT_READY%', 'launch is refused until every game has content');
select is(public.import_pack(pg_temp.fx_manifest('fx-a', '{"cosmic_mystery":[9001,3,4,3]}'),
                             pg_temp.fx_pack_records('{"cosmic_mystery":[9001,3,4,3]}')) ->> 'status',
          'unchanged', 're-importing an identical pack is a no-op');
select is((select count(*)::int from public.questions), 10, 'no duplicate rows after re-import');

select throws_like($$select public.import_pack(pg_temp.fx_manifest('fx-a', '{"cosmic_mystery":[9001,3,4,3]}'),
                     jsonb_set(pg_temp.fx_pack_records('{"cosmic_mystery":[9001,3,4,3]}'), '{0,content_hash}', to_jsonb(repeat('0', 64))))$$,
                   'STARSTUFF:PACK_CONFLICT%', 'same pack id with changed content is refused');
select throws_like($$select public.import_pack(pg_temp.fx_manifest('fx-b', '{"cosmic_mystery":[9010,1,0,0]}'),
                     pg_temp.fx_pack_records('{"cosmic_mystery":[9010,1,0,0]}'))$$,
                   'STARSTUFF:ID_CONFLICT%', 'a new pack cannot reuse a published question id');
select throws_like($$select public.import_pack(pg_temp.fx_manifest('fx-c', '{"name_that_space":[9001,2,0,0]}'),
                     pg_temp.fx_pack_records('{"name_that_space":[9001,1,0,0]}'))$$,
                   'STARSTUFF:INVALID_PACK%counts%', 'record counts must equal the manifest');
select throws_like($$select public.import_pack(pg_temp.fx_manifest('fx-c', '{"name_that_space":[9001,2,0,0]}'),
                     (select jsonb_agg(r) from (select pg_temp.fx_pack_records('{"name_that_space":[9001,1,0,0]}') -> 0 as r
                                                union all select pg_temp.fx_pack_records('{"name_that_space":[9001,1,0,0]}') -> 0) x))$$,
                   'STARSTUFF:INVALID_PACK%duplicate%', 'duplicate ids within a pack are refused');
select throws_like($$select public.import_pack(pg_temp.fx_manifest('fx-c', '{"name_that_space":[9001,1,0,0]}'),
                     jsonb_set(pg_temp.fx_pack_records('{"name_that_space":[9001,1,0,0]}'), '{0,payload,review,status}', '"draft"'))$$,
                   'STARSTUFF:INVALID_PACK%', 'unreviewed records are refused');
select throws_like($$select public.import_pack(pg_temp.fx_manifest('fx-c', '{"name_that_space":[9001,1,0,0]}') || '{"status":"draft"}',
                     pg_temp.fx_pack_records('{"name_that_space":[9001,1,0,0]}'))$$,
                   'STARSTUFF:INVALID_PACK%', 'unreviewed packs are refused');
select throws_like($$select public.import_pack(pg_temp.fx_manifest('fx-c', '{"starspell":[9001,1,0,0]}'),
                     jsonb_set(pg_temp.fx_pack_records('{"starspell":[9001,1,0,0]}'), '{0,payload,dictionaryVersion}', '"guesses-v2"'))$$,
                   'STARSTUFF:INVALID_PACK%', 'Starspell records must use the pack dictionary version');
select throws_like($$select public.import_pack(pg_temp.fx_manifest('fx-c', '{"name_that_space":[9001,1,0,0]}'),
                     jsonb_set(pg_temp.fx_pack_records('{"name_that_space":[9001,1,0,0]}'), '{0,payload,gameId}', '"starspell"'))$$,
                   'STARSTUFF:INVALID_PACK%', 'payload game must match the record game');
select is((select count(*)::int from public.content_packs), 1, 'failed imports leave nothing behind (atomic)');

-- Direct-insert constraints (defence in depth below the RPC).
select throws_ok($$insert into public.questions (id, pack_id, game, difficulty, topic, payload, content_hash)
                   values ('cm-9500', 'fx-a', 'starspell', 'easy', 'galaxies',
                           '{"id":"cm-9500","gameId":"starspell","difficulty":"easy","topic":"galaxies","review":{"status":"reviewed"}}',
                           repeat('a', 64))$$, '23514', null, 'id prefix must match the game');
select throws_ok($$insert into public.questions (id, pack_id, game, difficulty, topic, payload, content_hash)
                   values ('cm-9501', 'fx-a', 'cosmic_mystery', 'easy', 'galaxies',
                           '{"id":"cm-9502","gameId":"cosmic_mystery","difficulty":"easy","topic":"galaxies","review":{"status":"reviewed"}}',
                           repeat('a', 64))$$, '23514', null, 'payload id must match the row id');

-- Immutability.
select throws_like($$update public.questions set topic = 'cosmology' where id = 'cm-9001'$$,
                   'STARSTUFF:IMMUTABLE%', 'questions cannot be updated');
select throws_like($$delete from public.questions where id = 'cm-9001'$$,
                   'STARSTUFF:IMMUTABLE%', 'questions cannot be deleted');
select throws_like($$update public.content_packs set version = 2$$,
                   'STARSTUFF:IMMUTABLE%', 'content packs cannot be updated');

-- Unequal pools across games are accepted.
select is(public.import_pack(pg_temp.fx_manifest('fx-d', '{"name_that_space":[9001,1,1,1],"fact_or_fiction":[9001,6,9,5],"space_trivia":[9001,0,1,0],"starspell":[9001,2,0,0]}'),
                             pg_temp.fx_pack_records('{"name_that_space":[9001,1,1,1],"fact_or_fiction":[9001,6,9,5],"space_trivia":[9001,0,1,0],"starspell":[9001,2,0,0]}')) -> 'games',
          '{"name_that_space":3,"fact_or_fiction":20,"space_trivia":1,"starspell":2}'::jsonb,
          'a pack with unequal per-game counts imports');
select is(public.content_status() -> 'games',
          '{"cosmic_mystery":10,"name_that_space":3,"fact_or_fiction":20,"space_trivia":1,"starspell":2}'::jsonb,
          'content_status reports unequal pools');
select is(public.ensure_schedule('00000000-0000-4000-8000-000000000001') ->> 'launchDate',
          to_char(starstuff_private.ist_today(), 'YYYY-MM-DD'), 'first schedule call sets launch to IST today');

select * from finish();
rollback;
