import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { Toast } from '../../design-system/Toast';
import { usePolaroids } from '../../hooks/usePolaroids';
import { deleteWithUndo, type PendingDelete } from '../../services/gallery/deleteWithUndo';
import { DEFAULT_SORT, sortPolaroids, type SortOption } from '../../services/gallery/sort';
import type { Polaroid } from '../../services/storage/model';
import { polaroids as repo } from '../../services/storage/repository';

interface GalleryState {
  /** Sorted Polaroids, or undefined while the phone's store is opening. */
  polaroids: Polaroid[] | undefined;
  /** Ids in the current order, used by Details to swipe. */
  orderedIds: string[];
  sort: SortOption;
  setSort: (sort: SortOption) => void;
  /** Deletes now and shows "Polaroid deleted · Undo" for 5 seconds. */
  deleteWithUndo: (id: string) => Promise<void>;
}

const GalleryContext = createContext<GalleryState | null>(null);

/** Gallery state for the session: sort choice (resets on relaunch), the ordered list, and Undo. */
export function GalleryProvider({ children }: { children: ReactNode }) {
  const all = usePolaroids();
  const [sort, setSort] = useState<SortOption>(DEFAULT_SORT);
  const sorted = useMemo(() => all && sortPolaroids(all, sort), [all, sort]);
  const orderedIds = useMemo(() => sorted?.map((p) => p.id) ?? [], [sorted]);

  const pending = useRef<PendingDelete | null>(null);
  const [toastKey, setToastKey] = useState<number | null>(null);

  const remove = useCallback(async (id: string) => {
    // Only one Undo at a time: a new delete makes the previous one final.
    pending.current?.finalize();
    const p = await deleteWithUndo(repo, id, {
      onFinal: () => {
        if (pending.current === p) {
          pending.current = null;
          setToastKey(null);
        }
      },
    });
    pending.current = p;
    setToastKey(Date.now());
  }, []);

  const undo = useCallback(async () => {
    const p = pending.current;
    pending.current = null;
    setToastKey(null);
    await p?.undo();
  }, []);

  const value = useMemo(
    () => ({ polaroids: sorted, orderedIds, sort, setSort, deleteWithUndo: remove }),
    [sorted, orderedIds, sort, remove],
  );

  return (
    <GalleryContext value={value}>
      {children}
      {toastKey != null ? <Toast key={toastKey} message="Polaroid deleted" actionLabel="Undo" onAction={undo} /> : null}
    </GalleryContext>
  );
}

export function useGallery(): GalleryState {
  const ctx = useContext(GalleryContext);
  if (!ctx) throw new Error('useGallery must be used inside GalleryProvider');
  return ctx;
}
