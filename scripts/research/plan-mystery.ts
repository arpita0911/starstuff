// Research helper (Stage 0): deals the Cosmic Mystery target plan into ten 6/9/5 batches,
// interleaving topics so each batch mixes subjects. Writes work/topic-plan.json and .md.
// Usage: npx tsx scripts/research/plan-mystery.ts
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { answerWords, normalizeAnswer } from '../../supabase/functions/_shared/domain/normalize.ts';
import { ROOT, writeAtomic, writeJsonAtomic } from '../lib/content.ts';

type Lists = Record<string, string[]>;
const work = join(ROOT, 'content', 'drafts', 'initial-v1', 'cosmic-mystery', 'work');
const input = JSON.parse(readFileSync(join(work, 'plan-input.json'), 'utf8')) as Record<'easy' | 'medium' | 'hard', Lists>;

function interleave(lists: Lists): { target: string; topic: string }[] {
  const queues = Object.entries(lists).map(([topic, xs]) => ({ topic, xs: [...xs] }));
  const total = queues.reduce((n, q) => n + q.xs.length, 0);
  // Spread each topic evenly over positions by fractional stride.
  const slots: { pos: number; target: string; topic: string }[] = [];
  for (const q of queues) {
    q.xs.forEach((t, i) => slots.push({ pos: (i + 0.5) / q.xs.length + q.topic.length * 1e-6, target: t, topic: q.topic }));
  }
  slots.sort((a, b) => a.pos - b.pos);
  if (slots.length !== total) throw new Error('lost items');
  return slots.map(({ target, topic }) => ({ target, topic }));
}

const per = { easy: 6, medium: 9, hard: 5 } as const;
const dealt = { easy: interleave(input.easy), medium: interleave(input.medium), hard: interleave(input.hard) };
const expect = { easy: 60, medium: 90, hard: 50 };
for (const d of ['easy', 'medium', 'hard'] as const) {
  if (dealt[d].length !== expect[d]) throw new Error(`${d}: ${dealt[d].length} != ${expect[d]}`);
}
const all = [...dealt.easy, ...dealt.medium, ...dealt.hard];
const seen = new Set<string>();
for (const { target } of all) {
  const k = normalizeAnswer(target);
  if (seen.has(k)) throw new Error(`duplicate target ${target}`);
  seen.add(k);
  const w = answerWords(target).length;
  if (w < 1 || w > 2) throw new Error(`target "${target}" has ${w} words`);
}

const batches = Array.from({ length: 10 }, (_, b) => {
  const items = (['easy', 'medium', 'hard'] as const).flatMap((d) =>
    dealt[d].slice(b * per[d], (b + 1) * per[d]).map((x) => ({ ...x, difficulty: d })),
  );
  return items.map((x, i) => ({ id: `cm-${String(b * 20 + i + 1).padStart(4, '0')}`, ...x }));
});

const topicTotals: Record<string, number> = {};
for (const x of all) topicTotals[x.topic] = (topicTotals[x.topic] ?? 0) + 1;
writeJsonAtomic(join(work, 'topic-plan.json'), { topicTotals, batches });
const md = [
  '# Cosmic Mystery topic plan (work file, not reviewed content)',
  '',
  `Topic totals: ${Object.entries(topicTotals).map(([t, n]) => `${t} ${n}`).join(', ')}.`,
  '',
  ...batches.flatMap((b, i) => [`## Batch ${i + 1}`, '', ...b.map((x) => `- ${x.id} ${x.difficulty} ${x.topic}: ${x.target}`), '']),
];
writeAtomic(join(work, 'topic-plan.md'), `${md.join('\n')}\n`);
console.log(JSON.stringify(topicTotals));
