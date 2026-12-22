// npm run content:prepare-media -- --pack initial-v1 --batch N --input content/incoming-media
// For one Name That Space draft batch: converts each permitted original (<input>/<id>.<ext>)
// to an optimized WebP (<=1200px long edge, metadata stripped, no cropping or generative edits),
// writes /public/astro/<id>-<sha8>.webp, fills mechanical image fields (path, width, height,
// sha256, bytes) and upserts media-credits.json + asset-ledger.jsonl. It never invents
// credits or rights: credit, sourcePage, license, licenseUrl, alt and revealedAlt must
// already be curated in the draft record.
import { existsSync, readFileSync, readdirSync, unlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import type { NameThatSpace } from '../supabase/functions/_shared/domain/types.ts';
import { ROOT, argString, batchFile, draftDir, parseArgs, parseBatch, readJson, sha256, writeAtomic, writeJsonAtomic } from './lib/content.ts';
import { MAX_IMAGE_BYTES, MAX_LONG_EDGE, publicPath } from './lib/media.ts';
import { packForBatch } from './lib/targets.ts';

const TARGET_MAX = 450 * 1024;
const EXTENSIONS = ['.jpg', '.jpeg', '.png', '.tif', '.tiff', '.webp'];

type CreditEntry = { id: string; path: string; credit: string; sourcePage: string; license: string; licenseUrl: string; modifications: string };

const TARGET_MIN = 150 * 1024;

/**
 * WebP encode at the highest quality that fits the 150-450 KB target band: start at 84 and step
 * down while over 450 KB; if the result is under 150 KB (dark or simple images), retry at
 * quality 92 and keep it when it stays within 450 KB. Never exceeds 1 MiB.
 */
async function encode(input: Buffer): Promise<{ data: Buffer; width: number; height: number; quality: number }> {
  const first = await encodeFrom(input, 84);
  if (first.data.length >= TARGET_MIN || first.quality !== 84) return first;
  const better = await encodeAt(input, 92);
  return better.data.length <= TARGET_MAX ? better : first;
}

async function encodeAt(input: Buffer, quality: number): Promise<{ data: Buffer; width: number; height: number; quality: number }> {
  const { data, info } = await sharp(input, { limitInputPixels: 400_000_000 })
    .rotate()
    .resize({ width: MAX_LONG_EDGE, height: MAX_LONG_EDGE, fit: 'inside', withoutEnlargement: true })
    .webp({ quality, effort: 6 })
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height, quality };
}

async function encodeFrom(input: Buffer, start: number): Promise<{ data: Buffer; width: number; height: number; quality: number }> {
  let quality = start;
  for (;;) {
    const { data, info } = await sharp(input, { limitInputPixels: 400_000_000 })
      .rotate()
      .resize({ width: MAX_LONG_EDGE, height: MAX_LONG_EDGE, fit: 'inside', withoutEnlargement: true })
      .webp({ quality, effort: 6 })
      .toBuffer({ resolveWithObject: true });
    if (data.length <= TARGET_MAX || quality <= 50) {
      if (data.length > MAX_IMAGE_BYTES) throw new Error('could not encode under 1 MiB');
      return { data, width: info.width, height: info.height, quality };
    }
    quality -= 6;
  }
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const pack = argString(args, 'pack');
  const batch = parseBatch(argString(args, 'batch'));
  const input = resolve(ROOT, argString(args, 'input') ?? 'content/incoming-media');
  if (!pack || batch === undefined) throw new Error('--pack and --batch are required');
  if (packForBatch('name_that_space', batch) !== pack) throw new Error(`name_that_space batch ${batch} is not declared in pack ${pack}`);
  const file = batchFile(pack, 'name_that_space', batch);
  if (!existsSync(file)) throw new Error(`Missing draft batch ${file}`);
  const records = readJson<NameThatSpace[]>(file);
  const creditsFile = join(ROOT, 'content', 'licenses', 'media-credits.json');
  const credits = existsSync(creditsFile) ? readJson<CreditEntry[]>(creditsFile) : [];
  const ledger = join(ROOT, 'content', 'evidence', 'asset-ledger.jsonl');
  // One ledger line per record id (re-running replaces the entry rather than appending duplicates).
  const ledgerLines = new Map<string, string>(
    (existsSync(ledger) ? readFileSync(ledger, 'utf8').split('\n').filter((l) => l.trim()) : []).map((l) => [(JSON.parse(l) as { id: string }).id, l]),
  );
  // Retrieval details recorded by scripts/research/nasa-images.ts (download URL, library id, retrieval time).
  const researchFile = join(draftDir(pack, 'name_that_space'), 'work', 'image-research.json');
  type Research = { ntsId: string; nasaId: string; detailsPage: string; downloadUrl: string; retrievedAt: string; title: string; metadataRights: string };
  const research = new Map((existsSync(researchFile) ? readJson<Research[]>(researchFile) : []).map((e) => [e.ntsId, e]));
  const inputs = existsSync(input) ? readdirSync(input) : [];

  for (const r of records) {
    const img = r.image;
    for (const k of ['credit', 'sourcePage', 'license', 'licenseUrl', 'alt', 'revealedAlt'] as const) {
      if (!img?.[k]) throw new Error(`${r.id}: image.${k} must be curated before media preparation`);
    }
    const original = inputs.find((f) => EXTENSIONS.some((e) => f.toLowerCase() === `${r.id}${e}`));
    if (!original) throw new Error(`${r.id}: no original found in ${input}`);
    const originalBytes = readFileSync(join(input, original));
    const { data, width, height, quality } = await encode(originalBytes);
    const hash = sha256(data);
    const path = `/astro/${r.id}-${hash.slice(0, 8)}.webp`;
    if (img.path && img.path !== path && existsSync(publicPath(img.path))) unlinkSync(publicPath(img.path));
    writeAtomic(publicPath(path), data);
    const meta = await sharp(originalBytes).metadata();
    img.path = path;
    img.width = width;
    img.height = height;
    img.sha256 = hash;
    img.bytes = data.length;
    img.modifications = `Resized from ${meta.width}x${meta.height} to ${width}x${height} and converted to WebP (quality ${quality}); metadata stripped; no cropping or content edits.`;
    const entry: CreditEntry = {
      id: r.id,
      path,
      credit: img.credit,
      sourcePage: img.sourcePage,
      license: img.license,
      licenseUrl: img.licenseUrl,
      modifications: img.modifications,
    };
    const i = credits.findIndex((c) => c.id === r.id);
    if (i >= 0) credits[i] = entry;
    else credits.push(entry);
    const rs = research.get(r.id);
    ledgerLines.set(
      r.id,
      JSON.stringify({
        id: r.id,
        recordedAt: new Date().toISOString(),
        subject: img.revealedAlt,
        answerLabel: r.answerLabel,
        nasaImageLibraryId: rs?.nasaId || null,
        officialPage: rs?.detailsPage ?? img.sourcePage,
        downloadUrl: rs?.downloadUrl ?? null,
        retrievedAt: rs?.retrievedAt ?? null,
        sourceTitle: rs?.title || null,
        metadataRights: rs?.metadataRights || null,
        originalFile: original,
        originalSha256: sha256(originalBytes),
        originalBytes: originalBytes.length,
        sourcePage: img.sourcePage,
        credit: img.credit,
        license: img.license,
        licenseUrl: img.licenseUrl,
        processedPath: path,
        processedSha256: hash,
        processedBytes: data.length,
        width,
        height,
        modifications: img.modifications,
      }),
    );
    console.log(`${r.id}: ${path} ${width}x${height} ${data.length} bytes`);
  }
  writeAtomic(ledger, `${[...ledgerLines.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, l]) => l).join('\n')}\n`);
  credits.sort((a, b) => a.id.localeCompare(b.id));
  writeJsonAtomic(creditsFile, credits);
  writeJsonAtomic(file, records);
  console.log(`Prepared ${records.length} images for name_that_space batch ${batch}. Re-run content:validate and content:media.`);
}

main().catch((e: unknown) => {
  console.error(`ERROR: ${(e as Error).message}`);
  process.exitCode = 1;
});
