// SPDX-License-Identifier: Apache-2.0
// AI-free categorise: weighted token frequency from your own posted
// history, with the matched words shown. Nothing leaves the device.
import type { PostedEntry } from "./ledger";
import { SEED_ACCOUNTS, type Account } from "./accounts";
import { foldText } from "./text-fold";
import { compareNames } from "./collate";
const STOP = new Set(["the", "and", "for", "payment", "paid", "bank", "transfer",
  "january", "february", "march", "april", "may", "june", "july", "august",
  "september", "october", "november", "december", "jan", "feb", "mar", "apr",
  "jun", "jul", "aug", "sep", "oct", "nov", "dec"]);
const tokens = (s: string) => foldText(s).split(" ")
  .filter((t) => t.length > 2 && !STOP.has(t) && !/^\d+$/.test(t));

export interface CategorySuggestion {
  account: string; score: number; confidence: number; matchedWords: string[];
}
export function suggestCategory(entries: readonly PostedEntry[], description: string, chart: readonly Account[] = SEED_ACCOUNTS, locale?: string):
  CategorySuggestion | null {
  const wanted = new Set(tokens(description));
  if (!wanted.size) return null;
  const scores = new Map<string, { score: number; words: Set<string> }>();
  entries.forEach((entry, index) => {
    const recency = 1 + index / Math.max(1, entries.length);
    for (const line of entry.lines) {
      const role = chart.find((a) => a.code === line.account.split(" ")[0])?.role;
      if (role === "cash" || role === "ar_control" || role === "ap_control" || line.isTaxLine) continue;
      const matched = [...new Set(tokens(`${line.description} ${line.account}`))]
        .filter((t) => wanted.has(t));
      if (!matched.length) continue;
      const current = scores.get(line.account) ?? { score: 0, words: new Set<string>() };
      current.score += matched.length * recency;
      matched.forEach((word) => current.words.add(word));
      scores.set(line.account, current);
    }
  });
  const ranked = [...scores.entries()].sort((a, b) => b[1].score - a[1].score);
  const best = ranked[0];
  if (!best) return null;
  const total = ranked.reduce((n, [, value]) => n + value.score, 0);
  return {
    account: best[0],
    score: Math.round(best[1].score * 10) / 10,
    confidence: Math.round((best[1].score / total) * 100),
    matchedWords: [...best[1].words].sort(compareNames(locale)),
  };
}
