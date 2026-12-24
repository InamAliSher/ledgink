// SPDX-License-Identifier: Apache-2.0
// AI-free categorise: token frequency from your own posted history.
import type { PostedEntry } from "./ledger";
const tokens = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 2);
export function suggestCategory(entries: readonly PostedEntry[], description: string):
  { account: string; score: number } | null {
  const wanted = new Set(tokens(description));
  if (!wanted.size) return null;
  const scores = new Map<string, number>();
  for (const entry of entries) {
    for (const line of entry.lines) {
      if (line.account.startsWith("1010") || line.account.startsWith("1100")
        || line.account.startsWith("2000") || line.isTaxLine) continue;
      const overlap = tokens(line.description).filter((t) => wanted.has(t)).length;
      if (overlap) scores.set(line.account, (scores.get(line.account) ?? 0) + overlap);
    }
  }
  const best = [...scores.entries()].sort((a, b) => b[1] - a[1])[0];
  return best ? { account: best[0], score: best[1] } : null;
}
