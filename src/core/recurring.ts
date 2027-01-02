// SPDX-License-Identifier: Apache-2.0
import { calendarIso } from "./dates";
export interface RecurringInvoice {
  id: string; contact: string; description: string; amountMinor: bigint;
  taxCode?: string | undefined; intervalDays: number; nextDate: string;
}
const validIso = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? calendarIso(Number(m[1]), Number(m[2]), Number(m[3])) : null;
};
/** Longest accepted interval (about 100 years). A larger stored
 *  value is corrupt: Date arithmetic on it overflows to an invalid
 *  date and toISOString throws, or lands past year 9999 where the
 *  YYYY-MM-DD slice silently truncates. */
export const MAX_INTERVAL_DAYS = 36_525;
export const validInterval = (days: number) =>
  Number.isInteger(days) && days >= 1 && days <= MAX_INTERVAL_DAYS;
export const isDue = (r: RecurringInvoice, today: string) =>
  validIso(r.nextDate) !== null && validIso(today) !== null && r.nextDate <= today;
export function advance(r: RecurringInvoice): RecurringInvoice {
  // An impossible stored date (2027-02-31) must not roll into March;
  // a corrupt template stays put and catchUp generates nothing.
  if (!validIso(r.nextDate) || !validInterval(r.intervalDays)) return r;
  const d = new Date(`${r.nextDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + r.intervalDays);
  // Near year 9999 even a capped interval lands past the last
  // representable YYYY-MM-DD; stay put rather than truncating.
  if (Number.isNaN(d.getTime()) || d.getUTCFullYear() > 9999) return r;
  return { ...r, nextDate: d.toISOString().slice(0, 10) };
}
export function dueRecurring(list: RecurringInvoice[], today: string) {
  return list.filter((r) => isDue(r, today));
}

/** Upper bound on drafts from one generate run, so a daily template
 *  left for years cannot freeze the tab; the template stays due
 *  for the remainder and the next run continues the catch-up. */
export const MAX_CATCH_UP_DRAFTS = 366;

/** Every missed period up to today, oldest first, plus the template
 *  advanced past the last generated date. Generating only one draft
 *  and advancing one interval left a template that was months
 *  behind still due, silently dropping the missed invoices unless
 *  the user clicked once per period. A corrupt interval or date
 *  generates nothing rather than looping. */
export function catchUp(r: RecurringInvoice, today: string): {
  dates: string[]; next: RecurringInvoice;
} {
  if (!validInterval(r.intervalDays)
    || !validIso(r.nextDate) || !validIso(today) || r.nextDate > today) {
    return { dates: [], next: r };
  }
  const dates: string[] = [];
  let current = r;
  while (current.nextDate <= today && dates.length < MAX_CATCH_UP_DRAFTS) {
    dates.push(current.nextDate);
    const next = advance(current);
    // No progress (next date past year 9999): stop after this
    // draft instead of generating duplicates up to the cap.
    if (next.nextDate === current.nextDate) break;
    current = next;
  }
  return { dates, next: current };
}
