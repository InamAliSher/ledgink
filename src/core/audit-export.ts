// SPDX-License-Identifier: Apache-2.0
import type { PostedEntry } from "./ledger";
import { csvCell } from "./csv";
const cell = csvCell;
export function auditCsv(entries: PostedEntry[]): string {
  const rows = ["seq,date,currency,account,description,project,tax_code,amount_minor,entry_hash,prev_hash,reverses_seq"];
  for (const e of entries) for (const l of e.lines) {
    rows.push([cell(e.seq), cell(e.date), cell(e.currency), cell(l.account), cell(l.description),
      cell(l.project ?? ""), cell(l.taxCode ?? ""), l.amountMinor.toString(),
      cell(e.hash), cell(e.prevHash), cell(e.reversesSeq ?? "")].join(","));
  }
  return rows.join("\n") + "\n";
}
export function activityCsv(activity: { at: string; text: string }[]): string {
  return ["at,event", ...activity.map((a) => `${cell(a.at)},${cell(a.text)}`)].join("\n") + "\n";
}
