// npm run owner:provision -- --email EMAIL [--remote --confirm]
//
// Creates (or finds) the single owner account in Supabase Auth with the admin API and binds it
// with public.provision_owner. Idempotent. Public sign-up stays disabled; this is the only way an
// account is created. The password is prompted interactively without echo (never a CLI flag) and
// must be at least 12 characters with upper, lower and digits (matching supabase/config.jsonc).
// Requires a running Supabase (local `npm run supabase:start` or a hosted project).
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { createServiceClient, supabaseRpc } from '../supabase/functions/_shared/supabase.ts';
import { argString, parseArgs } from './lib/content.ts';
import { assertTargetAllowed, loadLocalEnv, requireVar } from './lib/admin-env.ts';

export function passwordProblem(password: string): string | null {
  if (password.length < 12) return 'must be at least 12 characters';
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    return 'must contain lower-case and upper-case letters and digits';
  }
  return null;
}

async function promptHidden(question: string): Promise<string> {
  if (!process.stdin.isTTY) throw new Error('run this in an interactive terminal: the password is prompted, never passed as a flag');
  let muted = false;
  const output = new Writable({
    write(chunk, _enc, cb) {
      if (!muted) process.stdout.write(chunk);
      cb();
    },
  });
  const rl = createInterface({ input: process.stdin, output, terminal: true });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
    muted = true;
  });
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const email = argString(args, 'email')?.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('--email EMAIL is required');
  loadLocalEnv();
  const url = requireVar('SUPABASE_URL');
  assertTargetAllowed(url, args);
  const client = createServiceClient(url, requireVar('SUPABASE_SERVICE_ROLE_KEY'));

  let userId: string | null = null;
  for (let page = 1; page <= 50 && !userId; page += 1) {
    const { data, error } = await client.auth.admin.listUsers({ page, perPage: 100 });
    if (error) throw new Error(`could not list users: ${error.message}`);
    userId = data.users.find((u) => u.email?.toLowerCase() === email)?.id ?? null;
    if (data.users.length < 100) break;
  }
  if (userId) {
    console.log('existing Auth user found; binding it as owner (password unchanged)');
  } else {
    const password = await promptHidden('New owner password (hidden): ');
    const problem = passwordProblem(password);
    if (problem) throw new Error(`password ${problem}`);
    if ((await promptHidden('Repeat password (hidden): ')) !== password) throw new Error('passwords do not match');
    const { data, error } = await client.auth.admin.createUser({ email, password, email_confirm: true });
    if (error || !data.user) throw new Error(`could not create user: ${error?.message ?? 'unknown error'}`);
    userId = data.user.id;
    console.log('owner Auth user created');
  }
  const result = await supabaseRpc(client)('provision_owner', { p_user_id: userId });
  console.log(JSON.stringify(result));
}

const invokedDirectly = process.argv[1] && /provision-owner\.ts$/.test(process.argv[1]);
if (invokedDirectly) {
  main().catch((e: unknown) => {
    console.error(`ERROR: ${(e as Error).message}`);
    process.exitCode = 1;
  });
}
