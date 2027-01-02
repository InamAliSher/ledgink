// SPDX-License-Identifier: Apache-2.0
// Bank statement import and matching against posted bank lines.
import type { PostedEntry } from "./ledger";
import { parseMoney, type CurrencyCode } from "./money";
import { detectCsvDelimiter, parseCsvRows } from "./csv";
import { calendarIso, dayDiff } from "./dates";
import { foldText } from "./text-fold";

export interface BankLine {
  id: string;
  date: string;
  description: string;
  amountMinor: bigint; // signed: money in positive
  matchedEntrySeq: number | null;
  suggestedEntrySeq?: number | null | undefined;
}

export function parseBankCsv(text: string, currency: CurrencyCode, newId: () => string): {
  lines: BankLine[]; errors: string[];
} {
  const delimiter = detectCsvDelimiter(text);
  const rows = parseCsvRows(text, delimiter);
  // A semicolon file is a decimal-comma spreadsheet export, so
  // 1.234 reads as grouping and 1.234,56 as the exact amount.
  const moneyLocale = delimiter === ";" ? "de-DE" : "en-AU";
  const lines: BankLine[] = [];
  const errors: string[] = [];
  rows.forEach((row, i) => {
    const cells = row;
    if (i === 0 && /^(date|datum|fecha|data|tanggal|tarikh|تاریخ|التاريخ|दिनांक)$/.test(foldText(cells[0] ?? ""))) return; // header, any interface language
    const [dateRaw, description, amountRaw, debitRaw, creditRaw] = cells;
    const date = normalizeDate(dateRaw ?? "");
    if (!date) { errors.push(`Row ${i + 1}: unreadable date "${dateRaw}"`); return; }
    let amount: bigint | null = null;
    if (amountRaw) {
      const parsed = parseMoney(amountRaw.replace(/[()]/g, (m) => m === "(" ? "-" : ""), currency, moneyLocale);
      if (parsed.ok) amount = parsed.amountMinor;
    } else if (debitRaw || creditRaw) {
      if (debitRaw && creditRaw) { errors.push(`Row ${i + 1}: both debit and credit filled`); return; }
      const debit = debitRaw ? parseMoney(debitRaw, currency, moneyLocale) : null;
      const credit = creditRaw ? parseMoney(creditRaw, currency, moneyLocale) : null;
      if ((debitRaw && !debit?.ok) || (creditRaw && !credit?.ok)) {
        errors.push(`Row ${i + 1}: unreadable debit/credit`); return;
      }
      amount = (credit?.ok ? credit.amountMinor : 0n) - (debit?.ok ? debit.amountMinor : 0n);
    }
    if (amount === null || amount === 0n) {
      errors.push(`Row ${i + 1}: unreadable amount`);
      return;
    }
    if (lines.some((l) => l.date === date && l.description === (description ?? "") && l.amountMinor === amount)) {
      errors.push(`Row ${i + 1}: duplicate of an earlier row in this import, skipped`);
      return;
    }
    lines.push({
      id: newId(), date, description: description ?? "",
      amountMinor: amount, matchedEntrySeq: null,
    });
  });
  return { lines, errors };
}

function normalizeDate(raw: string): string | null {
  const value = raw.trim();
  const iso = value.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (iso) return calendarIso(+iso[1]!, +iso[2]!, +iso[3]!);
  const dmy = value.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (dmy) return calendarIso(+dmy[3]!, +dmy[2]!, +dmy[1]!);
  return null;
}

/** Match bank lines to posted entries containing a bank-account line of
 *  the same signed amount. Each entry matches at most one bank line. */
export function matchBankLines(
  bankLines: readonly BankLine[], entries: readonly PostedEntry[], bankAccount: string,
): BankLine[] {
  const used = new Set<number>();
  const tokens = (text: string) => new Set(foldText(text).split(" ").filter((w) => w.length > 2));
  return bankLines.map((line) => {
    if (line.matchedEntrySeq !== null) { used.add(line.matchedEntrySeq); return line; }
    const lineTokens = tokens(line.description);
    const candidates = entries
      .filter((entry) => !used.has(entry.seq)
        && entry.lines.some((l) => l.account === bankAccount && l.amountMinor === line.amountMinor))
      .map((entry) => {
        const diff = dayDiff(line.date, entry.date);
        const days = diff === null ? Number.MAX_SAFE_INTEGER : Math.abs(diff);
        const shared = entry.lines.flatMap((l) => [...tokens(l.description)])
          .filter((w) => lineTokens.has(w)).length;
        return { entry, days, score: shared * 10 - days };
      })
      .filter((c) => c.days <= 7 || c.score > 0)
      .sort((a, b) => b.score - a.score || a.days - b.days);
    const hit = candidates[0]?.entry;
    if (!hit) return line;
    if (candidates[1] && candidates[1].score === candidates[0]!.score && candidates[1].days === candidates[0]!.days) {
      return { ...line, suggestedEntrySeq: hit.seq };
    }
    used.add(hit.seq);
    return { ...line, matchedEntrySeq: hit.seq };
  });
}

export interface BankSummary {
  matchedCount: number; unmatchedCount: number;
  matchedMinor: bigint; unmatchedMinor: bigint;
  statementMinor: bigint; ledgerMinor: bigint; differenceMinor: bigint;
}
export function bankSummary(lines: readonly BankLine[], ledgerMinor: bigint): BankSummary {
  const matched = lines.filter((l) => l.matchedEntrySeq !== null);
  const unmatched = lines.filter((l) => l.matchedEntrySeq === null);
  const sum = (rows: readonly BankLine[]) => rows.reduce((n, l) => n + l.amountMinor, 0n);
  const statementMinor = sum(lines);
  return {
    matchedCount: matched.length, unmatchedCount: unmatched.length,
    matchedMinor: sum(matched), unmatchedMinor: sum(unmatched),
    statementMinor, ledgerMinor, differenceMinor: ledgerMinor - statementMinor,
  };
}

export interface ReconciliationReport {
  openingMinor: bigint;
  statementBalanceMinor: bigint; // opening + imported statement lines
  bookBalanceMinor: bigint; // ledger bank balance
  clearedMinor: bigint; clearedCount: number; // matched statement lines
  unclearedStatementMinor: bigint; unclearedStatementCount: number;
  unclearedBookMinor: bigint; unclearedBookCount: number; // book bank lines with no statement match
  differenceMinor: bigint; // book - statement balance
  explainedMinor: bigint; // uncleared book - uncleared statement - opening
  unexplainedMinor: bigint; // difference - explained; non-zero means a match amount differs
  reconciled: boolean;
}
/** Fuller reconciliation: statement vs book balance with the difference
 *  explained by uncleared items on both sides. Identity:
 *  book - (opening + statement) = unclearedBook - unclearedStatement
 *  - opening + unexplained, where unexplained is only non-zero when a
 *  matched pair has different amounts on each side. */
export function reconciliationReport(
  lines: readonly BankLine[], entries: readonly PostedEntry[],
  bankAccount: string, openingMinor: bigint = 0n,
): ReconciliationReport {
  const matchedSeqs = new Set(lines.map((l) => l.matchedEntrySeq).filter((s) => s !== null));
  const cleared = lines.filter((l) => l.matchedEntrySeq !== null);
  const unclearedStatement = lines.filter((l) => l.matchedEntrySeq === null);
  const bookLines = entries.flatMap((e) =>
    e.lines.filter((l) => l.account === bankAccount).map((l) => ({ seq: e.seq, amountMinor: l.amountMinor })));
  const unclearedBook = bookLines.filter((l) => !matchedSeqs.has(l.seq));
  const sum = (rows: readonly { amountMinor: bigint }[]) => rows.reduce((n, l) => n + l.amountMinor, 0n);
  const statementBalanceMinor = openingMinor + sum(lines);
  const bookBalanceMinor = sum(bookLines);
  const clearedMinor = sum(cleared);
  const unclearedStatementMinor = sum(unclearedStatement);
  const unclearedBookMinor = sum(unclearedBook);
  const differenceMinor = bookBalanceMinor - statementBalanceMinor;
  const explainedMinor = unclearedBookMinor - unclearedStatementMinor - openingMinor;
  const unexplainedMinor = differenceMinor - explainedMinor;
  return {
    openingMinor, statementBalanceMinor, bookBalanceMinor,
    clearedMinor, clearedCount: cleared.length,
    unclearedStatementMinor, unclearedStatementCount: unclearedStatement.length,
    unclearedBookMinor, unclearedBookCount: unclearedBook.length,
    differenceMinor, explainedMinor, unexplainedMinor,
    reconciled: unclearedStatement.length === 0 && unclearedBook.length === 0 && unexplainedMinor === 0n,
  };
}

/** Re-importing the same statement must not double lines: identity is
 *  date + amount + description (ids are fresh on every parse). */
export function dedupeBankLines(existing: BankLine[], incoming: BankLine[]): BankLine[] {
  const key = (l: BankLine) => `${l.date}|${l.amountMinor}|${foldText(l.description)}`;
  const seen = new Set(existing.map(key));
  return incoming.filter((l) => !seen.has(key(l)));
}
