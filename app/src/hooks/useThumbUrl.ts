import { useEffect, useState } from 'react';
import { polaroids } from '../services/storage/repository';

/** An object URL for a Polaroid's thumbnail, released when no longer shown. */
export function useThumbUrl(id: string, kind: 'thumb' | 'image' = 'thumb'): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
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
    };
  }, [id, kind]);
  return url;
}
