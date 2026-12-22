# Deployment (owner-run, manual)

Nothing has been deployed. These steps need your own Supabase account and credentials; never paste credentials into the repository. Everything below stays on the free tier: no paid APIs, no runtime AI. Check current free-tier limits yourself: as noted in the master spec, Supabase free projects pause after about a week of inactivity, and quotas can change.

**Status of these steps:** they have **not been executed or verified** against a hosted project or a Docker-based local Supabase (neither was available while building Phase 1). The SQL, handlers and scripts were tested locally as described in `docs/PHASE_1_HANDOFF.md`.

## 0. Prerequisites

- Node 22 (`.nvmrc`), then run `npm ci`. The Supabase CLI and Deno are both pinned npm dev dependencies (`npx supabase`, `npx deno`).
- For the full local stack only: Docker Desktop. Then `npm run supabase:start`, `npm run db:reset` (destroys local data only), `npm run functions:serve`, `npm run test:db:docker`.

## 1. Create and link the project

1. Create a free project in the Supabase dashboard. Choose a strong database password and store it in your password manager.
2. Log in and link:
   ```sh
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   ```
3. Apply the migrations:
   ```sh
   npx supabase db push --remote --dry-run   # optional preview
   npx supabase db push --remote
   ```
   Without `--remote`, current CLI versions target a local Docker stack on `127.0.0.1:54322` and fail with `ECONNREFUSED` when Docker isn't running. The CLI may prompt for the database password.
   This applies the files in `supabase/migrations/` in order (five as of 2026-12-22; `202612220005_reveal_answer.sql` only widens the result outcome check to allow `revealed`).

## 2. Auth settings (dashboard → Authentication)

- Turn **off** "Allow new users to sign up". `supabase/config.jsonc` does the same locally.
- Set the minimum password length to 12, requiring lower-case, upper-case and digits.
- Site URL and redirect URLs: your exact deployed origin, which Phase 2 supplies, plus `http://localhost:5173` for development if wanted.
- Password reset: use the dashboard (Authentication → Users). There is no self-service reset in the app.

## 3. Owner account

Create `.env.local` from `.env.example` with the hosted `SUPABASE_URL` and the service-role (or secret) key. Then run:

```sh
npm run owner:provision -- --email <you@example.com> --remote --confirm
```

The password is prompted twice without echo. Re-running the command is safe: it finds the existing user and binds it.

## 4. Deploy the Edge Functions

`verify_jwt = false` is declared per function in `supabase/config.jsonc`, because `game-api` validates every token itself with `auth.getUser` and `send-reminders` uses the cron secret.

```sh
npx supabase functions deploy game-api --import-map supabase/functions/deno.json --use-api
npx supabase functions deploy send-reminders --import-map supabase/functions/deno.json --use-api
```

Both functions share one import map, `supabase/functions/deno.json`, which sits above the function folders. The CLI only looks for a `deno.json` inside each function's own folder, so `--import-map` is required; without it the bundler fails with `Relative import path "@supabase/supabase-js" not prefixed with / or ./ or ../`. `--use-api` bundles on Supabase's side, so Docker isn't needed.

Afterwards, confirm in the dashboard that JWT verification is off for both functions. If your CLI version doesn't apply the config, redeploy with `--no-verify-jwt`.

## 5. Secrets

The hosted runtime already provides `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.

1. Generate the VAPID keys once:
   ```sh
   npm run reminders:keys
   ```
   This writes `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` to `.env.functions.local` and prints only the public key.
2. Add these lines to that file:
   ```
   VAPID_SUBJECT=mailto:<your contact>
   ALLOWED_ORIGINS=<https://your-deployed-origin>,http://localhost:5173
   CRON_SECRET=<random, at least 32 characters>
   ```
   To generate a `CRON_SECRET`: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
3. Upload them:
   ```sh
   npx supabase secrets set --env-file .env.functions.local
   ```

Phase 2 uses `VITE_VAPID_PUBLIC_KEY`, which is the same as `VAPID_PUBLIC_KEY`.

## 6. Import content

Validate first: the import re-runs the full Stage 0 validators and refuses to send an invalid pack.

```sh
npm run content:import -- --pack initial-v1 --dry-run
npm run content:import -- --pack initial-v1 --remote --confirm
```

The import is atomic and idempotent: re-importing the same pack returns `unchanged`.

**Static media before activation.**
- For `initial-v1`, importing before the frontend goes live is safe.
- For every later extension pack, deploy the new `public/astro/*` images with the static site **first**, then import. Newly imported questions can be assigned from the next unassigned day (within 14 days).

## 7. Optional daily reminder (Supabase Cron)

1. Enable the `pg_cron` and `pg_net` extensions (dashboard → Database → Extensions).
2. Store two Vault secrets in the SQL editor. **Type the real values yourself; don't save them in the repository.**
   ```sql
   select vault.create_secret('https://<project-ref>.supabase.co', 'starstuff_project_url');
   select vault.create_secret('<the same CRON_SECRET>', 'starstuff_cron_secret');
   ```
3. Schedule 13:30 UTC (19:00 IST) every day:
   ```sql
   select cron.schedule(
     'starstuff-daily-reminder',
     '30 13 * * *',
     $$
     select net.http_post(
       url := (select decrypted_secret from vault.decrypted_secrets where name = 'starstuff_project_url') || '/functions/v1/send-reminders',
       headers := jsonb_build_object(
         'Content-Type', 'application/json',
         'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'starstuff_cron_secret')
       ),
       body := '{}'::jsonb
     ) as request_id;
     $$
   );
   ```
4. To remove it: `select cron.unschedule('starstuff-daily-reminder');`.

This uses the dedicated cron secret, not the service key. Supabase's documentation notes that `pg_net` stores request headers in `net.http_request_queue` while a request is pending. Only the cron secret is exposed there, and it grants nothing except triggering this function.

Check the function logs after 19:00 IST: `skipped`, `sent`, `failed`, `removed`. Delivery is best effort. iOS needs a Home Screen web app (iOS 16.4+).

## 8. Checks after deployment

- `npm run content:import -- --pack initial-v1 --remote --confirm` again should report `unchanged` and print `content_status`.
- Signed in as the owner, the Phase 2 app's bootstrap returns 70 assignments. A second account (if you create one for testing) gets 403 `NOT_OWNER`.
- Anon REST calls such as `/rest/v1/questions` and `/rest/v1/rpc/api_bootstrap` must fail with a permission error.

## Offline and outage notes

- Downloaded assignments (today + 13) and local progress keep working while Supabase is paused or offline. Sync and reminders wait.
- Browser storage can be evicted, so unsynced local progress is not guaranteed permanent.

## 9. Frontend PWA (Cloudflare Pages, free plan)

The app is a static build (`dist/`) with no server of its own. Cloudflare Pages is the documented host; any static host that applies `_headers` and falls back to `index.html` for unknown paths also works. Nothing here has been deployed yet.

1. **Build-time values (public only).** Set these as Pages *build* environment variables, or in `.env.production.local` for a local build. Never put a service key, VAPID private key or cron secret in a `VITE_` variable.
   - `VITE_SUPABASE_URL`: `https://<project-ref>.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`: the publishable (or legacy anon) key
   - `VITE_VAPID_PUBLIC_KEY`: optional; without it the Settings screen says reminders aren't configured
2. **Project.**
   - **Workers (current Cloudflare dashboard, which no longer offers a separate Pages option):** Workers & Pages → Create application → From Git repository → Continue with GitHub, then pick the repo. Name the Worker `starstuff`, matching `name` in `wrangler.jsonc`. Build command: `npm ci && npm run build`. Deploy command: `npx wrangler deploy` (the default). Add the `VITE_*` values and `NODE_VERSION=22` as **build** variables (Settings → Build → Variables and secrets). `wrangler.jsonc` serves `dist/` with single-page-app fallback; `_headers` applies as below. The address is `https://starstuff.<your-subdomain>.workers.dev`.
   - **Pages (older dashboards):** Framework preset: none. Build command: `npm ci && npm run build`. Output directory: `dist`. Node version: `22`, matching `.nvmrc`.
3. **What the build emits.**
   - `dist/_headers`: CSP with `connect-src 'self' <exact Supabase origin>`, `nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY` and a restrictive `Permissions-Policy`. `index.html`, `sw.js` and the manifest are `no-cache`; hashed `/assets/*` and `/astro/*` are immutable.
   - No `_redirects` file. Cloudflare rejects `/* /index.html 200` on Workers as an infinite loop (code 100324). The SPA fallback comes from `not_found_handling` in `wrangler.jsonc`, or on Pages from its default single-page behaviour.
   - The 20 Name That Space photos are served from `/astro/` but are **not** precached. The app downloads and SHA-256-verifies them into IndexedDB for the 14-day window.
4. **Allow the origin in the Edge Function.** Add the exact Pages origin, for example `https://starstuff.pages.dev` (plus any custom domain), to `ALLOWED_ORIGINS`: `supabase secrets set ALLOWED_ORIGINS=https://<your-origin>`. Then redeploy `game-api` with the command from section 4.
5. **Auth URL settings.** In Authentication → URL Configuration, set the Site URL to the Pages origin. Sign-up stays disabled (section 2).
6. **Reminders (optional).** Use the same VAPID public key as the server secret `VAPID_PUBLIC_KEY`. Enable reminders on each device from Settings.
   - iPhone: Safari → Share → *Add to Home Screen*, open Starstuff from the Home Screen (iOS 16.4+), then turn reminders on there.
   - Android (Chrome): install from the browser menu (*Install app* or *Add to Home screen*).

### Checks after the frontend is deployed (not yet done)

- Sign in as the owner on a phone. Today shows five games, and Settings → Offline reaches "Available offline through <today + 13>".
- Turn on airplane mode, force-close and reopen: play continues, and the banner shows waiting games. Reconnect: the banner clears, and the result appears on a second device.
- On a second device, play the same day's game and check that the earliest completion is kept on both devices.
- Turn on reminders, wait for 19:00 IST and confirm a notification arrives. **Notification delivery has not been verified anywhere yet.**
- Publish a new build and confirm the "Update ready" banner appears, reloads into the new version, and loses no progress.

### Local preview of the production build

```sh
eval "$(fnm env --shell bash)"            # on this machine
npm run dev:stack -- --e2e                 # terminal 1: real game-api + SQL on embedded PostgreSQL, emulated Auth
VITE_SUPABASE_URL=http://127.0.0.1:54321 VITE_SUPABASE_PUBLISHABLE_KEY=local-dev-publishable-key \
  npx vite build && npx tsx scripts/dev/serve-dist.ts   # terminal 2: http://127.0.0.1:4173
```

The dev stack is for local use and tests only: its Auth endpoints are a minimal GoTrue-compatible emulator, and its `/__dev/*` control routes exist only with `--e2e`. Neither is part of the app build or the hosted backend.
