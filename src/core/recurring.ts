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
