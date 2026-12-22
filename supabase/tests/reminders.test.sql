-- pgTAP: optional push subscriptions and the daily reminder claim.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select * from no_plan();

insert into auth.users (id) values ('00000000-0000-4000-8000-0000000000c1');
select public.provision_owner('00000000-0000-4000-8000-0000000000c1');

create function pg_temp.reg(p_dev int, p_endpoint text) returns jsonb language sql as $$
  select public.push_register('00000000-0000-4000-8000-0000000000c1',
    ('00000000-0000-4000-a000-' || lpad(p_dev::text, 12, '0'))::uuid, p_endpoint, repeat('B', 87), repeat('C', 22));
$$;
-- 19:05 and 17:30 IST on today's IST date.
create function pg_temp.at_ist(p_time time) returns timestamptz language sql stable as $$
  select (starstuff_private.ist_today() + p_time) at time zone 'Asia/Kolkata';
$$;

select is(pg_temp.reg(1, 'https://fcm.googleapis.com/fcm/send/abc') ->> 'enabled', 'true', 'FCM endpoint registers');
select lives_ok($$select pg_temp.reg(2, 'https://web.push.apple.com/QAbc')$$, 'Apple endpoint registers');
select lives_ok($$select pg_temp.reg(3, 'https://updates.push.services.mozilla.com/wpush/v2/x')$$, 'Mozilla endpoint registers');
select lives_ok($$select pg_temp.reg(4, 'https://wns2-par02p.notify.windows.com/w/?token=x')$$, 'Windows endpoint registers');
select throws_ok($$select pg_temp.reg(5, 'https://evil.example.com/push')$$, '23514', null, 'unknown push host refused');
select throws_ok($$select pg_temp.reg(5, 'http://fcm.googleapis.com/fcm/send/abc')$$, '23514', null, 'non-HTTPS endpoint refused');
select throws_ok($$select public.push_register('00000000-0000-4000-8000-0000000000c1', gen_random_uuid(),
                   'https://fcm.googleapis.com/fcm/send/k', 'short', repeat('C', 22))$$, '23514', null, 'malformed key refused');

select lives_ok($$select pg_temp.reg(1, 'https://fcm.googleapis.com/fcm/send/abc2')$$, 're-registering a device replaces it');
select is((select count(*)::int from public.push_subscriptions), 4, 'one row per device');
select lives_ok($$select pg_temp.reg(6, 'https://fcm.googleapis.com/fcm/send/abc2')$$, 'an endpoint moving to another device');
select is((select count(*)::int from public.push_subscriptions where endpoint = 'https://fcm.googleapis.com/fcm/send/abc2'), 1,
          'endpoint stays unique');
select lives_ok($$select pg_temp.reg(n, 'https://fcm.googleapis.com/fcm/send/n' || n) from generate_series(10, 15) as n$$,
                'up to ten devices');
select throws_like($$select pg_temp.reg(16, 'https://fcm.googleapis.com/fcm/send/n16')$$, 'STARSTUFF:PUSH_LIMIT%', 'eleventh device refused');
select is(public.push_status('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-a000-000000000010') ->> 'enabled', 'true',
          'status reports a registered device');
select is(public.push_unregister('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-a000-000000000010') ->> 'enabled', 'false',
          'unregister');
select is(public.push_status('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-a000-000000000010') ->> 'enabled', 'false',
          'status after unregister');

-- Claims.
select is(public.reminder_claim(pg_temp.at_ist('19:05')) ->> 'skipped', 'not_launched', 'no reminders before launch');
select public.import_pack(
  jsonb_build_object('id', 'fx-r', 'version', 1, 'schemaVersion', 1, 'status', 'reviewed', 'dictionaryVersion', 'guesses-v1',
    'games', (select jsonb_object_agg(g, '{"easy":1,"medium":0,"hard":0}'::jsonb)
              from unnest(array['cosmic_mystery', 'name_that_space', 'fact_or_fiction', 'space_trivia', 'starspell']) as g)),
  (select jsonb_agg(jsonb_build_object('id', p || '-9001', 'game', g, 'difficulty', 'easy', 'topic', 'galaxies',
     'payload', jsonb_build_object('id', p || '-9001', 'gameId', g, 'difficulty', 'easy', 'topic', 'galaxies',
                                   'review', '{"status":"reviewed"}'::jsonb)
                || case when g = 'starspell' then '{"dictionaryVersion":"guesses-v1"}'::jsonb else '{}'::jsonb end,
     'content_hash', repeat('f', 64)))
   from (values ('cosmic_mystery', 'cm'), ('name_that_space', 'nts'), ('fact_or_fiction', 'fof'),
                ('space_trivia', 'et'), ('starspell', 'ss')) as v(g, p)));
select public.ensure_schedule('00000000-0000-4000-8000-0000000000c1');

select is(public.reminder_claim(pg_temp.at_ist('17:30')) ->> 'skipped', 'wrong_hour', 'nothing outside 19:00-19:59 IST');
select is(jsonb_array_length(public.reminder_claim(pg_temp.at_ist('19:05')) -> 'deliveries'),
          (select count(*)::int from public.push_subscriptions), 'one claim per subscription at 19:xx IST');
select is(jsonb_array_length(public.reminder_claim(pg_temp.at_ist('19:35')) -> 'deliveries'), 0,
          'a second run the same day claims nothing');
select is(public.reminder_claim(pg_temp.at_ist('19:35')) ->> 'playDate', to_char(starstuff_private.ist_today(), 'YYYY-MM-DD'),
          'claims use the IST date');

select is(public.reminder_record((select id from public.push_subscriptions order by created_at, id limit 1),
                                 starstuff_private.ist_today(), 'failed', 410) ->> 'removed', 'true', '410 removes the subscription');
select is(public.reminder_record((select id from public.push_subscriptions order by created_at, id limit 1),
                                 starstuff_private.ist_today(), 'sent', 201) ->> 'removed', 'false', 'success is recorded');
select is((select count(*)::int from public.reminder_deliveries where status = 'sent'), 1, 'delivery marked sent');

insert into public.reminder_deliveries (subscription_id, play_date, status)
select id, starstuff_private.ist_today() - 91, 'sent' from public.push_subscriptions limit 1;
select public.reminder_claim(pg_temp.at_ist('10:00'));
select is((select count(*)::int from public.reminder_deliveries where play_date < starstuff_private.ist_today() - 90), 0,
          'claims older than 90 days are pruned');

-- Skip when all five of today's games are finished (verified by a fresh day's claim).
delete from public.reminder_deliveries;
insert into public.game_attempts (owner_id, play_date, game, question_id, revision, last_mutation_id, actions, result)
select owner_id, play_date, game, question_id, 1, gen_random_uuid(), '["x"]',
       jsonb_build_object('outcome', 'won', 'completedAt', '2026-01-01T00:00:00.000Z', 'completionDate', '2026-01-01',
                          'streakEligible', true, 'answerLabel', 'x')
from public.challenge_schedule where play_date = starstuff_private.ist_today();
select is(public.reminder_claim(pg_temp.at_ist('19:10')) ->> 'skipped', 'all_complete', 'no reminder when every game is finished');

select * from finish();
rollback;
