/** The photos before and after one in the current order, for swiping in Details. */
export function neighbors(ids: readonly string[], id: string): { prev?: string; next?: string } {
  const i = ids.indexOf(id);
  if (i < 0) return {};
  const out: { prev?: string; next?: string } = {};
  if (i > 0) out.prev = ids[i - 1]!;
  if (i < ids.length - 1) out.next = ids[i + 1]!;
  return out;
}
