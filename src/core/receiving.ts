// SPDX-License-Identifier: Apache-2.0
import { roleAccountLabel, type Account } from "./accounts";
import { docNet, docTax, docTotal, type Document } from "./documents";
import type { JournalLine } from "./journal";
import type { CountryPack } from "./tax";
export const GRNI_ACCOUNT = "2010 Goods received not invoiced";
/** Goods received: inventory at net (ex-tax) value against GRNI clearing.
 *  The supplier bill later clears GRNI and credits accounts payable once. */
export function receivingLines(doc: Document, pack: CountryPack, makeId: () => string, accounts?: readonly Account[]): JournalLine[] {
  if (doc.kind !== "po") throw new Error("Only purchase orders can be received");
  const inclusive = docTotal(doc, pack) === docNet(doc) && docTax(doc, pack) > 0n;
  const net = inclusive ? docNet(doc) - docTax(doc, pack) : docNet(doc);
  const converted = doc.rate && doc.rate !== "1"
    ? (() => { const [w, f = ""] = doc.rate.split("."); const scale = 10n ** BigInt(f.length); return (net * (BigInt(w || "0") * scale + BigInt(f || "0")) + scale / 2n) / scale; })()
    : net;
  return [
    { id: makeId(), account: roleAccountLabel(accounts, "inventory", "1200 Inventory"), description: `Goods received ${doc.number} ${doc.contact}`, amountMinor: converted, ...(doc.rate && doc.rate !== "1" ? { foreignMinor: net, fxRate: doc.rate } : {}) },
    { id: makeId(), account: GRNI_ACCOUNT, description: `Goods received ${doc.number}`, amountMinor: -converted, ...(doc.rate && doc.rate !== "1" ? { foreignMinor: -net, fxRate: doc.rate } : {}) },
  ];
}
