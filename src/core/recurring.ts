// SPDX-License-Identifier: Apache-2.0
export interface RecurringInvoice {
  id: string; contact: string; description: string; amountMinor: bigint;
  taxCode?: string | undefined; intervalDays: number; nextDate: string;
}
export const isDue = (r: RecurringInvoice, today: string) => r.nextDate <= today;
export function advance(r: RecurringInvoice): RecurringInvoice {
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
    || !/^\d{4}-\d{2}-\d{2}$/.test(r.nextDate) || r.nextDate > today) {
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
