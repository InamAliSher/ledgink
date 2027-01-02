// SPDX-License-Identifier: Apache-2.0
// Locale-aware name ordering for core display lists (report lines,
// project totals, low-stock SKUs, matched words). Core takes the
// interface locale as a plain string so it never imports the i18n
// catalog; without one it falls back to the host locale, which is
// what unit tests and exports use. Stored values are never rewritten.
const collators = new Map<string, Intl.Collator>();
export function compareNames(locale?: string): (a: string, b: string) => number {
  const key = locale ?? "";
  let collator = collators.get(key);
  if (!collator) {
    collator = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
    collators.set(key, collator);
  }
  return (a, b) => collator.compare(a, b);
}
