// DEVELOPMENT AND TEST ONLY. Serves the production build (dist/) the way Cloudflare Pages does:
// real files first, then the `_redirects` SPA rewrite (/* -> /index.html 200), with every matching
// `_headers` rule applied (CSP, caching, nosniff). Used by the Playwright E2E suite so the real
// CSP and the "missing photo returns HTML" case are exercised.
//   npx tsx scripts/dev/serve-dist.ts [--port 4173]
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';

const DIST = resolve(process.cwd(), 'dist');
const portArg = process.argv.indexOf('--port');
const PORT = Number(portArg >= 0 ? process.argv[portArg + 1] : 4173);

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

type Rule = { pattern: RegExp; headers: [string, string][] };

function parseHeaders(text: string): Rule[] {
  const rules: Rule[] = [];
  let current: Rule | null = null;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      const source = line.trim().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
      current = { pattern: new RegExp(`^${source}$`), headers: [] };
      rules.push(current);
    } else if (current) {
      const i = line.indexOf(':');
      current.headers.push([line.slice(0, i).trim(), line.slice(i + 1).trim()]);
    }
  }
  return rules;
}

const rules = existsSync(join(DIST, '_headers')) ? parseHeaders(readFileSync(join(DIST, '_headers'), 'utf8')) : [];

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://127.0.0.1:${PORT}`);
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.endsWith('/')) pathname += 'index.html';
  let file = normalize(join(DIST, pathname));
  if (!file.startsWith(DIST) || pathname.startsWith('/_')) file = '';
  // Cloudflare Pages: a real file wins; otherwise the _redirects rewrite serves index.html (200).
  if (!file || !existsSync(file) || !statSync(file).isFile()) {
    file = join(DIST, 'index.html');
    pathname = '/index.html';
  }
  const headers: Record<string, string> = { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' };
  for (const rule of rules) {
    if (rule.pattern.test(url.pathname) || rule.pattern.test(pathname)) for (const [k, v] of rule.headers) headers[k] = v;
  }
  res.writeHead(200, headers);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  createReadStream(file).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => console.log(`serving dist/ like Cloudflare Pages on http://127.0.0.1:${PORT}`));
