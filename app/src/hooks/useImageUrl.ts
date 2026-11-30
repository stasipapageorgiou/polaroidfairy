import { useEffect, useState } from 'react';
import { polaroids } from '../services/storage/repository';

/**
 * An object URL for a Polaroid's thumbnail or full image, released when no longer shown.
 * Pass enabled = false to wait (for example until the photo is near the screen).
 */
export function useImageUrl(id: string, kind: 'thumb' | 'image' = 'thumb', enabled = true): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!enabled) return;
    let objectUrl: string | undefined;
    let cancelled = false;
    (kind === 'thumb' ? polaroids.getThumb(id) : polaroids.getImage(id)).then((blob) => {
      if (cancelled || !blob) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setUrl(undefined);
    };
  }, [id, kind, enabled]);
  return url;
}
