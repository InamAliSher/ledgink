// SPDX-License-Identifier: Apache-2.0
import { docBalance, type Document } from "./documents";
import { convertMinor } from "./fx";
import type { JournalLine } from "./journal";
import type { CountryPack } from "./tax";
export interface Revaluation { doc: Document; diffMinor: bigint }
export function revaluations(docs: Document[], pack: CountryPack, currency: string, newRate: string): Revaluation[] {
  return docs
    .filter((d) => (d.kind === "invoice" || d.kind === "bill") && d.status !== "draft"
      && d.currency === currency && d.rate && docBalance(d, pack) > 0n)
    .map((doc) => {
      const balance = docBalance(doc, pack);
      const diff = convertMinor(balance, newRate) - convertMinor(balance, doc.rate!);
      return { doc, diffMinor: doc.kind === "invoice" ? diff : -diff };
    })
    .filter((r) => r.diffMinor !== 0n);
}
export function revaluationLines(rows: Revaluation[], newRate: string, makeId: () => string): JournalLine[] {
  const lines: JournalLine[] = [];
  for (const r of rows) {
    const control = r.doc.kind === "invoice" ? "1100 Accounts receivable" : "2000 Accounts payable";
    const controlAmount = r.doc.kind === "invoice" ? r.diffMinor : -r.diffMinor;
    lines.push({ id: makeId(), account: control,
      description: `FX revaluation ${r.doc.number} @ ${newRate}`, amountMinor: controlAmount });
    lines.push({ id: makeId(), account: "4900 FX gain/loss",
      description: `FX revaluation ${r.doc.number} @ ${newRate}`, amountMinor: -controlAmount });
  }
  return lines;
}
