-- Starstuff 5/5: "Reveal answer". Spec override: docs/PHASE_2_REFINEMENT_REPORT.md (owner request of 2026-12-22).
-- A game may now end with a third terminal outcome, 'revealed': the player asked to see the answer.
-- The Edge Function still computes every result by replaying the actions with the shared engine
-- (a new `reveal_answer` action); this migration only widens the stored-result check so the
-- 'revealed' outcome can be persisted. Existing rows ('won'/'lost') are unaffected and still valid.
-- Merge, activity, streak and reminder SQL already treat any non-null result as completed.

alter table public.game_attempts drop constraint game_attempts_result_check;

alter table public.game_attempts add constraint game_attempts_result_check check (
  result is null or (
    jsonb_typeof(result) = 'object'
    and result ->> 'outcome' in ('won', 'lost', 'revealed')
    and jsonb_typeof(result -> 'completedAt') = 'string'
    and jsonb_typeof(result -> 'completionDate') = 'string'
    and jsonb_typeof(result -> 'streakEligible') = 'boolean'
    and jsonb_typeof(result -> 'answerLabel') = 'string'
  )
);
