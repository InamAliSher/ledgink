// SPDX-License-Identifier: Apache-2.0
/** Render bound for user-data lists. Stored collections can hold
 *  100,000 records; rendering every row would freeze the panel.
 *  Lists show the first rows and state how many are hidden, so
 *  search/filter stays the way to reach the rest. Totals and
 *  exports always use the full collection, never the capped view. */
export const MAX_RENDERED_ROWS = 200;
import { includesFolded } from "./text-fold";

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

/** Stable React keys from row identity, never the render index:
 *  removing or reordering a row must not shift another row's DOM
 *  state onto it. Exact-duplicate identities (indistinguishable
 *  rows) get an occurrence suffix so keys stay unique. */
function stableKeys<T>(items: readonly T[], identity: (item: T) => string): string[] {
  const seen = new Map<string, number>();
  return items.map((item) => {
    const base = identity(item);
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return count === 1 ? base : `${base}#${count}`;
  });
}

/** Pair each row with its stable key for rendering. */
export function keyed<T>(items: readonly T[], identity: (item: T) => string): { item: T; key: string }[] {
  const keys = stableKeys(items, identity);
  return items.map((item, i) => ({ item, key: keys[i]! }));
}

/** Append one editable row without passing the render bound.
 *  At the cap the list is returned unchanged, so rapid clicks cannot
 *  grow an editable list past what the panel can render. */
export function appendRow<T>(rows: readonly T[], row: T, cap: number = MAX_RENDERED_ROWS): T[] {
  const limit = Number.isSafeInteger(cap) && cap > 0 ? cap : MAX_RENDERED_ROWS;
  return rows.length >= limit ? [...rows] : [...rows, row];
}

export interface SelectOption { value: string; label: string }

/** Bounded select/datalist options that stay reachable: folded
 *  search narrows the full set before the render cap, and the
 *  selected option is always present even when it sorts or
 *  filters beyond the cap. */
export function boundedOptions(
  options: readonly SelectOption[], selected: string, query = "", cap: number = MAX_RENDERED_ROWS,
): CappedList<SelectOption> & { matched: number } {
  const limit = Number.isSafeInteger(cap) && cap > 0 ? cap : MAX_RENDERED_ROWS;
  const seen = new Set<string>();
  const unique = options.filter((o) => !seen.has(o.value) && seen.add(o.value));
  const matchedOptions = unique.filter((o) => includesFolded(`${o.label} ${o.value}`, query));
  const visible = matchedOptions.slice(0, limit);
  const chosen = unique.find((o) => o.value === selected);
  if (chosen && !visible.some((o) => o.value === selected)) {
    if (visible.length >= limit) visible[visible.length - 1] = chosen;
    else visible.push(chosen);
  }
  return { visible, shown: visible.length, total: matchedOptions.length,
    hidden: Math.max(0, matchedOptions.length - visible.length), matched: matchedOptions.length };
}

/** Datalist suggestions follow the typed text, so every stored
 *  name remains reachable by typing, never only the first rows. */
export function boundedSuggestions(
  values: readonly string[], typed: string, cap: number = MAX_RENDERED_ROWS,
): CappedList<string> {
  const options = boundedOptions(values.map((v) => ({ value: v, label: v })), typed, typed, cap);
  return { visible: options.visible.map((o) => o.value), shown: options.shown,
    total: options.total, hidden: options.hidden };
}

/** Focus-following render window for an editable grid. The window
 *  is page-aligned so arrowing inside a page never re-renders the
 *  rows around the cursor; crossing a page edge (or Page Up/Down)
 *  moves the whole window. The focused row is always visible, and
 *  totals/validation still run over the full collection. */
export interface WindowedList<T> extends CappedList<T> { start: number }
export function windowList<T>(items: readonly T[], focusIndex: number, cap: number = MAX_RENDERED_ROWS): WindowedList<T> {
  const limit = Number.isSafeInteger(cap) && cap > 0 ? cap : MAX_RENDERED_ROWS;
  const focus = Number.isSafeInteger(focusIndex) ? Math.max(0, Math.min(focusIndex, Math.max(0, items.length - 1))) : 0;
  const start = items.length <= limit ? 0 : Math.floor(focus / limit) * limit;
  const visible = items.slice(start, start + limit);
  return { visible, start, shown: visible.length, total: items.length, hidden: items.length - visible.length };
}
