// SPDX-License-Identifier: Apache-2.0
// Journal fixtures: seed entry and the 20-line keyboard fixture.
import { accountLabel, SEED_ACCOUNTS } from "../../core/accounts";
import { uuidv7 } from "../../core/id";
import type { JournalLine } from "../../core/journal";

export const COLS = ["Account", "Description", "Tax", "Debit", "Credit"] as const;
export type Col = 0 | 1 | 2 | 3 | 4;
export const blank = (): JournalLine => ({ id: uuidv7(), account: "", description: "", amountMinor: 0n });
export const seed: JournalLine[] = [
  { id: uuidv7(), account: "5000 Rent", description: "Office rent — December", amountMinor: 8500000n },
  { id: uuidv7(), account: "1010 Bank — Main", description: "", amountMinor: -8500000n },
  blank(),
];

export function twentyLines(): JournalLine[] {
  const lines: JournalLine[] = [];
  for (let i = 0; i < 10; i++) {
    const amount = BigInt((i + 1) * 125000);
    lines.push({ id: uuidv7(), account: SEED_ACCOUNTS[i % SEED_ACCOUNTS.length] ? accountLabel(SEED_ACCOUNTS[(i + 4) % SEED_ACCOUNTS.length]!) : "", description: `Line ${i * 2 + 1}`, amountMinor: amount });
    lines.push({ id: uuidv7(), account: "1010 Bank — Main", description: `Line ${i * 2 + 2}`, amountMinor: -amount });
  }
  return lines;
}

