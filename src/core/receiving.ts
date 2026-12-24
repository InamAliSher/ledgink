// SPDX-License-Identifier: Apache-2.0
import { docTotal, type Document } from "./documents";
import type { JournalLine } from "./journal";
import type { CountryPack } from "./tax";
export function receivingLines(doc: Document, pack: CountryPack, makeId: () => string): JournalLine[] {
  if (doc.kind !== "po") throw new Error("Only purchase orders can be received");
  const total = docTotal(doc, pack);
  return [
    { id: makeId(), account: "1200 Inventory", description: `Goods received ${doc.number} ${doc.contact}`, amountMinor: total },
    { id: makeId(), account: "2000 Accounts payable", description: `Goods received ${doc.number}`, amountMinor: -total },
  ];
}
