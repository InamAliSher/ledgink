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
export const isDue = (r: RecurringInvoice, today: string) =>
  validIso(r.nextDate) !== null && validIso(today) !== null && r.nextDate <= today;
export function advance(r: RecurringInvoice): RecurringInvoice {
  // An impossible stored date (2027-02-31) must not roll into March;
  // a corrupt template stays put and catchUp generates nothing.
  if (!validIso(r.nextDate) || !Number.isInteger(r.intervalDays) || r.intervalDays < 1) return r;
  const d = new Date(`${r.nextDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + r.intervalDays);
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
  if (!Number.isInteger(r.intervalDays) || r.intervalDays < 1
    || !validIso(r.nextDate) || !validIso(today) || r.nextDate > today) {
    return { dates: [], next: r };
  }
  const dates: string[] = [];
  let current = r;
  while (current.nextDate <= today && dates.length < MAX_CATCH_UP_DRAFTS) {
    dates.push(current.nextDate);
    current = advance(current);
  }
  return { dates, next: current };
}
