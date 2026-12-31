// SPDX-License-Identifier: Apache-2.0
import { intlLocale, type Locale } from "../i18n/catalog";
/** One display format for ISO dates everywhere: 31 Dec 2026. */
export function formatDate(iso: string, locale: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return new Intl.DateTimeFormat(intlLocale(locale as Locale), {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  }).format(d);
}
