// Research helper (Stage 0, Name That Space): NASA Image and Video Library API
// (https://images.nasa.gov/docs/images.nasa.gov_api_docs.pdf). Discovery only: API results do not
// establish rights; each chosen asset's metadata, credit and the usage guidelines are reviewed
// and recorded in work/image-research.json before use.
//
//   npx tsx scripts/research/nasa-images.ts search "<query>" [n]
//   npx tsx scripts/research/nasa-images.ts meta <nasa_id>
//   npx tsx scripts/research/nasa-images.ts download <nasa_id> <nts-id> [orig|large]
//   npx tsx scripts/research/nasa-images.ts url <image-url> <nts-id> <official-page-url> "<credit as shown on page>"
//   npx tsx scripts/research/nasa-images.ts page <official-page-url>   (lists hosted images + credits)
//
// download saves the original to content/incoming-media/<nts-id>.<ext> (git-ignored), rejects
// HTML/error bodies and undecodable files, and records the retrieval in work/image-research.json.
// STARSTUFF_PACK=<pack> selects the draft pack whose work/ folder is used (default initial-v1).
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp, { type Metadata } from 'sharp';
import { ROOT, readJson, sha256, writeAtomic, writeJsonAtomic } from '../lib/content.ts';

const API = 'https://images-api.nasa.gov';
const PACK = process.env.STARSTUFF_PACK || 'initial-v1';
const WORK = join(ROOT, 'content', 'drafts', PACK, 'name-that-space', 'work');
const RESEARCH = join(WORK, 'image-research.json');
const HEADERS = { 'User-Agent': 'starstuff-content-research/1.0' };

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  return (await res.json()) as T;
}

type Item = { href: string; data: Record<string, unknown>[] };

async function search(q: string, n: number): Promise<void> {
  const j = await getJson<{ collection: { items: Item[] } }>(`${API}/search?q=${encodeURIComponent(q)}&media_type=image`);
  for (const it of j.collection.items.slice(0, n)) {
    const d = it.data[0] ?? {};
    const desc = String(d.description ?? '').replace(/\s+/g, ' ').slice(0, 160);
    console.log(`${d.nasa_id} | ${d.center ?? ''} | ${String(d.date_created ?? '').slice(0, 10)} | ${d.title}\n    ${desc}`);
  }
}

async function assets(id: string): Promise<string[]> {
  const j = await getJson<{ collection: { items: { href: string }[] } }>(`${API}/asset/${encodeURIComponent(id)}`);
  return j.collection.items.map((i) => i.href.replace(/^http:/, 'https:'));
}

async function metadata(id: string): Promise<Record<string, unknown>> {
  const loc = await getJson<{ location: string }>(`${API}/metadata/${encodeURIComponent(id)}`);
  return getJson<Record<string, unknown>>(loc.location.replace(/^http:/, 'https:'));
}

const PICK = ['AVAIL:Title', 'AVAIL:NASAID', 'AVAIL:Center', 'AVAIL:DateCreated', 'AVAIL:Photographer', 'AVAIL:SecondaryCreator', 'AVAIL:Description', 'AVAIL:Album', 'File:ImageSize', 'EXIF:Copyright', 'XMP:Rights', 'XMP:Credit', 'IPTC:CopyrightNotice', 'IPTC:Credit', 'XMP-dc:Rights', 'Composite:ImageSize'];

async function meta(id: string): Promise<void> {
  const m = await metadata(id);
  for (const k of PICK) if (m[k] !== undefined) console.log(`${k}: ${String(m[k]).replace(/\s+/g, ' ').slice(0, 1500)}`);
  const rights = Object.entries(m).filter(([k]) => /copyright|rights|credit|usage/i.test(k));
  for (const [k, v] of rights) if (!PICK.includes(k)) console.log(`${k}: ${String(v).slice(0, 300)}`);
  for (const a of await assets(id)) console.log(`asset: ${a}`);
}

type ResearchEntry = {
  ntsId: string;
  nasaId: string;
  detailsPage: string;
  downloadUrl: string;
  retrievedAt: string;
  title: string;
  center: string;
  photographer: string;
  secondaryCreator: string;
  description: string;
  metadataRights: string;
  originalFile: string;
  originalSha256: string;
  originalBytes: number;
  width: number;
  height: number;
  format: string;
};

async function fetchImage(pick: string): Promise<{ buf: Buffer; m: Metadata; ext: string }> {
  const res = await fetch(pick, { headers: HEADERS, signal: AbortSignal.timeout(180_000) });
  const type = res.headers.get('content-type') ?? '';
  if (!res.ok || /html|text/i.test(type)) throw new Error(`bad response ${res.status} ${type} for ${pick}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const m = await sharp(buf, { limitInputPixels: 400_000_000 }).metadata();
  await sharp(buf, { limitInputPixels: 400_000_000 }).stats();
  if (!m.width || !m.height || !['jpeg', 'png', 'tiff', 'webp'].includes(m.format ?? '')) throw new Error(`not a decodable image: ${m.format}`);
  const ext = m.format === 'jpeg' ? 'jpg' : m.format === 'tiff' ? 'tif' : m.format!;
  return { buf, m, ext };
}

function save(ntsId: string, buf: Buffer, ext: string): string {
  const dir = join(ROOT, 'content', 'incoming-media');
  mkdirSync(dir, { recursive: true });
  const file = `${ntsId}.${ext}`;
  writeAtomic(join(dir, file), buf);
  return file;
}

function record(entry: ResearchEntry): void {
  const all = existsSync(RESEARCH) ? readJson<ResearchEntry[]>(RESEARCH) : [];
  const dupe = all.find((e) => e.originalSha256 === entry.originalSha256 && e.ntsId !== entry.ntsId);
  if (dupe) throw new Error(`same original bytes as ${dupe.ntsId}`);
  const next = [...all.filter((e) => e.ntsId !== entry.ntsId), entry].sort((a, b) => a.ntsId.localeCompare(b.ntsId));
  writeJsonAtomic(RESEARCH, next);
  console.log(`${entry.ntsId} <- ${entry.nasaId}: ${entry.originalFile} ${entry.width}x${entry.height} ${entry.originalBytes} bytes sha ${entry.originalSha256.slice(0, 12)}`);
}

async function download(id: string, ntsId: string, size: string): Promise<void> {
  const list = await assets(id);
  const want = list.filter((u) => /\.(jpe?g|png|tiff?)$/i.test(u));
  const pick = want.find((u) => u.includes(`~${size}.`)) ?? want.find((u) => u.includes('~orig.')) ?? want.find((u) => u.includes('~large.')) ?? want[0];
  if (!pick) throw new Error(`no image asset for ${id}`);
  const { buf, m, ext } = await fetchImage(pick);
  const file = save(ntsId, buf, ext);
  const md = await metadata(id);
  const s = (k: string) => String(md[k] ?? '').replace(/\s+/g, ' ').trim();
  const rights = Object.entries(md)
    .filter(([k]) => /copyright|rights|usage/i.test(k))
    .map(([k, v]) => `${k}: ${String(v)}`)
    .join(' | ');
  const entry: ResearchEntry = {
    ntsId,
    nasaId: id,
    detailsPage: `https://images.nasa.gov/details/${encodeURIComponent(id)}`,
    downloadUrl: pick,
    retrievedAt: new Date().toISOString(),
    title: s('AVAIL:Title'),
    center: s('AVAIL:Center'),
    photographer: s('AVAIL:Photographer'),
    secondaryCreator: s('AVAIL:SecondaryCreator'),
    description: s('AVAIL:Description'),
    metadataRights: rights,
    originalFile: file,
    originalSha256: sha256(buf),
    originalBytes: buf.length,
    width: m.width,
    height: m.height,
    format: m.format!,
  };
  record(entry);
  console.log(`  credit: ${entry.photographer || '-'} / ${entry.secondaryCreator || '-'} | center ${entry.center} | rights: ${rights || '(none in metadata)'}`);
}

async function fromUrl(url: string, ntsId: string, page: string, credit: string): Promise<void> {
  const { buf, m, ext } = await fetchImage(url);
  const file = save(ntsId, buf, ext);
  record({
    ntsId,
    nasaId: '',
    detailsPage: page,
    downloadUrl: url,
    retrievedAt: new Date().toISOString(),
    title: '',
    center: '',
    photographer: '',
    secondaryCreator: credit,
    description: '',
    metadataRights: 'Credit as displayed on the official page; rights per the NASA media usage guidelines.',
    originalFile: file,
    originalSha256: sha256(buf),
    originalBytes: buf.length,
    width: m.width!,
    height: m.height!,
    format: m.format!,
  });
}

async function page(url: string): Promise<void> {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(60_000) });
  const h = await res.text();
  // The page's lead image (og:image) and the caption/credit text that follows it in the body.
  const og = /<meta property="og:image" content="([^"]+)"/.exec(h)?.[1];
  const w = /<meta property="og:image:width" content="(\d+)"/.exec(h)?.[1];
  const ht = /<meta property="og:image:height" content="(\d+)"/.exec(h)?.[1];
  if (!og) return console.log('no og:image');
  console.log(`lead image: ${og} (${w}x${ht})`);
  const file = og.split('/').pop()!;
  const body = h.slice(h.indexOf('<body'));
  const i = body.indexOf(file);
  if (i >= 0) {
    const after = body.slice(i, i + 4000).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    console.log(`caption/credit: ${after.slice(after.indexOf(' '), 700).trim()}`);
  }
}

/**
 * Register each retrieved NASA Image Library asset as a citable source (key img-<nts-id>):
 * its official details page URL plus the asset's own metadata text (title, description,
 * credit, center) cached for anchor checks. Hosted-page images are cited via fetch-source.
 */
async function register(): Promise<void> {
  const all = existsSync(RESEARCH) ? readJson<ResearchEntry[]>(RESEARCH) : [];
  const work = WORK;
  const regFile = join(work, 'sources.json');
  const reg = existsSync(regFile) ? readJson<Record<string, unknown>>(regFile) : {};
  for (const e of all.filter((x) => x.nasaId)) {
    const md = await metadata(e.nasaId);
    const s = (k: string) => String(md[k] ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const text = [`## ${s('AVAIL:Title')}`, `NASA ID: ${e.nasaId}`, `Center: ${s('AVAIL:Center')}`, `Date created: ${s('AVAIL:DateCreated')}`, `Photographer: ${s('AVAIL:Photographer')}`, `Secondary creator: ${s('AVAIL:SecondaryCreator')}`, `Description: ${s('AVAIL:Description')}`].join('\n');
    writeAtomic(join(work, 'cache', `img-${e.ntsId}.txt`), `${text}\n`);
    reg[`img-${e.ntsId}`] = {
      url: e.detailsPage,
      finalUrl: e.detailsPage,
      title: `${s('AVAIL:Title')} - NASA Image and Video Library`.slice(0, 200),
      publisher: 'NASA',
      status: 200,
      accessedOn: e.retrievedAt.slice(0, 10),
      chars: text.length,
    };
    console.log(`registered img-${e.ntsId} (${e.nasaId})`);
  }
  writeJsonAtomic(regFile, Object.fromEntries(Object.entries(reg).sort(([a], [b]) => a.localeCompare(b))));
}

async function main(): Promise<void> {
  if (process.argv[2] === 'register') return register();
  const [cmd, a, b, c] = process.argv.slice(2);
  if (cmd === 'search' && a) return search(a, Number(b ?? 10));
  if (cmd === 'meta' && a) return meta(a);
  if (cmd === 'download' && a && b) return download(a, b, c ?? 'orig');
  if (cmd === 'url' && a && b && c && process.argv[6]) return fromUrl(a, b, c, process.argv[6]);
  if (cmd === 'page' && a) return page(a);
  throw new Error('usage: search "<query>" [n] | meta <nasa_id> | download <nasa_id> <nts-id> [orig|large]');
}

main().catch((e: unknown) => {
  console.error(`ERROR: ${(e as Error).message}`);
  process.exitCode = 1;
});
