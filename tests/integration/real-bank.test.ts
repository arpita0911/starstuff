// Real-content checks on the reviewed initial-v1 pack (180 records): projection, attribution and
// correct/incorrect outcomes in all five games through the shared engine. No database needed.
import { describe, expect, it } from 'vitest';
import { buildPackPayload } from '../../scripts/import-pack.ts';
import { playQuestionSchema, toPlayQuestion } from '../../supabase/functions/_shared/domain/contracts.ts';
import { replay } from '../../supabase/functions/_shared/domain/engine.ts';
import { isFuzzyEligible, normalizeAnswer, osaDistance } from '../../supabase/functions/_shared/domain/normalize.ts';
import { isAllowedGuess } from '../../supabase/functions/_shared/domain/wordle.ts';
import { OPTION_IDS, type ContentRecord } from '../../supabase/functions/_shared/domain/types.ts';

const { manifest, records } = buildPackPayload('initial-v1');
const all = records.map((r) => r.payload as ContentRecord);
const byGame = (g: string) => all.filter((r) => r.gameId === g);
const DATE = '2026-12-21';
const AT = '2026-12-21T06:00:00.000Z';

describe('initial-v1 pack', () => {
  it('has the reviewed, unequal staged counts', () => {
    expect(manifest.status).toBe('reviewed');
    expect(all).toHaveLength(180);
    expect(Object.fromEntries(['cosmic_mystery', 'name_that_space', 'fact_or_fiction', 'space_trivia', 'starspell'].map((g) => [g, byGame(g).length]))).toEqual({
      cosmic_mystery: 100,
      name_that_space: 20,
      fact_or_fiction: 20,
      space_trivia: 20,
      starspell: 20,
    });
    expect(new Set(all.map((r) => r.id)).size).toBe(180);
  });

  it('projects every record to the strict public schema without review data', () => {
    for (const r of all) {
      const play = toPlayQuestion(r);
      expect(() => playQuestionSchema.parse(play), r.id).not.toThrow();
      expect(JSON.stringify(play)).not.toMatch(/"review"|"sources"|distractorRationales/);
    }
  });

  it('supplies the legally required media attribution: 12 CC BY 4.0 (with link) and 8 NASA-only', () => {
    const attributions = byGame('name_that_space').map((r) => {
      const play = toPlayQuestion(r);
      if (play.gameId !== 'name_that_space') throw new Error('unexpected game');
      return play.image.attribution;
    });
    const cc = attributions.filter((a) => a.licenseKind === 'cc-by-4.0');
    const nasa = attributions.filter((a) => a.licenseKind === 'nasa-media-guidelines');
    expect(cc).toHaveLength(12);
    expect(nasa).toHaveLength(8);
    for (const a of cc) {
      expect(a.displayRequired).toBe(true);
      expect(a.credit).toMatch(/ESA|European Space Agency/);
      expect(a.licenseUrl).toBe('https://creativecommons.org/licenses/by/4.0/');
      expect(a.sourceUrl).toMatch(/^https:\/\//);
    }
    for (const a of nasa) expect(a).toMatchObject({ displayRequired: false, sourceUrl: null });
    for (const a of attributions) expect(a.modifications.length).toBeGreaterThan(0);
  });

  it('Cosmic Mystery: every accepted answer wins (any case), every rejected answer does not', () => {
    for (const r of byGame('cosmic_mystery')) {
      if (r.gameId !== 'cosmic_mystery') continue;
      const q = toPlayQuestion(r);
      for (const a of r.acceptedAnswers) {
        expect(replay(q, [{ type: 'guess', value: a.toUpperCase(), at: AT }], DATE).status, `${r.id} ${a}`).toBe('won');
      }
      for (const wrong of r.rejectedAnswers) {
        expect(replay(q, [{ type: 'guess', value: wrong, at: AT }], DATE).status, `${r.id} ${wrong}`).toBe('in_progress');
      }
      expect(replay(q, [{ type: 'guess', value: `  ${r.canonicalAnswer.toLowerCase()}. `, at: AT }], DATE).status).toBe('won');
    }
  });

  it('Cosmic Mystery: one-edit typos of typo-tolerant aliases win when no rejected answer is nearby', () => {
    let checked = 0;
    for (const r of byGame('cosmic_mystery')) {
      if (r.gameId !== 'cosmic_mystery') continue;
      const q = toPlayQuestion(r);
      for (const alias of r.typoTolerantAliases) {
        const n = normalizeAnswer(alias);
        if (!isFuzzyEligible(n)) continue;
        const typo = n.slice(0, 2) + n.slice(3); // delete the third character
        if (!isFuzzyEligible(typo) || r.rejectedAnswers.some((x) => osaDistance(normalizeAnswer(x), typo) <= 1)) continue;
        expect(replay(q, [{ type: 'guess', value: typo, at: AT }], DATE).status, `${r.id} ${typo}`).toBe('won');
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(20);
  });

  it('multiple choice: the correct option wins and the other three lose', () => {
    for (const r of [...byGame('name_that_space'), ...byGame('space_trivia')]) {
      if (r.gameId !== 'name_that_space' && r.gameId !== 'space_trivia') continue;
      const q = toPlayQuestion(r);
      for (const id of OPTION_IDS) {
        expect(replay(q, [{ type: 'answer_option', optionId: id, at: AT }], DATE).status).toBe(id === r.correctOptionId ? 'won' : 'lost');
      }
    }
  });

  it('Fact or Fiction: the true verdict wins and the opposite loses', () => {
    for (const r of byGame('fact_or_fiction')) {
      if (r.gameId !== 'fact_or_fiction') continue;
      const q = toPlayQuestion(r);
      expect(replay(q, [{ type: 'answer_boolean', value: r.isTrue, at: AT }], DATE).status).toBe('won');
      expect(replay(q, [{ type: 'answer_boolean', value: !r.isTrue, at: AT }], DATE).status).toBe('lost');
    }
  });

  it('Starspell: every target is in the frozen dictionary and wins; other pack words of the same length are valid misses', () => {
    const words = byGame('starspell').map((r) => (r.gameId === 'starspell' ? r.word : ''));
    for (const r of byGame('starspell')) {
      if (r.gameId !== 'starspell') continue;
      expect(r.dictionaryVersion).toBe('guesses-v1');
      expect(isAllowedGuess(r.word, 'guesses-v1')).toBe(true);
      const q = toPlayQuestion(r);
      expect(replay(q, [{ type: 'submit_word', value: r.word.toUpperCase(), at: AT }], DATE).status).toBe('won');
      const miss = words.find((w) => w.length === r.word.length && w !== r.word);
      if (miss) expect(replay(q, [{ type: 'submit_word', value: miss, at: AT }], DATE).status).toBe('in_progress');
    }
  });
});
