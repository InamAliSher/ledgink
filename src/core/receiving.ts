// SPDX-License-Identifier: Apache-2.0
import { accountLabel, roleAccountLabel, type Account } from "./accounts";
import { convertMinor } from "./fx";
import { docLineNetMinor, type Document } from "./documents";
import type { JournalLine } from "./journal";
import type { CountryPack } from "./tax";
export const GRNI_ACCOUNT = "2010 Goods received not invoiced";
/** Goods received: inventory at net (ex-tax) value against GRNI clearing.
 *  The supplier bill later clears GRNI and credits accounts payable once.
 *  Net is per line, so a purchase order mixing tax-inclusive and
 *  tax-exclusive codes receives at the true ex-tax value of each
 *  line; withholding and reverse-charge lines carry no contained
 *  tax and receive at their line amount. */
export function receivingLines(doc: Document, pack: CountryPack, makeId: () => string, accounts?: readonly Account[]): JournalLine[] {
  if (doc.kind !== "po") throw new Error("Only purchase orders can be received");
  if (!doc.lines.length || doc.lines.some((l) => l.amountMinor <= 0n)) {
    throw new Error("Purchase order needs positive lines to receive");
  }
  const net = doc.lines.reduce((n, _l, i) => n + docLineNetMinor(doc, pack, i), 0n);
  if (net <= 0n) throw new Error("Purchase order needs positive lines to receive");
  const converted = doc.rate && doc.rate !== "1" ? convertMinor(net, doc.rate) : net;
  if (converted <= 0n) throw new Error("Purchase order needs positive lines to receive");
  // GRNI resolves by its chart code or name, so a renamed clearing
  // account is still credited instead of a seed label the chart
  // may no longer contain.
  const grniAccount = accounts?.find((a) => !a.archived
    && (a.code === "2010" || /goods received/i.test(a.name)));
  const grni = grniAccount ? accountLabel(grniAccount) : GRNI_ACCOUNT;
  return [
    { id: makeId(), account: roleAccountLabel(accounts, "inventory", "1200 Inventory"), description: `Goods received ${doc.number} ${doc.contact}`, amountMinor: converted, ...(doc.rate && doc.rate !== "1" ? { foreignMinor: net, fxRate: doc.rate } : {}) },
    { id: makeId(), account: grni, description: `Goods received ${doc.number}`, amountMinor: -converted, ...(doc.rate && doc.rate !== "1" ? { foreignMinor: -net, fxRate: doc.rate } : {}) },
  ];
}
