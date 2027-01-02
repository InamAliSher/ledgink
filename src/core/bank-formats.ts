// SPDX-License-Identifier: Apache-2.0
// CAMT.053, MT940 and OFX bank statement parsers. Starter parsers:
// amounts and dates are exact, descriptions are best-effort.
import {
  BankErrors, capBankDescription, capBankId, capBankImportText,
  MAX_BANK_IMPORT_LINES, type BankLine,
} from "./bank";
import { parseMoney, type CurrencyCode } from "./money";
import { calendarIso } from "./dates";

export type BankFormat = "camt053" | "mt940" | "ofx" | "csv";

export function detectBankFormat(text: string): BankFormat {
  if (/<BkToCstmrStmt|urn:iso:std:iso:20022.*camt\.053/i.test(text)) return "camt053";
  if (/^:20:/m.test(text) && /:61:/.test(text)) return "mt940";
  if (/<OFX>|OFXHEADER/i.test(text)) return "ofx";
  return "csv";
}

function tag(block: string, name: string): string {
  const safe = name.replace(/[^A-Za-z0-9:_-]/g, "");
  const m = block.match(new RegExp(`<${safe}[^>]*>([^<]*)</${safe}>`, "i"))
    ?? block.match(new RegExp(`<${safe}>([^<\r\n]+)`, "i"));
  return m?.[1]?.trim() ?? "";
}

/** Real calendar date from y/m/d parts, or null: 2027-02-31 in a
 *  statement is an error row, never a rolled-over posting date. */
function isoParts(y: string, m: string, d: string): string | null {
  return calendarIso(Number(y), Number(m), Number(d));
}
const currencyError = (i: number) =>
  `Entry ${i + 1}: statement currency does not match the books currency`;

export function parseCamt053(text: string, currency: CurrencyCode, newId: () => string) {
  const lines: BankLine[] = [];
  const errors = new BankErrors();
  const { input, truncated: charsTruncated } = capBankImportText(text);
  const allEntries = input.split(/<Ntry>/i).slice(1);
  const entries = allEntries.slice(0, MAX_BANK_IMPORT_LINES);
  const truncated = charsTruncated || allEntries.length > MAX_BANK_IMPORT_LINES;
  entries.forEach((entry, i) => {
    const amountRaw = tag(entry, "Amt");
    // The Amt Ccy attribute is the statement currency: importing a
    // EUR statement into PKR books at face value would corrupt the
    // bank balance, so a mismatch is an error row, never a silent
    // conversion at 1:1.
    const entryCcy = entry.match(/<Amt[^>]*\bCcy="([A-Za-z]{3})"/i)?.[1]?.toUpperCase();
    if (entryCcy && entryCcy !== currency) { errors.push(currencyError(i)); return; }
    const indicator = tag(entry, "CdtDbtInd").toUpperCase();
    // RvslInd only flags a reversal: CdtDbtInd already carries the
    // cash effect (a reversed credit arrives as DBIT), so the sign
    // is never flipped a second time for RvslInd.
    const credit = indicator === "CRDT";
    // Booking date first, then value date; a bare Dt elsewhere in
    // the entry (related dates) must not become the posting date.
    const dateBlock = entry.match(/<BookgDt>([\s\S]*?)<\/BookgDt>/i)?.[1]
      ?? entry.match(/<ValDt>([\s\S]*?)<\/ValDt>/i)?.[1] ?? entry;
    const dateRaw = (tag(dateBlock, "Dt") || tag(dateBlock, "DtTm")).slice(0, 10);
    const dm = dateRaw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const date = dm ? isoParts(dm[1]!, dm[2]!, dm[3]!) : null;
    const description = capBankDescription([tag(entry, "Nm"), tag(entry, "Ustrd") || tag(entry, "AddtlNtryInf")].filter(Boolean).join(" — ") || "Bank entry");
    const parsed = parseMoney(amountRaw, currency);
    if (!parsed.ok || parsed.amountMinor < 0n || !date || (indicator !== "CRDT" && indicator !== "DBIT")) {
      errors.push(`Entry ${i + 1}: unreadable amount or date`);
      return;
    }
    lines.push({
      id: capBankId(tag(entry, "AcctSvcrRef") || newId()), date, description,
      amountMinor: credit ? parsed.amountMinor : -parsed.amountMinor,
      matchedEntrySeq: null,
    });
  });
  return { lines, errors: errors.finish(truncated) };
}

export function parseMt940(text: string, currency: CurrencyCode, newId: () => string) {
  const lines: BankLine[] = [];
  const errors = new BankErrors();
  const { input, truncated: charsTruncated } = capBankImportText(text);
  text = input;
  // Statement currency sits in the opening/closing balance fields
  // (:60F:/:60M:/:62F:/:62M: mark, YYMMDD, currency, amount). A
  // statement in another currency must not import at face value.
  const statementCcy = text.match(/:6[02][FM]:[CD]\d{6}([A-Z]{3})/)?.[1];
  const allBlocks = text.split(/:61:/).slice(1);
  const blocks = allBlocks.slice(0, MAX_BANK_IMPORT_LINES);
  const truncated = charsTruncated || allBlocks.length > MAX_BANK_IMPORT_LINES;
  blocks.forEach((block, i) => {
    // :61: value date YYMMDD, optional entry date MMDD, mark
    // C/D/RC/RD/EC/ED, optional funds code (third currency letter),
    // amount with decimal comma. RC/RD must be read before the
    // funds code or a reversal reads as a plain credit/debit.
    const m = block.match(/^(\d{6})(\d{4})?(RC|RD|EC|ED|C|D)([A-Za-z])?([\d]+,[\d]*)/);
    if (!m) { errors.push(`Line ${i + 1}: unreadable MT940 entry`); return; }
    const [, yymmdd, entryMmdd, mark, fundsCode, amountRaw] = m as unknown as [string, string, string | undefined, string, string | undefined, string];
    // Two-digit year pivot: 70-99 are 1970-1999 statements, not 2070+.
    const yy = Number(yymmdd.slice(0, 2));
    const year = yy >= 70 ? 1900 + yy : 2000 + yy;
    const date = calendarIso(year, Number(yymmdd.slice(2, 4)), Number(yymmdd.slice(4, 6)));
    const entryDateOk = !entryMmdd
      || calendarIso(year, Number(entryMmdd.slice(0, 2)), Number(entryMmdd.slice(2, 4))) !== null
      || (entryMmdd === "0229" && calendarIso(year + 1, 2, 29) !== null);
    if (!date || !entryDateOk) { errors.push(`Line ${i + 1}: unreadable MT940 entry`); return; }
    if (statementCcy && statementCcy !== currency) { errors.push(currencyError(i)); return; }
    if (fundsCode && fundsCode.toUpperCase() !== currency.slice(2)) {
      errors.push(currencyError(i)); return;
    }
    // EC/ED are expected (not yet booked) entries: importing them
    // would double-count when the booked entry arrives.
    if (mark === "EC" || mark === "ED") {
      errors.push(`Line ${i + 1}: expected entry is not booked yet`);
      return;
    }
    const descMatch = block.match(/:86:([^\r\n]*(?:\r?\n(?!:)[^\r\n]*)*)/);
    const description = capBankDescription((descMatch?.[1] ?? "Bank entry").replace(/\?\d{2}/g, " ").replace(/\s+/g, " ").trim() || "Bank entry");
    const parsed = parseMoney((amountRaw ?? "").replace(",", "."), currency);
    if (!parsed.ok) { errors.push(`Line ${i + 1}: unreadable amount`); return; }
    const credit = mark === "C" || mark === "RD";
    lines.push({
      id: capBankId(block.match(/\/\/([^\r\n]+)/)?.[1]?.trim() || newId()), date, description,
      amountMinor: credit ? parsed.amountMinor : -parsed.amountMinor,
      matchedEntrySeq: null,
    });
  });
  return { lines, errors: errors.finish(truncated) };
}

export function parseOfx(text: string, currency: CurrencyCode, newId: () => string) {
  const lines: BankLine[] = [];
  const errors = new BankErrors();
  const { input, truncated: charsTruncated } = capBankImportText(text);
  text = input;
  // CURDEF is the statement currency; a per-transaction CURSYM
  // overrides it. Either mismatching the books currency is an
  // error row, never a face-value import.
  const statementCcy = tag(text, "CURDEF").toUpperCase();
  const allBlocks = text.split(/<STMTTRN>/i).slice(1);
  const blocks = allBlocks.slice(0, MAX_BANK_IMPORT_LINES);
  const truncated = charsTruncated || allBlocks.length > MAX_BANK_IMPORT_LINES;
  blocks.forEach((block, i) => {
    const txCcy = tag(block, "CURSYM").toUpperCase() || statementCcy;
    if (txCcy && txCcy !== currency) { errors.push(currencyError(i)); return; }
    const amountRaw = tag(block, "TRNAMT");
    const dateRaw = tag(block, "DTPOSTED").replace(/\D/g, "").slice(0, 8);
    const name = tag(block, "NAME"); const memo = tag(block, "MEMO");
    const description = capBankDescription([name, memo].filter(Boolean).join(" — ") || "Bank entry");
    const parsed = parseMoney(amountRaw, currency);
    const date = dateRaw.length === 8
      ? isoParts(dateRaw.slice(0, 4), dateRaw.slice(4, 6), dateRaw.slice(6, 8)) : null;
    if (!parsed.ok || !date) {
      errors.push(`Transaction ${i + 1}: unreadable amount or date`);
      return;
    }
    lines.push({
      id: capBankId(tag(block, "FITID") || newId()),
      date,
      description,
      amountMinor: parsed.amountMinor,
      matchedEntrySeq: null,
    });
  });
  return { lines, errors: errors.finish(truncated) };
}

export function parseBankStatement(
  text: string, currency: CurrencyCode, newId: () => string,
  parseCsv: (t: string, c: CurrencyCode, id: () => string) => { lines: BankLine[]; errors: string[] },
) {
  const format = detectBankFormat(text);
  const result =
    format === "camt053" ? parseCamt053(text, currency, newId)
    : format === "mt940" ? parseMt940(text, currency, newId)
    : format === "ofx" ? parseOfx(text, currency, newId)
    : parseCsv(text, currency, newId);
  return { format, ...result };
}
