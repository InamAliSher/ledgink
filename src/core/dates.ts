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

/** Local calendar today as ISO date; toISOString is UTC and can be a day off. */
export function todayIso(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
/** Locale-formatted count/quantity for display (grouping and decimal
 *  separator follow the interface language). Identifiers such as entry
 *  sequence numbers and document numbers are not counts and stay raw. */
export function formatNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(intlLocale(locale as Locale)).format(value);
}
/** Localised month/year for a YYYY-MM period: Jan 2027. */
export function formatMonth(isoMonth: string, locale: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(isoMonth);
  if (!m) return isoMonth;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, 1));
  return new Intl.DateTimeFormat(intlLocale(locale as Locale), {
    month: "short", year: "numeric", timeZone: "UTC",
  }).format(d);
}
export function currentMonthIso(now = new Date()): string { return todayIso(now).slice(0, 7); }
