// Environment handling for local admin scripts (import, provisioning, VAPID keys).
// Reads .env.local (never committed) when present, then process env. Never selects a hosted
// project implicitly: any non-localhost target requires --remote and --confirm.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './content.ts';

/** Loads .env.local into process.env without overriding variables already set. */
export function loadLocalEnv(file = '.env.local'): void {
  const path = join(ROOT, file);
  if (existsSync(path)) process.loadEnvFile(path);
}

export function isLocalUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname;
    return host === '127.0.0.1' || host === 'localhost' || host === '::1' || host === '[::1]';
  } catch {
    return false;
  }
}

/** Throws unless the target is local, or the caller passed both --remote and --confirm. */
export function assertTargetAllowed(url: string, args: Record<string, string | true>): void {
  if (isLocalUrl(url)) return;
  if (args.remote !== true || args.confirm !== true) {
    throw new Error(`refusing non-local target ${new URL(url).host}: pass --remote --confirm to use a hosted project explicitly`);
  }
}

export function requireVar(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set (put it in .env.local or the environment)`);
  return value;
}
