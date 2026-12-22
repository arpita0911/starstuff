// Object URL for a stored (or freshly downloaded and verified) photo; revoked on unmount.
import { useEffect, useRef, useState } from 'react';
import type { PlayImage } from '@domain/types.ts';
import { getMedia } from '@/lib/db.ts';
import { emit } from '@/lib/events.ts';
import { ensureImage } from '@/lib/media.ts';
import { useApp } from './useApp.ts';

export type MediaState = { status: 'loading' | 'ready' | 'needs_connection' | 'error'; url: string | null };

export function useMedia(image: PlayImage | null): MediaState & { retry: () => void } {
  const { online } = useApp();
  const [state, setState] = useState<MediaState>({ status: 'loading', url: null });
  const [attempt, setAttempt] = useState(0);
  const imageRef = useRef(image);
  imageRef.current = image;
  const path = image?.path ?? null;
  const sha = image?.sha256 ?? null;

  useEffect(() => {
    const image = imageRef.current;
    if (!image || !path) return;
    let url: string | null = null;
    let cancelled = false;
    const controller = new AbortController();
    setState({ status: 'loading', url: null });
    void (async () => {
      try {
        const stored = await getMedia(image.path);
        let blob = stored && stored.sha256 === image.sha256 ? stored.blob : null;
        if (!blob) {
          if (!online) {
            if (!cancelled) setState({ status: 'needs_connection', url: null });
            return;
          }
          blob = await ensureImage(image, controller.signal);
          emit('offline');
        }
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setState({ status: 'ready', url });
      } catch {
        if (!cancelled) setState({ status: navigator.onLine === false ? 'needs_connection' : 'error', url: null });
      }
    })();
    return () => {
      cancelled = true;
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [path, sha, online, attempt]);

  return { ...state, retry: () => setAttempt((n) => n + 1) };
}
