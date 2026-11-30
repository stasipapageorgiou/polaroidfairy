// @vitest-environment node
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { FairyDB } from './db';
import { createPolaroid, PolaroidRepository } from './repository';

let db: FairyDB;
let repo: PolaroidRepository;

beforeEach(async () => {
  db = new FairyDB(`test-${crypto.randomUUID()}`);
  repo = new PolaroidRepository(db);
});

const blobs = () => ({
  image: new Blob(['full'], { type: 'image/jpeg' }),
  thumb: new Blob(['thumb'], { type: 'image/jpeg' }),
});

const sample = (over: Partial<Parameters<typeof createPolaroid>[0]> = {}) =>
  createPolaroid({
    year: 2024,
    month: 7,
    day: 14,
    caption: 'summer vacay',
    metadataSource: 'manual',
    dominantColors: [
      { hex: '#3366cc', share: 0.6, family: 'blue' },
      { hex: '#ee88aa', share: 0.3, family: 'pink' },
      { hex: '#cc2222', share: 0.05, family: 'red' },
    ],
    addedAt: new Date('2026-11-01T10:00:00Z'),
    ...over,
  });

describe('createPolaroid', () => {
  it('fills id, repo paths, families, timestamps, and a hang seed', () => {
    const p = sample();
    expect(p.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(p.imageFile).toBe(`photos/${p.id}.jpg`);
    expect(p.thumbFile).toBe(`thumbs/${p.id}.jpg`);
    expect([...p.colorFamilies].sort()).toEqual(['blue', 'pink']);
    expect(p.updatedAt).toEqual(p.addedAt);
    expect(p.hangOffset).toBeGreaterThanOrEqual(0);
    expect(p.hangOffset).toBeLessThan(1);
    expect(p.syncState).toBe('pending');
  });

  it('drops a day given without a month', () => {
    const p = sample({ month: undefined, day: 4 });
    expect(p.month).toBeUndefined();
    expect(p.day).toBeUndefined();
  });
});

describe('PolaroidRepository', () => {
  it('saves a Polaroid and reads it back the same, with its images', async () => {
    const p = sample();
    await repo.add(p, blobs());
    const back = await repo.get(p.id);
    expect(back).toEqual(p);
    expect(back!.colorFamilies).toBeInstanceOf(Set);
    expect(await (await repo.getThumb(p.id))!.text()).toBe('thumb');
    expect(await (await repo.getImage(p.id))!.text()).toBe('full');
  });

  it('still reads images saved as Blobs by early builds', async () => {
    const p = sample();
    await repo.add(p, blobs());
    await db.images.put({ id: p.id, ...blobs() } as never);
    expect(await (await repo.getThumb(p.id))!.text()).toBe('thumb');
  });

  it('finds photos by color family through the multi-entry index', async () => {
    const blue = sample();
    const green = sample({ dominantColors: [{ hex: '#22aa44', share: 1, family: 'green' }] });
    await repo.addMany([
      { polaroid: blue, ...blobs() },
      { polaroid: green, ...blobs() },
    ]);
    expect((await repo.withColor('pink')).map((p) => p.id)).toEqual([blue.id]);
    expect((await repo.withColor('green')).map((p) => p.id)).toEqual([green.id]);
    expect(await repo.count()).toBe(2);
  });

  it('sets updatedAt and pending on edit, and clears day when month is removed', async () => {
    const p = sample({ syncState: 'synced' });
    await repo.add(p, blobs());
    const later = new Date('2026-11-29T12:00:00Z');
    const edited = await repo.update(p.id, { month: undefined, caption: '  beach  ', metadataSource: 'edited' }, later);
    expect(edited.updatedAt).toEqual(later);
    expect(edited.syncState).toBe('pending');
    expect(edited.month).toBeUndefined();
    expect(edited.day).toBeUndefined();
    expect(edited.caption).toBe('beach');
    expect(await repo.get(p.id)).toEqual(edited);
  });

  it('removes the record and both images on delete', async () => {
    const p = sample();
    await repo.add(p, blobs());
    await repo.delete(p.id);
    expect(await repo.get(p.id)).toBeUndefined();
    expect(await db.images.get(p.id)).toBeUndefined();
  });

  it('keeps settings when clearing photos', async () => {
    await repo.add(sample(), blobs());
    await db.settings.put({ key: 'autoCapture', value: false });
    await repo.clear();
    expect(await repo.count()).toBe(0);
    expect((await db.settings.get('autoCapture'))?.value).toBe(false);
  });
});
