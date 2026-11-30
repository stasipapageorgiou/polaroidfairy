// @vitest-environment node
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FairyDB } from '../storage/db';
import { createPolaroid, PolaroidRepository } from '../storage/repository';
import { deleteWithUndo, UNDO_WINDOW_MS } from './deleteWithUndo';

let repo: PolaroidRepository;
const polaroid = createPolaroid({
  year: 2024,
  month: 7,
  day: 14,
  caption: 'summer vacay',
  metadataSource: 'manual',
  dominantColors: [{ hex: '#3366cc', share: 1, family: 'blue' }],
  syncState: 'synced',
});

beforeEach(async () => {
  repo = new PolaroidRepository(new FairyDB(`test-${crypto.randomUUID()}`));
  await repo.add(polaroid, { image: new Blob(['full']), thumb: new Blob(['thumb']) });
});

afterEach(() => vi.useRealTimers());

describe('deleteWithUndo', () => {
  it('removes the photo from the phone at once', async () => {
    await deleteWithUndo(repo, polaroid.id);
    expect(await repo.get(polaroid.id)).toBeUndefined();
  });

  it('Undo puts it back exactly as it was, images included', async () => {
    const pending = await deleteWithUndo(repo, polaroid.id);
    expect(await pending.undo()).toBe(true);
    expect(await repo.get(polaroid.id)).toEqual(polaroid);
    expect(await (await repo.getThumb(polaroid.id))!.text()).toBe('thumb');
  });

  it('becomes final after 5 seconds, and Undo then does nothing', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const onFinal = vi.fn();
    const pending = await deleteWithUndo(repo, polaroid.id, { onFinal });
    vi.advanceTimersByTime(UNDO_WINDOW_MS - 1);
    expect(onFinal).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onFinal).toHaveBeenCalledOnce();
    expect(onFinal.mock.calls[0]![0].record.id).toBe(polaroid.id);
    expect(await pending.undo()).toBe(false);
    expect(await repo.get(polaroid.id)).toBeUndefined();
  });

  it('does not finalize after an Undo', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const onFinal = vi.fn();
    const pending = await deleteWithUndo(repo, polaroid.id, { onFinal });
    await pending.undo();
    vi.advanceTimersByTime(UNDO_WINDOW_MS * 2);
    expect(onFinal).not.toHaveBeenCalled();
  });
});
