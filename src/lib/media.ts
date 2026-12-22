// Real astronomy photos for Name That Space. Only same-origin `/astro/` WebP files listed in an
// assignment are fetched; each download is checked (MIME, size, SHA-256, decodability) before it
// is stored as a Blob in IndexedDB, so a misconfigured host that answers with HTML can never be
// shown as a photo. Images are never substituted with stand-ins. Spec: P2.4 (offline.ts/media).
import type { PlayImage } from '@domain/types.ts';
import { getMedia, putMedia } from './db.ts';

const PATH_RE = /^\/astro\/nts-\d{4,}-[0-9a-f]{8}\.webp$/;
const MAX_BYTES = 4 * 1024 * 1024;

export class MediaError extends Error {
  readonly reason: 'invalid_path' | 'network' | 'not_found' | 'bad_type' | 'bad_size' | 'bad_hash' | 'undecodable';
  constructor(reason: MediaError['reason'], message: string) {
    super(message);
    this.name = 'MediaError';
    this.reason = reason;
  }
}

export const isValidMediaPath = (path: string): boolean => PATH_RE.test(path);

async function sha256Hex(blob: Blob): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function canDecode(blob: Blob): Promise<boolean> {
  if (typeof createImageBitmap !== 'function') return true;
  try {
    const bitmap = await createImageBitmap(blob);
    bitmap.close();
    return true;
  } catch {
    return false;
  }
}

/** Downloads and verifies one image (no storage). */
export async function downloadImage(image: Pick<PlayImage, 'path' | 'sha256' | 'bytes'>, signal?: AbortSignal): Promise<Blob> {
  if (!isValidMediaPath(image.path)) throw new MediaError('invalid_path', 'unexpected image path');
  let res: Response;
  try {
    res = await fetch(new URL(image.path, window.location.origin), { signal, credentials: 'omit', cache: 'no-cache' });
  } catch {
    throw new MediaError('network', 'could not download the photo');
  }
  if (res.status === 404) throw new MediaError('not_found', 'photo not found');
  if (!res.ok) throw new MediaError('network', `photo download failed (${res.status})`);
  const type = (res.headers.get('content-type') ?? '').split(';')[0]!.trim().toLowerCase();
  if (type !== 'image/webp') throw new MediaError('bad_type', 'the server did not return a WebP image');
  const blob = await res.blob();
  if (blob.size > MAX_BYTES || blob.size !== image.bytes) throw new MediaError('bad_size', 'photo size does not match');
  if ((await sha256Hex(blob)) !== image.sha256) throw new MediaError('bad_hash', 'photo checksum does not match');
  if (!(await canDecode(blob))) throw new MediaError('undecodable', 'photo could not be decoded');
  return blob.type === 'image/webp' ? blob : new Blob([blob], { type: 'image/webp' });
}

/** Returns the stored blob, downloading and verifying it first when missing (needs network). */
export async function ensureImage(image: Pick<PlayImage, 'path' | 'sha256' | 'bytes'>, signal?: AbortSignal): Promise<Blob> {
  const stored = await getMedia(image.path);
  if (stored && stored.sha256 === image.sha256) return stored.blob;
  const blob = await downloadImage(image, signal);
  await putMedia({ path: image.path, blob, sha256: image.sha256, bytes: image.bytes, lastAccess: new Date().toISOString() });
  return blob;
}

/** True when the image is already stored locally. */
export async function hasImage(image: Pick<PlayImage, 'path' | 'sha256'>): Promise<boolean> {
  const stored = await getMedia(image.path);
  return !!stored && stored.sha256 === image.sha256;
}

/** Runs tasks with at most `limit` in flight. */
export async function runLimited<T>(items: readonly T[], limit: number, task: (item: T) => Promise<void>): Promise<void> {
  let next = 0;
  const worker = async (): Promise<void> => {
    while (next < items.length) {
      const item = items[next++]!;
      await task(item);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}
