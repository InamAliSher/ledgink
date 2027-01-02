// SPDX-License-Identifier: Apache-2.0
/** Cached Intl formatters: constructing DateTimeFormat /
 *  NumberFormat / ListFormat per rendered row is the expensive
 *  part of locale formatting. Formatters are immutable and safe
 *  to reuse; the cache is keyed by locale + options and bounded
 *  so a corrupt locale string cannot grow it without limit. */
const MAX_FORMATTERS = 256;
const cache = new Map<string, unknown>();

function cached<T>(kind: string, locale: string, options: object | undefined, make: () => T): T {
  const key = `${kind}|${locale}|${options ? JSON.stringify(options) : ""}`;
  const hit = cache.get(key) as T | undefined;
  if (hit) return hit;
  const made = make();
  if (cache.size >= MAX_FORMATTERS) cache.clear();
  cache.set(key, made);
  return made;
}

export const dateTimeFormat = (locale: string, options?: Intl.DateTimeFormatOptions) =>
  cached("dt", locale, options, () => new Intl.DateTimeFormat(locale, options));
export const numberFormat = (locale: string, options?: Intl.NumberFormatOptions) =>
  cached("nf", locale, options, () => new Intl.NumberFormat(locale, options));
export const listFormat = (locale: string, options?: Intl.ListFormatOptions) =>
  cached("lf", locale, options, () => new Intl.ListFormat(locale, options));
