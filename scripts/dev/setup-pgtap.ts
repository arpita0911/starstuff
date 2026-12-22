// npm run db:setup — downloads the pinned pgTAP 1.3.3 source release into .local/ (git-ignored),
// verifies its SHA-256 and extracts it. Used only by the Docker-free local test harness; with
// Docker, `supabase test db` uses the pgTAP bundled in the Supabase Postgres image instead.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../lib/content.ts';

const URL_ = 'https://github.com/theory/pgtap/archive/refs/tags/v1.3.3.tar.gz';
const SHA256 = '325ea79d0d2515bce96bce43f6823dcd3effbd6c54cb2a4d6c2384fffa3a14c7';
const DL = join(ROOT, '.local', 'dl');
const TARBALL = join(DL, 'pgtap-1.3.3.tar.gz');
const SRC = join(ROOT, '.local', 'pgtap-src');

async function main(): Promise<void> {
  mkdirSync(DL, { recursive: true });
  mkdirSync(SRC, { recursive: true });
  if (!existsSync(TARBALL)) {
    const res = await fetch(URL_);
    if (!res.ok) throw new Error(`download failed: HTTP ${res.status}`);
    writeFileSync(TARBALL, Buffer.from(await res.arrayBuffer()));
  }
  const digest = createHash('sha256').update(readFileSync(TARBALL)).digest('hex');
  if (digest !== SHA256) throw new Error(`checksum mismatch for pgTAP tarball: ${digest}`);
  if (!existsSync(join(SRC, 'pgtap-1.3.3', 'sql', 'pgtap.sql.in'))) {
    const tar = spawnSync('tar', ['-xzf', TARBALL, '-C', SRC], { stdio: 'inherit' });
    if (tar.status !== 0) throw new Error('tar extraction failed');
  }
  console.log('pgTAP 1.3.3 ready (sha256 verified)');
}

main().catch((e: unknown) => {
  console.error(`ERROR: ${(e as Error).message}`);
  process.exitCode = 1;
});
