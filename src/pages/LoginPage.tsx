// Private sign-in for the single owner. No sign-up, no reset, no demo credentials.
import { CircleAlert, Eye, EyeOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { IconButton } from '@/components/IconButton.tsx';
import { StarMark } from '@/components/StarMark.tsx';
import { Starfield } from '@/components/Starfield.tsx';
import { safeReturnPath } from '@/router-utils.ts';
import { useApp } from '@/state/useApp.ts';

const MESSAGES = {
  credentials: 'Couldn’t sign in. Check your details and connection.',
  network: 'Couldn’t sign in. Check your details and connection.',
  unavailable: 'Starstuff is temporarily unavailable. Try again in a moment.',
  not_owner: 'This app is private.',
} as const;

export function LoginPage() {
  const app = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const reauth = params.get('reauth') === '1' || app.needsReauth;
  const from = safeReturnPath((location.state as { from?: unknown } | null)?.from);
  const [email, setEmail] = useState(app.owner?.email ?? '');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (app.phase === 'ready' && app.hasSession && !reauth) return <Navigate to={from} replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      // Always try: navigator.onLine can report false while a connection works.
      const r = await app.signIn(email, password);
      if (!r.ok) {
        setError(r.reason === 'network' && navigator.onLine === false ? 'You’re offline. Connect to the internet to sign in.' : MESSAGES[r.reason]);
        return;
      }
      setPassword('');
      navigate(from, { replace: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app">
      <Starfield twinkle />
      <main className="login page-enter">
        <div className="login-inner">
          <div className="login-hero">
            <div className="login-mark">
              <StarMark />
            </div>
            <h1>Starstuff</h1>
            <p>A little closer to the universe, every day.</p>
          </div>

          <form className="login-form" onSubmit={submit} noValidate aria-describedby={error ? 'login-error' : undefined}>
            {reauth && app.owner ? (
              <p className="inline-note" role="status">
                Sign in again to sync your progress. Nothing on this device is lost.
              </p>
            ) : null}
            <div className="field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                className="input"
                type="email"
                inputMode="email"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <div className="input-wrap">
                <input
                  id="password"
                  className="input"
                  type={show ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <IconButton label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow((s) => !s)}>
                  {show ? <EyeOff size={20} strokeWidth={1.7} /> : <Eye size={20} strokeWidth={1.7} />}
                </IconButton>
              </div>
            </div>
            {error ? (
              <p id="login-error" className="form-error" role="alert">
                <CircleAlert size={18} strokeWidth={1.8} aria-hidden="true" />
                <span>{error}</span>
              </p>
            ) : null}
            <button type="submit" className="btn btn-primary btn-block" disabled={busy || !email.trim() || !password}>
              {busy ? (
                <>
                  <span className="spinner" aria-hidden="true" style={{ width: 18, height: 18, borderTopColor: 'var(--primary-ink)' }} />
                  Signing in…
                </>
              ) : (
                'Sign in'
              )}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
