/** Loads the 30 sample Polaroids into the phone's local store (dev menu). */
import { createPolaroid, polaroids, type PolaroidRepository } from '../storage/repository';
import { drawSample } from './drawSample';
import { sampleSpecs } from './sampleSpecs';

export async function loadSamples(
  repo: PolaroidRepository = polaroids,
  onProgress?: (done: number, total: number) => void,
): Promise<number> {
  const specs = sampleSpecs();
  const items = [];
  for (const [i, spec] of specs.entries()) {
    const { image, thumb } = await drawSample(spec);
    const polaroid = createPolaroid({
      id: spec.id,
      year: spec.year,
      month: spec.month,
      day: spec.day,
      caption: spec.caption,
      rawHandwriting: spec.handwriting,
      metadataSource: 'manual',
      dominantColors: spec.swatches,
      addedAt: spec.addedAt,
      hangOffset: spec.hangOffset,
      // Synced, so no upload icons show before the Worker exists (milestone 6).
      syncState: 'synced',
    });
    items.push({ polaroid, image, thumb });
    onProgress?.(i + 1, specs.length);
  }
  // Fixed ids, so loading again replaces the samples instead of adding copies.
  await repo.addMany(items);
  return items.length;
}
