// Vite build for the Starstuff PWA. The shared domain (game engine, contracts, dates, statistics)
// is imported from supabase/functions/_shared/domain via the @domain alias, so the browser and the
// Edge Functions run the same code. Spec: STARSTUFF_MASTER_SPECIFICATION.md §2–§3, Phase 2 P2.0/P2.5.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const r = (p: string): string => fileURLToPath(new URL(p, import.meta.url));
const pkg = JSON.parse(readFileSync(r('./package.json'), 'utf8')) as { version: string };

/**
 * Cloudflare Pages static config, generated so the CSP's connect-src names the exact Supabase
 * origin of this build (falls back to https://*.supabase.co when the build has no URL).
 */
function pagesConfig(supabaseUrl: string | undefined): Plugin {
  let origin = 'https://*.supabase.co';
  try {
    if (supabaseUrl) origin = new URL(supabaseUrl).origin;
  } catch {
    // keep the wildcard; env validation in the app reports the misconfiguration
  }
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    `connect-src 'self' ${origin}`,
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
  const headers = `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  X-Frame-Options: DENY
  Content-Security-Policy: ${csp}

/index.html
  Cache-Control: no-cache

/
  Cache-Control: no-cache

/sw.js
  Cache-Control: no-cache

/manifest.webmanifest
  Cache-Control: no-cache
  Content-Type: application/manifest+json

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/astro/*
  Cache-Control: public, max-age=31536000, immutable

/icons/*
  Cache-Control: public, max-age=86400
`;
  return {
    name: 'starstuff-pages-config',
    apply: 'build',
    // No _redirects: the SPA fallback comes from `not_found_handling` in wrangler.jsonc (Workers),
    // or from Pages' default single-page behaviour when there is no 404.html. Cloudflare rejects
    // a `/* /index.html 200` rule on Workers as an infinite loop.
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: '_headers', source: headers });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  resolve: {
    alias: [
      { find: '@domain', replacement: r('./supabase/functions/_shared/domain') },
      { find: '@', replacement: r('./src') },
    ],
  },
  plugins: [
    react(),
    pagesConfig(env.VITE_SUPABASE_URL ?? process.env.VITE_SUPABASE_URL),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        id: '/',
        name: 'Starstuff',
        short_name: 'Starstuff',
        description: 'Five daily space and astrophysics challenges.',
        start_url: '/today',
        scope: '/',
        display: 'standalone',
        background_color: '#191724',
        theme_color: '#191724',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      injectManifest: {
        // App shell only. Real astronomy photos (public/astro) are downloaded into IndexedDB for
        // the offline window instead of being precached as a whole bank.
        globPatterns: ['**/*.{js,css,html,woff2,png,svg,webmanifest}'],
        globIgnores: ['astro/**', '**/_headers', '**/_redirects'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
      devOptions: { enabled: false },
    }),
  ],
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  build: { target: 'es2022', sourcemap: false, chunkSizeWarningLimit: 900 },
  };
});
