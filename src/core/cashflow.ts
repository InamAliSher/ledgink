// SPDX-License-Identifier: Apache-2.0
import { docBalance, type Document } from "./documents";
import type { CountryPack } from "./tax";
export interface CashflowWeek { label: string; inMinor: bigint; outMinor: bigint; netMinor: bigint }
export function cashflowForecast(docs: Document[], pack: CountryPack, today: string, weeks = 4): CashflowWeek[] {
  const todayMs = Date.parse(today);
  const rows: CashflowWeek[] = Array.from({ length: weeks }, (_, i) => ({
    label: i === 0 ? "Overdue + this week" : `Week ${i + 1}`,
    inMinor: 0n, outMinor: 0n, netMinor: 0n,
  }));
  for (const doc of docs) {
    if (doc.status === "draft" || (doc.kind !== "invoice" && doc.kind !== "bill")) continue;
    const balance = docBalance(doc, pack);
    if (balance <= 0n) continue;
    const days = Math.floor((Date.parse(doc.dueDate) - todayMs) / 86400000);
    const idx = days < 7 ? 0 : Math.min(weeks - 1, Math.floor(days / 7));
    if (days >= weeks * 7) continue;
    if (doc.kind === "invoice") rows[idx]!.inMinor += balance;
    else rows[idx]!.outMinor += balance;
  }
  for (const r of rows) r.netMinor = r.inMinor - r.outMinor;
  return rows;
}
