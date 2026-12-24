// SPDX-License-Identifier: Apache-2.0
import type { BankLine } from "./bank";
export interface BankRule { id: string; contains: string; account: string }
export function suggestAccount(line: BankLine, rules: BankRule[]): string | null {
  const text = line.description.toLowerCase();
  for (const rule of rules) {
    if (rule.contains && text.includes(rule.contains.toLowerCase())) return rule.account;
  }
  return null;
}
export function categorisedCount(lines: BankLine[], rules: BankRule[]): number {
  return lines.filter((l) => l.matchedEntrySeq === null && suggestAccount(l, rules)).length;
}
