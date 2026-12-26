// SPDX-License-Identifier: Apache-2.0
import type { PostedEntry } from "./ledger";
const cell = (v: string | number) => { const t = String(v); const safe = /^[=+\-@\t\r]/.test(t) ? `'${t}` : t; return `"${safe.replaceAll('"', '""')}"`; };
export function auditCsv(entries: PostedEntry[]): string {
  const rows = ["seq,date,currency,account,description,project,tax_code,amount_minor,entry_hash,prev_hash,reverses_seq"];
  for (const e of entries) for (const l of e.lines) {
    rows.push([e.seq, e.date, e.currency, cell(l.account), cell(l.description),
      cell(l.project ?? ""), cell(l.taxCode ?? ""), l.amountMinor.toString(),
      e.hash, e.prevHash, e.reversesSeq ?? ""].join(","));
  }
  return rows.join("\n") + "\n";
}
export function activityCsv(activity: { at: string; text: string }[]): string {
  return ["at,event", ...activity.map((a) => `${a.at},${cell(a.text)}`)].join("\n") + "\n";
}
