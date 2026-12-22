// npx tsx scripts/research/extract-scowl.ts <extracted scowl-2020.12.07 dir> <out file>
// Documented, repeatable export step for the Starspell guesses-v1 dictionary (see
// content/licenses/wordlist-source.json). It reproduces SCOWL's own "mk-list" selection without
// Perl: the english + american + british + british_z spelling categories, sub-categories
// "words" and "upper" (no abbreviations, contractions or personal proper names), sizes 10..60
// (SCOWL's recommended spell-checker size), then drops the upstream taboo lists in misc/
// (profane.1, profane.3, offensive.1, offensive.2). Output: sorted unique lower-case a–z words,
// one per line. Source files are ISO-8859-1; words with any other character are skipped.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const CATEGORIES = ['english', 'american', 'british', 'british_z'];
const SUBCATEGORIES = ['words', 'upper'];
const MAX_SIZE = 60;
const TABOO = ['profane.1', 'profane.3', 'offensive.1', 'offensive.2'];

function lines(file: string): string[] {
  return readFileSync(file).toString('latin1').split(/\r?\n/).map((w) => w.trim()).filter(Boolean);
}

function main(): void {
  const [dir, out] = process.argv.slice(2);
  if (!dir || !out) throw new Error('usage: extract-scowl.ts <scowl dir> <out file>');
  const finalDir = join(dir, 'final');
  const pattern = /^([a-z_]+)-([a-z-]+)\.(\d+)$/;
  const chosen = readdirSync(finalDir)
    .filter((f) => {
      const m = pattern.exec(f);
      return !!m && CATEGORIES.includes(m[1]!) && SUBCATEGORIES.includes(m[2]!) && Number(m[3]) <= MAX_SIZE;
    })
    .sort();
  const taboo = new Set(TABOO.flatMap((f) => lines(join(dir, 'misc', f))).map((w) => w.toLowerCase()));
  const words = new Set<string>();
  for (const f of chosen) {
    for (const w of lines(join(finalDir, f))) {
      const lw = w.toLowerCase();
      if (/^[a-z]+$/.test(lw) && !taboo.has(lw)) words.add(lw);
    }
  }
  const sorted = [...words].sort();
  writeFileSync(out, `${sorted.join('\n')}\n`);
  console.log(`${chosen.length} SCOWL files -> ${sorted.length} words (taboo entries removed: ${taboo.size} listed)`);
  console.log(chosen.join(' '));
}

main();
