// SPDX-License-Identifier: Apache-2.0
import type { PostedEntry } from "./ledger";
import { csvCell } from "./csv";
import { localiseAccountLabel, localiseMessage, makeL } from "../i18n/catalog";
const cell = csvCell;
/** Audit CSV in the interface language: headers, seed account labels
 *  and generated descriptions localise at export, while machine
 *  values (sequence, ISO date, currency and tax codes, amount_minor
 *  integers, hashes) stay byte-identical in every language. */
export function auditCsv(entries: PostedEntry[], locale = "en-AU"): string {
  const L = makeL(locale);
  const header = [L("Sequence"), L("Date"), L("Currency"), L("Account"),
    L("Description"), L("Project"), L("Tax code"), L("Amount (minor units)"),
    L("Entry hash"), L("Previous hash"), L("Reverses entry")]
    .map(cell).join(",");
  const rows = [header];
  for (const e of entries) for (const l of e.lines) {
    rows.push([cell(e.seq), cell(e.date), cell(e.currency),
      cell(localiseAccountLabel(locale, l.account)),
      cell(localiseMessage(locale, l.description)),
      cell(l.project ?? ""), cell(l.taxCode ?? ""), l.amountMinor.toString(),
      cell(e.hash), cell(e.prevHash), cell(e.reversesSeq ?? "")].join(","));
  }
  return rows.join("\n") + "\n";
}
/** Activity CSV: headers and stored event text localise the same
 *  way the dashboard activity list renders them; the timestamp
 *  stays the stored ISO instant. */
export function activityCsv(activity: { at: string; text: string }[], locale = "en-AU"): string {
  const L = makeL(locale);
  const header = [L("Time"), L("Event")].map(cell).join(",");
  return [header, ...activity.map((a) =>
    `${cell(a.at)},${cell(localiseMessage(locale, a.text))}`)].join("\n") + "\n";
}
