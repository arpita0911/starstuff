// Name That Space media verification shared by check-media and validate-content.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import type { ContentRecord, NameThatSpace } from '../../supabase/functions/_shared/domain/types.ts';
import { ROOT, readJson, sha256 } from './content.ts';
import type { Finding } from './validate.ts';

export const MAX_IMAGE_BYTES = 1024 * 1024;
export const MAX_LONG_EDGE = 1200;

type CreditEntry = {
  id: string;
  path: string;
  credit: string;
  sourcePage: string;
  license: string;
  licenseUrl: string;
  modifications: string;
};

export function publicPath(webPath: string): string {
  return join(ROOT, 'public', ...webPath.split('/').filter(Boolean));
}

export async function mediaFindings(records: ContentRecord[]): Promise<Finding[]> {
  const out: Finding[] = [];
  const nts = records.filter((r): r is NameThatSpace => r.gameId === 'name_that_space');
  const creditsFile = join(ROOT, 'content', 'licenses', 'media-credits.json');
  const credits = existsSync(creditsFile) ? readJson<CreditEntry[]>(creditsFile) : [];
  const byId = new Map(credits.map((c) => [c.id, c]));
  const hashes = new Map<string, string>();
  for (const r of nts) {
    const img = r.image;
    const file = publicPath(img.path);
    if (!img.path.startsWith(`/astro/${r.id}-`)) out.push({ level: 'error', id: r.id, message: 'image path must start with /astro/<id>-' });
    if (!existsSync(file)) {
      out.push({ level: 'error', id: r.id, message: `missing media file ${img.path}` });
      continue;
    }
    const bytes = readFileSync(file);
    const hash = sha256(bytes);
    if (hash !== img.sha256) out.push({ level: 'error', id: r.id, message: 'sha256 mismatch' });
    if (!img.path.endsWith(`-${hash.slice(0, 8)}.webp`)) out.push({ level: 'error', id: r.id, message: 'path hash prefix does not match file' });
    if (bytes.length !== img.bytes) out.push({ level: 'error', id: r.id, message: `byte size ${bytes.length} != ${img.bytes}` });
    if (bytes.length > MAX_IMAGE_BYTES) out.push({ level: 'error', id: r.id, message: 'image exceeds 1 MiB' });
    const prev = hashes.get(hash);
    if (prev) out.push({ level: 'error', id: r.id, message: `same image bytes as ${prev}` });
    hashes.set(hash, r.id);
    try {
      const meta = await sharp(bytes).metadata();
      if (meta.format !== 'webp') out.push({ level: 'error', id: r.id, message: `format ${meta.format} is not webp` });
      if (meta.width !== img.width || meta.height !== img.height) {
        out.push({ level: 'error', id: r.id, message: `dimensions ${meta.width}x${meta.height} != ${img.width}x${img.height}` });
      }
      if (Math.max(meta.width ?? 0, meta.height ?? 0) > MAX_LONG_EDGE) out.push({ level: 'error', id: r.id, message: 'long edge exceeds 1200px' });
      if (meta.exif) out.push({ level: 'error', id: r.id, message: 'EXIF metadata must be stripped' });
      await sharp(bytes).stats();
    } catch (e) {
      out.push({ level: 'error', id: r.id, message: `image does not decode: ${(e as Error).message}` });
    }
    const c = byId.get(r.id);
    if (!c) out.push({ level: 'error', id: r.id, message: 'missing media-credits.json entry' });
    else {
      for (const k of ['path', 'credit', 'sourcePage', 'license', 'licenseUrl', 'modifications'] as const) {
        if (c[k] !== img[k]) out.push({ level: 'error', id: r.id, message: `media-credits ${k} differs from record` });
      }
    }
  }
  return out;
}
