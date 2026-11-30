/**
 * Delete with a 5-second Undo (SPEC.md › Interaction and feedback).
 * The photo leaves the phone at once; a copy is kept in memory until the window closes.
 */
import type { PolaroidRepository, PolaroidSnapshot } from '../storage/repository';

export const UNDO_WINDOW_MS = 5000;

export interface PendingDelete {
  id: string;
  /** Puts the photo back exactly as it was. Does nothing once the window has closed. */
  undo(): Promise<boolean>;
  /** Ends the window now (for example when another delete starts). */
  finalize(): void;
}

export async function deleteWithUndo(
  repo: PolaroidRepository,
  id: string,
  options: { windowMs?: number; onFinal?: (snapshot: PolaroidSnapshot) => void } = {},
): Promise<PendingDelete> {
  const snapshot = await repo.snapshot(id);
  if (!snapshot) throw new Error(`No Polaroid with id ${id}`);
  await repo.delete(id);

  let open = true;
  const close = () => {
    if (!open) return;
    open = false;
    clearTimeout(timer);
    // Milestone 6 removes the three repo files here.
    options.onFinal?.(snapshot);
  };
  const timer = setTimeout(close, options.windowMs ?? UNDO_WINDOW_MS);

  return {
    id,
    async undo() {
      if (!open) return false;
      open = false;
      clearTimeout(timer);
      await repo.restore(snapshot);
      return true;
    },
    finalize: close,
  };
}
