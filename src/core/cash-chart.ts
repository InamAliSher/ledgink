// SPDX-License-Identifier: Apache-2.0
import type { PostedEntry } from "./ledger";

export interface CashMovement {
  seq: number; date: string; amountMinor: bigint; heightPercent: number;
}

/** Signed bank movement per posted entry, normalised to the largest move. */
export function cashMovement(
  entries: readonly PostedEntry[], bankAccount = "1010 Bank — Main", limit = 14,
): CashMovement[] {
  const bound = Number.isSafeInteger(limit) && limit > 0 ? Math.min(limit, 14) : 14;
  const moves: { seq: number; date: string; amountMinor: bigint }[] = [];
  for (let i = entries.length - 1; i >= 0 && moves.length < bound; i--) {
    const entry = entries[i]!;
    const amountMinor = entry.lines
      .filter((line) => line.account === bankAccount)
      .reduce((sum, line) => sum + line.amountMinor, 0n);
    if (amountMinor !== 0n) moves.push({ seq: entry.seq, date: entry.date, amountMinor });
  }
  moves.reverse();
  const max = moves.reduce((n, move) => {
    const abs = move.amountMinor < 0n ? -move.amountMinor : move.amountMinor;
    return abs > n ? abs : n;
  }, 0n);
  return moves.map((move) => {
    const abs = move.amountMinor < 0n ? -move.amountMinor : move.amountMinor;
    const scaled = max === 0n ? 0 : Number((abs * 100n) / max);
    return { ...move, heightPercent: Math.max(8, Math.min(100, scaled)) };
  });
}
