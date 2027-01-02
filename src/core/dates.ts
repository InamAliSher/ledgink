// SPDX-License-Identifier: Apache-2.0
import { dateTimeFormat, listFormat, numberFormat } from "./intl-cache";
import { intlLocale, type Locale } from "../i18n/catalog";

/** Bounds for native date/month inputs: real book dates only, so a
 *  stray five-digit year cannot enter a period or report range.
 *  Stored historical dates outside these bounds still display and
 *  export; the bound only limits what the picker accepts. */
export const MIN_INPUT_DATE = "1900-01-01";
export const MAX_INPUT_DATE = "9999-12-31";
export const MIN_INPUT_MONTH = "1900-01";
export const MAX_INPUT_MONTH = "9999-12";

/** UTC date for a 4-digit year. Date.UTC with a year below 100 maps years
 *  0-99 onto 1900-1999, so a stored 0099-01-15 would display as
 *  1999; build in a leap year and set the full year instead. */
function utcDate(year: number, month: number, day: number): Date {
  const d = new Date(Date.UTC(2000, month - 1, day));
  d.setUTCFullYear(year);
  return d;
}

/** One display format for ISO dates everywhere: 31 Dec 2026. */
export function formatDate(iso: string, locale: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(iso);
  // A stored impossible date (2027-02-31) must not roll over into
  // March on screen; it passes through unchanged so the bad value
  // stays visible instead of becoming a different real date.
  if (!m || !calendarIso(Number(m[1]), Number(m[2]), Number(m[3]))) return iso;
  const d = utcDate(Number(m[1]), Number(m[2]), Number(m[3]));
  return dateTimeFormat(intlLocale(locale as Locale), {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  }).format(d);
}

/** ISO date only when year/month/day is a real calendar date:
 *  2027-02-31 and 31/04/2027 are rejected, never rolled over. */
export function calendarIso(year: number, month: number, day: number): string | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
  const d = utcDate(year, month, day);
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${String(year).padStart(4, "0")}-${pad(month)}-${pad(day)}`;
}

/** Whole days from one stored ISO date to another (to - from), or
 *  null when either is not a real calendar date. Stored-date
 *  arithmetic must never go through Date.parse, which rolls
 *  2027-02-31 into March and yields NaN for other bad values. */
export function dayDiff(fromIso: string, toIso: string): number | null {
  const parse = (iso: string): number | null => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!m || !calendarIso(Number(m[1]), Number(m[2]), Number(m[3]))) return null;
    const d = utcDate(Number(m[1]), Number(m[2]), Number(m[3]));
    return d.getTime();
  };
  const from = parse(fromIso), to = parse(toIso);
  if (from === null || to === null) return null;
  return Math.round((to - from) / 86400000);
}

/** Local calendar today as ISO date; toISOString is UTC and can be a day off. */
export function todayIso(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${String(now.getFullYear()).padStart(4, "0")}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
/** Locale-formatted count/quantity for display (grouping and decimal
 *  separator follow the interface language). Identifiers such as entry
 *  sequence numbers and document numbers are not counts and stay raw. */
export function formatNumber(value: number, locale: string): string {
  return numberFormat(intlLocale(locale as Locale)).format(value);
}
/** Localised month/year for a YYYY-MM period: Jan 2027. */
export function formatMonth(isoMonth: string, locale: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(isoMonth);
  if (!m || Number(m[2]) < 1 || Number(m[2]) > 12) return isoMonth;
  const d = utcDate(Number(m[1]), Number(m[2]), 1);
  return dateTimeFormat(intlLocale(locale as Locale), {
    month: "short", year: "numeric", timeZone: "UTC",
  }).format(d);
}
export function currentMonthIso(now = new Date()): string { return todayIso(now).slice(0, 7); }

/** Localised local timestamp for a stored UTC instant: date and
 *  time in the reader's own timezone and language. Stored instants
 *  stay UTC ISO; only the display converts. Invalid input passes
 *  through unchanged rather than rendering "Invalid Date". */
export function formatTimestamp(iso: string | number, locale: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return dateTimeFormat(intlLocale(locale as Locale), {
    day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit",
  }).format(d);
}
/** Localised local time-of-day for a stored UTC instant. */
export function formatTime(iso: string | number, locale: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return dateTimeFormat(intlLocale(locale as Locale), {
    hour: "numeric", minute: "2-digit",
  }).format(d);
}
/** Locale percent for a value already expressed in percent units
 *  (12 means 12%): sign placement, spacing and digits follow the
 *  interface language via Intl percent style. */
export function formatPercent(percent: number, locale: string, maximumFractionDigits = 1): string {
  return numberFormat(intlLocale(locale as Locale), {
    style: "percent", maximumFractionDigits,
  }).format(percent / 100);
}
/** Locale list joining (conjunction "A, B and C", unit "A, B, C")
 *  so display lists use each language's own separator and final
 *  conjunction instead of a hardcoded comma join. */
/** Locale unit formatting (Intl unit style): hours, years, months,
 *  kilobytes and megabytes carry each language's own unit name,
 *  plural form, digits and decimal separator instead of a hardcoded
 *  Latin suffix such as "h", "y" or "KB". */
export type DisplayUnit = "hour" | "year" | "month" | "week" | "day" | "kilobyte" | "megabyte";
export function formatUnit(value: number, unit: DisplayUnit, locale: string, unitDisplay: "short" | "long" = "short"): string {
  return numberFormat(intlLocale(locale as Locale), {
    style: "unit", unit, unitDisplay,
  }).format(value);
}
/** Locale-digit numeric range for aged buckets: 1–30 with each
 *  language's own digits (Arabic-Indic in ar-AE) and an en dash. */
export function formatRange(from: number, to: number, locale: string): string {
  return `${formatNumber(from, locale)}\u2013${formatNumber(to, locale)}`;
}
export function formatList(items: readonly string[], locale: string, type: "conjunction" | "disjunction" | "unit" = "conjunction"): string {
  return listFormat(intlLocale(locale as Locale), { style: "long", type }).format(items);
}
