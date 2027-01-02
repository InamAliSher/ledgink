// SPDX-License-Identifier: Apache-2.0
import type { PostedEntry } from "./ledger";
import { serializeCsv, type CsvValue } from "./csv";
import { localiseAccountLabel, localiseMessage, makeL } from "../i18n/catalog";
/** Audit CSV in the interface language: headers, seed account labels
 *  and generated descriptions localise at export, while machine
 *  values (sequence, ISO date, currency and tax codes, amount_minor
 *  integers, hashes) stay unchanged in every language; only the
 *  delimiter follows the locale (semicolon where decimals use a
 *  comma), and a negative amount_minor stays a plain number. */
export function auditCsv(entries: PostedEntry[], locale = "en-AU"): string {
  const L = makeL(locale);
  const rows: CsvValue[][] = [[L("Sequence"), L("Date"), L("Currency"), L("Account"),
    L("Description"), L("Project"), L("Tax code"), L("Amount (minor units)"),
    L("Entry hash"), L("Previous hash"), L("Reverses entry")]];
  for (const e of entries) for (const l of e.lines) {
    rows.push([e.seq, e.date, e.currency,
      localiseAccountLabel(locale, l.account),
      localiseMessage(locale, l.description),
      l.project ?? "", l.taxCode ?? "", l.amountMinor,
      e.hash, e.prevHash, e.reversesSeq ?? ""]);
  }
  return serializeCsv(rows, locale);
}
/** Activity CSV: headers and stored event text localise the same
 *  way the dashboard activity list renders them; the timestamp
 *  stays the stored ISO instant. */
export function activityCsv(activity: { at: string; text: string }[], locale = "en-AU"): string {
  const L = makeL(locale);
  return serializeCsv([[L("Time"), L("Event")],
    ...activity.map((a) => [a.at, localiseMessage(locale, a.text)] as CsvValue[])], locale);
}
