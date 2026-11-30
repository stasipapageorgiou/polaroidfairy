/** Reading and writing Polaroids on the phone. Plain TypeScript, no React. */
import { db as defaultDb, type FairyDB, type PolaroidRecord } from './db';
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
    await this.db.transaction('rw', this.db.polaroids, this.db.images, async () => {
      await this.db.polaroids.put(toRecord(p));
      await this.db.images.put({ id: p.id, ...images });
    });
  }

  async addMany(items: { polaroid: Polaroid; image: Blob; thumb: Blob }[]): Promise<void> {
    await this.db.transaction('rw', this.db.polaroids, this.db.images, async () => {
      await this.db.polaroids.bulkPut(items.map((i) => toRecord(i.polaroid)));
      await this.db.images.bulkPut(items.map((i) => ({ id: i.polaroid.id, image: i.image, thumb: i.thumb })));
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
    return (await this.db.images.get(id))?.thumb;
  }

  async getImage(id: string): Promise<Blob | undefined> {
    return (await this.db.images.get(id))?.image;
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
