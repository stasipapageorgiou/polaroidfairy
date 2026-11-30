/** Reading and writing Polaroids on the phone. Plain TypeScript, no React. */
import { db as defaultDb, type FairyDB, type ImageRecord, type PolaroidRecord, type StoredBytes } from './db';
import {
  familiesFromSwatches,
  imagePath,
  normalizeCaption,
  thumbPath,
  type ColorFamily,
  type ColorSwatch,
  type MetadataSource,
  type Polaroid,
} from './model';

async function toBytes(blob: Blob): Promise<StoredBytes> {
  return { bytes: await blob.arrayBuffer(), type: blob.type || 'image/jpeg' };
}

/** Also reads images saved as Blobs by early milestone 1 builds. */
function toBlob(stored: StoredBytes | Blob): Blob {
  if (stored instanceof Blob) return stored;
  return new Blob([stored.bytes], { type: stored.type });
}

async function imageRecord(id: string, images: { image: Blob; thumb: Blob }): Promise<ImageRecord> {
  const [image, thumb] = await Promise.all([toBytes(images.image), toBytes(images.thumb)]);
  return { id, image, thumb };
}

/** Everything needed to put a deleted Polaroid back: its record and raw image bytes. */
export interface PolaroidSnapshot {
  record: PolaroidRecord;
  images?: ImageRecord;
}

export function toRecord(p: Polaroid): PolaroidRecord {
  return { ...p, colorFamilies: [...p.colorFamilies] };
}

export function fromRecord(r: PolaroidRecord): Polaroid {
  return { ...r, colorFamilies: new Set<ColorFamily>(r.colorFamilies) };
}

export interface NewPolaroidInput {
  id?: string;
  year: number;
  month?: number;
  day?: number;
  caption?: string;
  rawHandwriting?: string;
  metadataSource: MetadataSource;
  dominantColors: ColorSwatch[];
  addedAt?: Date;
  hangOffset?: number;
  syncState?: Polaroid['syncState'];
}

/** Builds a complete Polaroid with generated id, repo paths, timestamps, and hang seed. */
export function createPolaroid(input: NewPolaroidInput): Polaroid {
  const id = input.id ?? crypto.randomUUID();
  const now = input.addedAt ?? new Date();
  const p: Polaroid = {
    id,
    imageFile: imagePath(id),
    thumbFile: thumbPath(id),
    year: input.year,
    metadataSource: input.metadataSource,
    dominantColors: input.dominantColors,
    colorFamilies: familiesFromSwatches(input.dominantColors),
    addedAt: now,
    hangOffset: input.hangOffset ?? Math.random(),
    updatedAt: now,
    syncState: input.syncState ?? 'pending',
  };
  if (input.month != null) p.month = input.month;
  if (input.month != null && input.day != null) p.day = input.day;
  const caption = normalizeCaption(input.caption);
  if (caption) p.caption = caption;
  if (input.rawHandwriting) p.rawHandwriting = input.rawHandwriting;
  return p;
}

export class PolaroidRepository {
  constructor(private readonly db: FairyDB = defaultDb) {}

  /** Saves the record and both images together, so neither exists without the other. */
  async add(p: Polaroid, images: { image: Blob; thumb: Blob }): Promise<void> {
    // Read the bytes before the transaction: IndexedDB transactions close while awaiting other work.
    const stored = await imageRecord(p.id, images);
    await this.db.transaction('rw', this.db.polaroids, this.db.images, async () => {
      await this.db.polaroids.put(toRecord(p));
      await this.db.images.put(stored);
    });
  }

  async addMany(items: { polaroid: Polaroid; image: Blob; thumb: Blob }[]): Promise<void> {
    const stored = await Promise.all(items.map((i) => imageRecord(i.polaroid.id, i)));
    await this.db.transaction('rw', this.db.polaroids, this.db.images, async () => {
      await this.db.polaroids.bulkPut(items.map((i) => toRecord(i.polaroid)));
      await this.db.images.bulkPut(stored);
    });
  }

  async get(id: string): Promise<Polaroid | undefined> {
    const r = await this.db.polaroids.get(id);
    return r && fromRecord(r);
  }

  async list(): Promise<Polaroid[]> {
    return (await this.db.polaroids.toArray()).map(fromRecord);
  }

  async count(): Promise<number> {
    return this.db.polaroids.count();
  }

  async withColor(family: ColorFamily): Promise<Polaroid[]> {
    return (await this.db.polaroids.where('colorFamilies').equals(family).toArray()).map(fromRecord);
  }

  /** Changes details only. Sets updatedAt and marks the photo as waiting to upload. */
  async update(
    id: string,
    patch: Partial<Pick<Polaroid, 'year' | 'month' | 'day' | 'caption' | 'metadataSource'>>,
    now: Date = new Date(),
  ): Promise<Polaroid> {
    const current = await this.get(id);
    if (!current) throw new Error(`No Polaroid with id ${id}`);
    const next: Polaroid = { ...current, ...patch, updatedAt: now, syncState: 'pending' };
    if (next.month == null) {
      delete next.month;
      delete next.day;
    }
    if (next.day == null) delete next.day;
    const caption = normalizeCaption(next.caption);
    if (caption) next.caption = caption;
    else delete next.caption;
    await this.db.polaroids.put(toRecord(next));
    return next;
  }

  async getThumb(id: string): Promise<Blob | undefined> {
    const r = await this.db.images.get(id);
    return r && toBlob(r.thumb);
  }

  async getImage(id: string): Promise<Blob | undefined> {
    const r = await this.db.images.get(id);
    return r && toBlob(r.image);
  }

  /** A copy of a Polaroid's record and images, for Undo. */
  async snapshot(id: string): Promise<PolaroidSnapshot | undefined> {
    return this.db.transaction('r', this.db.polaroids, this.db.images, async () => {
      const record = await this.db.polaroids.get(id);
      if (!record) return undefined;
      const images = await this.db.images.get(id);
      return images ? { record, images } : { record };
    });
  }

  /** Puts a snapshot back exactly as it was. */
  async restore(snapshot: PolaroidSnapshot): Promise<void> {
    await this.db.transaction('rw', this.db.polaroids, this.db.images, async () => {
      await this.db.polaroids.put(snapshot.record);
      if (snapshot.images) await this.db.images.put(snapshot.images);
    });
  }

  /** Removes the record and its images. */
  async delete(id: string): Promise<void> {
    await this.db.transaction('rw', this.db.polaroids, this.db.images, async () => {
      await this.db.polaroids.delete(id);
      await this.db.images.delete(id);
    });
  }

  /** Clears every Polaroid on this phone. Settings are kept. */
  async clear(): Promise<void> {
    await this.db.transaction('rw', this.db.polaroids, this.db.images, async () => {
      await this.db.polaroids.clear();
      await this.db.images.clear();
    });
  }
}

export const polaroids = new PolaroidRepository();
