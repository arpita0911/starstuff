// npm run test:db — runs supabase/tests/*.test.sql (pgTAP) against the local embedded PostgreSQL 17
// with all migrations applied. Each file gets a fresh database cloned from the migrated template.
// The same files run unchanged under `supabase test db` (npm run test:db:docker) where Docker exists.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildTemplate, createTestDb, dropTestDb, startCluster, stopCluster, withClient } from './local-db.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TESTS_DIR = join(ROOT, 'supabase', 'tests');

interface FileResult {
  file: string;
  planned: number;
  passed: number;
  failures: string[];
}

const parseTap = (file: string, lines: string[]): FileResult => {
  const result: FileResult = { file, planned: -1, passed: 0, failures: [] };
  let ran = 0;
  for (const line of lines) {
    const plan = /^1\.\.(\d+)$/.exec(line.trim());
    if (plan) result.planned = Number(plan[1]);
    if (/^ok \d+/.test(line)) {
      ran += 1;
      result.passed += 1;
    } else if (/^not ok \d+/.test(line)) {
      ran += 1;
      result.failures.push(line);
    } else if (line.startsWith('#') && result.failures.length > 0 && /Failed|have|want|got|expected|caught/i.test(line)) {
      result.failures.push(line);
    }
  }
  if (result.planned !== ran) result.failures.push(`# planned ${result.planned} tests but ran ${ran}`);
  return result;
};

const runFile = async (file: string, index: number): Promise<FileResult> => {
  const db = `starstuff_tap_${index}`;
  await createTestDb(db);
  try {
    return await withClient(db, async (client) => {
      const lines: string[] = [];
      client.on('notice', (n) => lines.push(`# NOTICE ${n.message ?? ''}`));
      const sql = readFileSync(join(TESTS_DIR, file), 'utf8');
      try {
        const out = await client.query(sql);
        const results = Array.isArray(out) ? out : [out];
        for (const r of results) {
          for (const row of r.rows ?? []) {
            for (const value of Object.values(row as Record<string, unknown>)) {
              if (typeof value === 'string') lines.push(...value.split('\n'));
            }
          }
        }
      } catch (error) {
        lines.push(`not ok 0 - test file aborted: ${(error as Error).message}`);
      }
      return parseTap(file, lines);
    });
  } finally {
    await dropTestDb(db);
  }
};

const main = async (): Promise<void> => {
  const files = readdirSync(TESTS_DIR).filter((f) => f.endsWith('.test.sql')).sort();
  await startCluster();
  let failed = 0;
  let passed = 0;
  try {
    await buildTemplate();
    console.log('migrations applied to local PostgreSQL 17 template');
    for (const [i, file] of files.entries()) {
      const r = await runFile(file, i);
      passed += r.passed;
      const ok = r.failures.length === 0;
      if (!ok) failed += 1;
      console.log(`${ok ? 'PASS' : 'FAIL'} ${file}: ${r.passed}/${r.planned} assertions`);
      for (const f of r.failures) console.log(`  ${f}`);
    }
  } finally {
    await stopCluster();
  }
  console.log(`\npgTAP: ${files.length - failed}/${files.length} files passed, ${passed} assertions passed`);
  if (failed > 0 || files.length === 0) process.exitCode = 1;
};

await main();
