/** The phone's local copy, in IndexedDB through Dexie. */
import { Dexie, type Table } from 'dexie';
import type { ColorFamily, Polaroid } from './model';

/** How a Polaroid is stored: IndexedDB has no Set, so colorFamilies is an array (multi-entry index). */
export type PolaroidRecord = Omit<Polaroid, 'colorFamilies'> & { colorFamilies: ColorFamily[] };

/** An image's bytes and type. Stored as bytes, not a Blob: WebKit can refuse Blobs in IndexedDB (private browsing). */
export interface StoredBytes {
  bytes: ArrayBuffer;
  type: string;
}

export interface ImageRecord {
  id: string;
  image: StoredBytes;
  thumb: StoredBytes;
}

export interface SettingRecord {
  key: string;
  value: unknown;
}

export class FairyDB extends Dexie {
  polaroids!: Table<PolaroidRecord, string>;
  images!: Table<ImageRecord, string>;
  settings!: Table<SettingRecord, string>;

  constructor(name = 'polaroid-fairy') {
    super(name);
    this.version(1).stores({
      polaroids: 'id, year, addedAt, updatedAt, syncState, *colorFamilies',
      images: 'id',
      settings: 'key',
    });
  }
}

export const db = new FairyDB();
