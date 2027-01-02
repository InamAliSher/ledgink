// SPDX-License-Identifier: Apache-2.0
// Balance assertions, split from storage.ts for headroom. The
// record/bigint borders match the bundle restore bounds.
import { calendarIso } from "./dates";
import { idbKeyFor } from "./companies";

type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec | null =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? v as Rec : null;
const records = (v: unknown): Rec[] =>
  Array.isArray(v) ? v.slice(0, 100_000).map(rec).filter((r): r is Rec => r !== null) : [];
const big = (v: unknown): bigint | null => {
  if (typeof v === "bigint") return v;
  if (typeof v === "number" && Number.isSafeInteger(v)) return BigInt(v);
  return typeof v === "string" && /^-?\d{1,30}$/.test(v.trim()) ? BigInt(v.trim()) : null;
};

export interface BalanceAssertion { account: string; date: string; expectedMinor: bigint }
export const MAX_ASSERTIONS = 500;
/** Pre-parse cap: 500 bounded records, JSON-escaped worst case. */
export const MAX_ASSERTIONS_RAW_CHARS = 1_000_000;
/** Assertions belong to one company's books, never shared across
 *  companies on the same device. */
export const assertionsKeyFor = (company: string) => `ledgink.assertions.${idbKeyFor(company)}`;
export const LEGACY_ASSERTIONS_KEY = "ledgink.assertions";
const validAssertionDate = (v: unknown): v is string => {
  if (typeof v !== "string") return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  return !!m && calendarIso(Number(m[1]), Number(m[2]), Number(m[3])) === v;
};
const validAssertionAccount = (v: unknown): v is string =>
  typeof v === "string" && v.trim().length > 0 && v.length <= 200
  && ![...v].some((ch) => { const c = ch.codePointAt(0)!; return c < 0x20 || c === 0x7f; });
/** Parse stored assertions record by record: one corrupt record
 *  drops alone instead of emptying the list, and non-string
 *  accounts, impossible dates and non-integer amounts never reach
 *  the checker. Exact duplicates collapse. */
export function parseAssertions(raw: string | null): BalanceAssertion[] {
  let parsed: unknown;
  if (raw !== null && raw.length > MAX_ASSERTIONS_RAW_CHARS) return [];
  try { parsed = JSON.parse(raw ?? "[]"); } catch { return []; }
  const out: BalanceAssertion[] = [];
  const seen = new Set<string>();
  for (const row of records(parsed)) {
    const expectedMinor = big(row.expectedMinor);
    if (!validAssertionAccount(row.account) || !validAssertionDate(row.date)
      || expectedMinor === null) continue;
    const key = `${row.account}\u0000${row.date}\u0000${expectedMinor}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ account: row.account, date: row.date, expectedMinor });
    if (out.length >= MAX_ASSERTIONS) break;
  }
  return out;
}
export const serializeAssertions = (assertions: readonly BalanceAssertion[]): string =>
  JSON.stringify(assertions.slice(0, MAX_ASSERTIONS)
    .map((a) => ({ account: a.account, date: a.date, expectedMinor: a.expectedMinor.toString() })));
export function checkBalanceAssertions(
  entries: readonly { date: string; lines: readonly { account: string; amountMinor: bigint }[] }[],
  assertions: readonly BalanceAssertion[],
): { assertion: BalanceAssertion; actualMinor: bigint; ok: boolean }[] {
  return assertions
    .filter((a) => validAssertionAccount(a.account) && validAssertionDate(a.date)
      && typeof a.expectedMinor === "bigint")
    .map((assertion) => {
    const actualMinor = entries.filter((e) => e.date <= assertion.date)
      .flatMap((e) => e.lines).filter((l) => l.account === assertion.account)
      .reduce((n, l) => n + l.amountMinor, 0n);
    return { assertion, actualMinor, ok: actualMinor === assertion.expectedMinor };
  });
}
