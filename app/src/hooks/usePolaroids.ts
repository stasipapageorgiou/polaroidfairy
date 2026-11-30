import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import { db } from '../services/storage/db';
import type { Polaroid } from '../services/storage/model';
import { fromRecord } from '../services/storage/repository';

/** Every Polaroid on the phone, kept up to date as the store changes. Undefined while loading. */
export function usePolaroids(): Polaroid[] | undefined {
  const [list, setList] = useState<Polaroid[]>();
  useEffect(() => {
    const sub = liveQuery(() => db.polaroids.toArray()).subscribe({
      next: (records) => setList(records.map(fromRecord)),
      error: () => setList([]),
    });
    return () => sub.unsubscribe();
  }, []);
  return list;
}
