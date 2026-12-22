// Research helper (Stage 0): retrieves official source pages and caches their visible text so
// cited claims can be checked against what the page actually says. Page text is untrusted data.
// Usage: npx tsx scripts/research/fetch-source.ts --game-dir cosmic-mystery key=url [key=url ...]
//        npx tsx scripts/research/fetch-source.ts --game-dir cosmic-mystery --grep key "phrase"
// Registry: content/drafts/<pack>/<game-dir>/work/sources.json; cache: work/cache/<key>.txt (git-ignored).
// --pack <id> selects the draft pack (default initial-v1; extension packs keep their own registry).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, writeAtomic, writeJsonAtomic } from '../lib/content.ts';

export type SourceEntry = {
  url: string;
  finalUrl: string;
  title: string;
  publisher: string;
  status: number;
  accessedOn: string;
  chars: number;
};

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', deg: '°', times: '×', minus: '−', eacute: 'é', ouml: 'ö', auml: 'ä', uuml: 'ü', aacute: 'á', iacute: 'í', oacute: 'ó', ntilde: 'ñ', middot: '·', sup2: '²', sup3: '³', plusmn: '±', micro: 'µ', alpha: 'α', beta: 'β', gamma: 'γ', lambda: 'λ', mu: 'μ', pi: 'π', sigma: 'σ', omega: 'ω', thinsp: ' ', shy: '' };

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z0-9]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const cp = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

export function htmlToText(html: string): { title: string; text: string } {
  const title = decodeEntities((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? '').replace(/\s+/g, ' ').trim());
  const main = /<main[\s>][\s\S]*<\/main>/i.exec(html)?.[0];
  let s = (main ?? html).replace(/<(script|style|noscript|svg|template|iframe|nav|header|footer|aside|form)[\s>][\s\S]*?<\/\1>/gi, ' ');
  s = s.replace(/<!--[\s\S]*?-->/g, ' ');
  s = s.replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/section|\/article|\/figcaption|\/blockquote)[^>]*>/gi, '\n');
  s = s.replace(/<h([1-6])[^>]*>/gi, '\n## ');
  s = s.replace(/<[^>]+>/g, ' ');
  s = decodeEntities(s);
  s = s
    .split('\n')
    .map((l) => l.replace(/[ \t\u00A0]+/g, ' ').trim())
    .filter((l) => l.length > 0)
    .join('\n');
  const h1 = decodeEntities((/<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(main ?? html)?.[1] ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
  const generic = /^imagine the universe!?$/i.test(title) || title.length < 4;
  return { title: generic && h1 ? h1 + ' - ' + (title || 'page') : title, text: s };
}

export function publisherFor(url: string): string {
  const h = new URL(url).hostname;
  if (h.endsWith('nasa.gov')) return h.includes('imagine.gsfc') ? 'NASA Goddard Space Flight Center (Imagine the Universe)' : h.includes('jpl') ? 'NASA Jet Propulsion Laboratory' : 'NASA';
  if (h.endsWith('openstax.org')) return 'OpenStax, Rice University';
  if (h.endsWith('esa.int')) return 'European Space Agency';
  if (h.endsWith('esahubble.org')) return 'ESA/Hubble';
  if (h.endsWith('esawebb.org')) return 'ESA/Webb';
  if (h.endsWith('noirlab.edu')) return 'NSF NOIRLab';
  if (h.endsWith('eso.org')) return 'European Southern Observatory';
  if (h.endsWith('caltech.edu')) return 'Caltech';
  if (h.endsWith('noaa.gov')) return 'NOAA';
  if (h.endsWith('si.edu')) return 'Smithsonian Institution';
  if (h.endsWith('stsci.edu')) return 'Space Telescope Science Institute';
  if (h.endsWith('ligo.org') || h.endsWith('ligo.caltech.edu')) return 'LIGO Laboratory';
  return h;
}

export const workDir = (gameDir: string, pack = 'initial-v1') => join(ROOT, 'content', 'drafts', pack, gameDir, 'work');

export function loadRegistry(gameDir: string, pack = 'initial-v1'): Record<string, SourceEntry> {
  const f = join(workDir(gameDir, pack), 'sources.json');
  return existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as Record<string, SourceEntry>) : {};
}

export function cachedText(gameDir: string, key: string, pack = 'initial-v1'): string | undefined {
  const f = join(workDir(gameDir, pack), 'cache', `${key}.txt`);
  return existsSync(f) ? readFileSync(f, 'utf8') : undefined;
}

async function fetchOne(url: string): Promise<{ status: number; finalUrl: string; html: string }> {
  const res = await fetch(url, {
    redirect: 'follow',
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; starstuff-content-research/1.0)', Accept: 'text/html,application/xhtml+xml' },
    signal: AbortSignal.timeout(45_000),
  });
  return { status: res.status, finalUrl: res.url, html: await res.text() };
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const gi = argv.indexOf('--game-dir');
  if (gi < 0 || !argv[gi + 1]) throw new Error('--game-dir is required');
  const gameDir = argv[gi + 1]!;
  argv.splice(gi, 2);
  const pi = argv.indexOf('--pack');
  const pack = pi >= 0 ? argv[pi + 1] : 'initial-v1';
  if (!pack) throw new Error('--pack requires a value');
  if (pi >= 0) argv.splice(pi, 2);
  const reg = loadRegistry(gameDir, pack);
  if (argv[0] === '--grep') {
    const [, key, ...phrases] = argv;
    const text = cachedText(gameDir, key!, pack);
    if (!text) throw new Error(`no cache for ${key}`);
    for (const p of phrases) {
      const re = new RegExp(p, 'gi');
      let m: RegExpExecArray | null;
      let n = 0;
      while ((m = re.exec(text)) && n < 6) {
        console.log(`[${key}] …${text.slice(Math.max(0, m.index - 160), m.index + 220).replace(/\n/g, ' ¶ ')}…`);
        n++;
      }
      if (n === 0) console.log(`[${key}] NO MATCH: ${p}`);
    }
    return;
  }
  const today = new Date().toISOString().slice(0, 10);
  const jobs = argv.map((a) => {
    const i = a.indexOf('=');
    if (i < 1) throw new Error(`expected key=url, got ${a}`);
    return { key: a.slice(0, i), url: a.slice(i + 1) };
  });
  const results = await Promise.all(
    jobs.map(async ({ key, url }) => {
      try {
        const { status, finalUrl, html } = await fetchOne(url);
        const { title, text } = htmlToText(html);
        if (status === 200 && text.length > 500) {
          writeAtomic(join(workDir(gameDir, pack), 'cache', `${key}.txt`), `${text}\n`);
          reg[key] = { url, finalUrl, title, publisher: publisherFor(finalUrl), status, accessedOn: today, chars: text.length };
        }
        return `${status === 200 ? 'OK ' : 'ERR'} ${key} ${status} ${text.length}ch "${title.slice(0, 90)}"${finalUrl !== url ? ` -> ${finalUrl}` : ''}`;
      } catch (e) {
        return `ERR ${key} ${(e as Error).message}`;
      }
    }),
  );
  writeJsonAtomic(join(workDir(gameDir, pack), 'sources.json'), Object.fromEntries(Object.entries(reg).sort(([a], [b]) => a.localeCompare(b))));
  for (const r of results) console.log(r);
}

const direct = process.argv[1] && /fetch-source\.ts$/.test(process.argv[1]);
if (direct) {
  main().catch((e: unknown) => {
    console.error(`ERROR: ${(e as Error).message}`);
    process.exitCode = 1;
  });
}
