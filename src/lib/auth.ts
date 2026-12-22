// Owner sign-in, restore, re-authentication and sign-out (master §11, P2.3 Login, P2.4).
//  * Sign-in needs the network: Supabase Auth password grant, then game-api bootstrap, which is the
//    authoritative owner check (403 NOT_OWNER => "This app is private." and the session is dropped).
//  * The verified owner is remembered in IndexedDB ("trusted owner") so the app opens offline after
//    the first sign-in, even when the access token has expired; sync waits for a new sign-in.
//  * Re-authentication keeps every local record and the outbox of that owner.
//  * Sign-out is device-local: private IndexedDB records and the Auth session are removed.
import { isAuthApiError, type Session } from '@supabase/supabase-js';
import { ApiFailure } from './api.ts';
import { deleteMeta, getTrustedOwner, purgeOwner, setMeta, type TrustedOwner } from './db.ts';
import { runBootstrap } from './offline.ts';
import { getSupabase } from './supabase.ts';

export type SignInResult =
  | { ok: true; owner: TrustedOwner; contentReady: boolean }
  | { ok: false; reason: 'credentials' | 'not_owner' | 'network' | 'unavailable' };

/** Signs in and verifies the owner with the backend. */
export async function signIn(email: string, password: string): Promise<SignInResult> {
  const supabase = getSupabase();
  let session: Session | null;
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return { ok: false, reason: isAuthApiError(error) && error.status && error.status < 500 ? 'credentials' : 'network' };
    session = data.session;
  } catch {
    return { ok: false, reason: 'network' };
  }
  if (!session) return { ok: false, reason: 'credentials' };
  const ownerId = session.user.id;
  try {
    await runBootstrap(ownerId);
    return { ok: true, owner: await trust(ownerId, session.user.email ?? email.trim()), contentReady: true };
  } catch (e) {
    if (e instanceof ApiFailure && e.code === 'NOT_OWNER') {
      await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
      return { ok: false, reason: 'not_owner' };
    }
    if (e instanceof ApiFailure && e.code === 'CONTENT_NOT_READY') {
      // The owner check passed; the bank is not imported yet. No placeholder content is shown.
      return { ok: true, owner: await trust(ownerId, session.user.email ?? email.trim()), contentReady: false };
    }
    // The password was right but the owner could not be verified: do not trust this device yet.
    await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
    return { ok: false, reason: e instanceof ApiFailure && e.kind === 'http' ? 'unavailable' : 'network' };
  }
}

async function trust(ownerId: string, email: string): Promise<TrustedOwner> {
  const previous = await getTrustedOwner();
  const owner: TrustedOwner = { ownerId, email, verifiedAt: new Date().toISOString() };
  // A different verified owner on this device: the old owner's records stay isolated by key and
  // are removed so they can never be shown to the new account.
  if (previous && previous.ownerId !== ownerId) await purgeOwner(previous.ownerId);
  await setMeta('trustedOwner', owner);
  return owner;
}

export type RestoredAuth = { owner: TrustedOwner | null; hasSession: boolean };

/** Restores the remembered owner and checks for a usable session (never blocks long offline). */
export async function restore(): Promise<RestoredAuth> {
  const owner = (await getTrustedOwner()) ?? null;
  if (!owner) return { owner: null, hasSession: false };
  const session = await Promise.race([
    getSupabase()
      .auth.getSession()
      .then((r) => r.data.session)
      .catch(() => null),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 4000)),
  ]);
  return { owner, hasSession: !!session && session.user.id === owner.ownerId };
}

/** Device-local sign-out: removes this owner's private records and the Auth session. */
export async function signOutLocal(ownerId: string): Promise<void> {
  await getSupabase()
    .auth.signOut({ scope: 'local' })
    .catch(() => undefined);
  await purgeOwner(ownerId);
  await deleteMeta('trustedOwner');
}

/** Subscribes to Auth session changes (sign-out by refresh failure, token refresh). */
export function onSessionChange(fn: (hasSession: boolean, userId: string | null) => void): () => void {
  const { data } = getSupabase().auth.onAuthStateChange((_event, session) => {
    fn(!!session, session?.user.id ?? null);
  });
  return () => data.subscription.unsubscribe();
}
