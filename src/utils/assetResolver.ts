import { useEffect, useMemo, useState } from 'react';

const BASE_URL = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');

export function resolvePublicAsset(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  return `${BASE_URL}${clean}`;
}

export const PUBLIC_ASSETS = {
  images: {
    uiTrain167: 'ui_train_167.png',
  },
  audio: {
    bgmOldMountainLine: 'bgm_old_mountain_line.mp3',
    sfxBtnClick: 'sfx_btn_click.mp3',
    sfxBtnLocked: 'sfx_btn_locked.mp3',
    sfxTicketDispense: 'sfx_ticket_dispense.mp3',
    sfxDaterStamp: 'sfx_dater_stamp.mp3',
    sfxBlockBell: 'sfx_block_bell.mp3',
    sfxTrainWhistle: 'sfx_train_whistle.mp3',
  },
} as const;

export function buildImageCandidates(
  preferredFile?: string,
  fallbackSrc?: string
): string[] {
  const candidates: string[] = [];

  if (preferredFile) {
    if (
      /^(https?:|data:|blob:)/.test(preferredFile) ||
      preferredFile.includes('/assets/')
    ) {
      candidates.push(preferredFile);
    } else {
      const normalized = preferredFile.replace(/^\/+/, '');
      const relPath = normalized.startsWith('images/')
        ? normalized
        : `images/${normalized}`;

      const match = relPath.match(/^(.*)\.(png|jpe?g|webp)$/i);
      if (match) {
        const stem = match[1];
        const ext = match[2].toLowerCase();
        const extOrder =
          ext === 'png'
            ? ['png', 'jpg', 'jpeg']
            : ext === 'jpg' || ext === 'jpeg'
              ? ['jpg', 'png', 'jpeg']
              : [ext, 'png', 'jpg', 'jpeg'];

        for (const e of extOrder) {
          const url = resolvePublicAsset(`${stem}.${e}`);
          if (!candidates.includes(url)) candidates.push(url);
        }
      } else {
        for (const e of ['png', 'jpg', 'jpeg']) {
          const url = resolvePublicAsset(`${relPath}.${e}`);
          if (!candidates.includes(url)) candidates.push(url);
        }
      }
    }
  }

  if (fallbackSrc && !candidates.includes(fallbackSrc)) {
    candidates.push(fallbackSrc);
  }

  return candidates;
}

const resolvedImageCache = new Map<string, string | null>();

function probeSingleImage(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

export function useResolvedImage(
  preferredFile?: string,
  fallbackSrc?: string
): { resolvedUrl: string | null; isChecking: boolean } {
  const candidates = useMemo(
    () => buildImageCandidates(preferredFile, fallbackSrc),
    [preferredFile, fallbackSrc]
  );
  const cacheKey = candidates.join('|');

  const [state, setState] = useState<{ resolvedUrl: string | null; isChecking: boolean }>(
    () => {
      if (!cacheKey) return { resolvedUrl: null, isChecking: false };
      if (resolvedImageCache.has(cacheKey)) {
        return { resolvedUrl: resolvedImageCache.get(cacheKey) ?? null, isChecking: false };
      }
      return { resolvedUrl: null, isChecking: true };
    }
  );

  useEffect(() => {
    if (!cacheKey) {
      setState({ resolvedUrl: null, isChecking: false });
      return;
    }

    if (resolvedImageCache.has(cacheKey)) {
      setState({
        resolvedUrl: resolvedImageCache.get(cacheKey) ?? null,
        isChecking: false,
      });
      return;
    }

    let cancelled = false;
    setState((prev) => (prev.isChecking ? prev : { ...prev, isChecking: true }));

    (async () => {
      for (const url of candidates) {
        if (cancelled) return;
        const ok = await probeSingleImage(url);
        if (cancelled) return;
        if (ok) {
          resolvedImageCache.set(cacheKey, url);
          setState({ resolvedUrl: url, isChecking: false });
          return;
        }
      }
      if (!cancelled) {
        resolvedImageCache.set(cacheKey, null);
        setState({ resolvedUrl: null, isChecking: false });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [cacheKey, candidates]);

  return state;
}