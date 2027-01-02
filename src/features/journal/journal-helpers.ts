// SPDX-License-Identifier: Apache-2.0
// Pure journal-grid helpers, split from JournalScreen for headroom.
import { formatMoney, type CurrencyCode } from "../../core/money";
import type { JournalLine } from "../../core/journal";
import type { Account } from "../../core/accounts";
import type { Locale } from "../../i18n/catalog";
import type { Col } from "./fixtures";

/** Display text for one grid cell; money shows on its own side only. */
export function cellTextFor(
  line: JournalLine, c: Col, currency: CurrencyCode, locale: Locale,
): string {
  if (c === 0) return line.account;
  if (c === 1) return line.description;
  if (c === 2) return line.taxCode ?? "";
  const abs = line.amountMinor < 0n ? -line.amountMinor : line.amountMinor;
  const show = c === 3 ? line.amountMinor > 0n : line.amountMinor < 0n;
  return show ? formatMoney(abs, currency, locale) : "";
}

/** Signed amount for a typed value on a debit (1) or credit (-1)
 *  side; a negative typed value flips side. */
export function signedAmount(parsedMinor: bigint, side: 1n | -1n): bigint {
  const magnitude = parsedMinor < 0n ? -parsedMinor : parsedMinor;
  return parsedMinor < 0n ? -side * magnitude : side * magnitude;
}

/** Account from typed text: the first word is the code and the rest
 *  the name ("5400 Cash"); a single word gets the next 9xxx code. */
export function accountFromText(text: string, accountCount: number): Account {
  const match = /^(\S+)\s+(.+)$/.exec(text);
  return match
    ? { code: match[1]!, name: match[2]!, role: "expense" }
    : { code: String(9000 + accountCount), name: text, role: "expense" };
}

/** Next error row after the current line, wrapping; -1 when the
 *  next error id is not a visible line. */
export function nextErrorRow(
  ids: readonly string[], lines: readonly JournalLine[], currentId: string | undefined,
): { row: number; id: string } | null {
  if (!ids.length) return null;
  const idx = ids.indexOf(currentId ?? "");
  const id = ids[(idx + 1) % ids.length]!;
  const row = lines.findIndex((l) => l.id === id);
  return row >= 0 ? { row, id } : null;
}
