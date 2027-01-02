// SPDX-License-Identifier: Apache-2.0
/** Render bound for user-data lists. Stored collections can hold
 *  100,000 records; rendering every row would freeze the panel.
 *  Lists show the first rows and state how many are hidden, so
 *  search/filter stays the way to reach the rest. Totals and
 *  exports always use the full collection, never the capped view. */
export const MAX_RENDERED_ROWS = 200;

export interface CappedList<T> {
  visible: T[];
  shown: number;
  total: number;
  hidden: number;
}

export function capList<T>(items: readonly T[], cap: number = MAX_RENDERED_ROWS): CappedList<T> {
  const limit = Number.isSafeInteger(cap) && cap > 0 ? cap : MAX_RENDERED_ROWS;
  const visible = items.length > limit ? items.slice(0, limit) : [...items];
  return { visible, shown: visible.length, total: items.length, hidden: items.length - visible.length };
}
