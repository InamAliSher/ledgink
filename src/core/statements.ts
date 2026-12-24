// SPDX-License-Identifier: Apache-2.0
import { docBalance, docTotal, type Document } from "./documents";
import type { CountryPack } from "./tax";
export interface StatementRow { doc: Document; totalMinor: bigint; paidMinor: bigint; balanceMinor: bigint }
export function statement(docs: Document[], pack: CountryPack, contact: string, kind: "invoice" | "bill") {
  const rows: StatementRow[] = docs
    .filter((d) => d.kind === kind && d.contact === contact && d.status !== "draft")
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((doc) => ({ doc, totalMinor: docTotal(doc, pack),
      paidMinor: doc.paidMinor, balanceMinor: docBalance(doc, pack) }));
  return { rows,
    totalMinor: rows.reduce((n, r) => n + r.totalMinor, 0n),
    paidMinor: rows.reduce((n, r) => n + r.paidMinor, 0n),
    balanceMinor: rows.reduce((n, r) => n + r.balanceMinor, 0n) };
}
