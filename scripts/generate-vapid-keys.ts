// npm run reminders:keys [-- --force]
//
// Generates one VAPID P-256 key pair for Web Push with the pinned web-push library and writes it
// to .env.functions.local (git-ignored), the env file used by `npm run functions:serve`.
// Prints ONLY the public key (also needed later as VITE_VAPID_PUBLIC_KEY). The private key is never
// printed; copy it into hosted secrets with `supabase secrets set --env-file` (docs/DEPLOYMENT.md).
// Refuses to replace existing keys unless --force (rotating keys invalidates all subscriptions).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as webpush from 'web-push';
import { parseArgs, ROOT } from './lib/content.ts';

const FILE = join(ROOT, '.env.functions.local');

export function upsertEnv(text: string, values: Record<string, string>): string {
  const lines = text.split(/\r?\n/).filter((l, i, all) => !(i === all.length - 1 && l === ''));
  for (const [key, value] of Object.entries(values)) {
    const line = `${key}=${value}`;
    const index = lines.findIndex((l) => l.startsWith(`${key}=`));
    if (index >= 0) lines[index] = line;
    else lines.push(line);
  }
  return `${lines.join('\n')}\n`;
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  const current = existsSync(FILE) ? readFileSync(FILE, 'utf8') : '';
  if (/^VAPID_PRIVATE_KEY=.+/m.test(current) && args.force !== true) {
    throw new Error('.env.functions.local already has VAPID keys; pass --force to rotate (existing subscriptions stop working)');
  }
  const keys = webpush.generateVAPIDKeys();
  writeFileSync(FILE, upsertEnv(current, { VAPID_PUBLIC_KEY: keys.publicKey, VAPID_PRIVATE_KEY: keys.privateKey }), { mode: 0o600 });
  console.log('VAPID keys written to .env.functions.local (private key not shown).');
  console.log(`VAPID_PUBLIC_KEY / VITE_VAPID_PUBLIC_KEY = ${keys.publicKey}`);
  if (!/^VAPID_SUBJECT=.+/m.test(current)) console.log('Also set VAPID_SUBJECT=mailto:<your contact address> in that file.');
}

const invokedDirectly = process.argv[1] && /generate-vapid-keys\.ts$/.test(process.argv[1]);
if (invokedDirectly) {
  try {
    main();
  } catch (e) {
    console.error(`ERROR: ${(e as Error).message}`);
    process.exitCode = 1;
  }
}
