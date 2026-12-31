// SPDX-License-Identifier: Apache-2.0
// CAMT.053, MT940 and OFX bank statement parsers. Starter parsers:
// amounts and dates are exact, descriptions are best-effort.
import type { BankLine } from "./bank";
import { parseMoney, type CurrencyCode } from "./money";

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

export function parseCamt053(text: string, currency: CurrencyCode, newId: () => string) {
  const lines: BankLine[] = [];
  const errors: string[] = [];
  const entries = text.split(/<Ntry>/i).slice(1);
  entries.forEach((entry, i) => {
    const amountRaw = tag(entry, "Amt");
    const credit = /<CdtDbtInd>\s*CRDT/i.test(entry);
    const date = (tag(entry, "Dt") || tag(entry, "DtTm")).slice(0, 10);
    const description = [tag(entry, "Nm"), tag(entry, "Ustrd") || tag(entry, "AddtlNtryInf")].filter(Boolean).join(" — ") || "Bank entry";
    const parsed = parseMoney(amountRaw, currency);
    if (!parsed.ok || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      errors.push(`Entry ${i + 1}: unreadable amount or date`);
      return;
    }
    lines.push({
      id: tag(entry, "AcctSvcrRef") || newId(), date, description,
      amountMinor: credit ? parsed.amountMinor : -parsed.amountMinor,
      matchedEntrySeq: null,
    });
  });
  return { lines, errors };
}

export function parseMt940(text: string, currency: CurrencyCode, newId: () => string) {
  const lines: BankLine[] = [];
  const errors: string[] = [];
  const blocks = text.split(/:61:/).slice(1);
  blocks.forEach((block, i) => {
    const m = block.match(/^(\d{6})(?:\d{4})?(C|D|RC|RD)([\d,]+)/);
    if (!m) { errors.push(`Line ${i + 1}: unreadable MT940 entry`); return; }
    const yymmdd = m[1] ?? "";
    const mark = m[2] ?? "";
    const amountRaw = m[3] ?? "";
    const date = `20${yymmdd.slice(0, 2)}-${yymmdd.slice(2, 4)}-${yymmdd.slice(4, 6)}`;
    const descMatch = block.match(/:86:([^\r\n]*(?:\r?\n(?!:)[^\r\n]*)*)/);
    const description = (descMatch?.[1] ?? "Bank entry").replace(/\?\d{2}/g, " ").replace(/\s+/g, " ").trim() || "Bank entry";
    const parsed = parseMoney((amountRaw ?? "").replace(",", "."), currency);
    if (!parsed.ok) { errors.push(`Line ${i + 1}: unreadable amount`); return; }
    const credit = mark === "C" || mark === "RD";
    lines.push({
      id: block.match(/\/\/([^\r\n]+)/)?.[1]?.trim() || newId(), date, description,
      amountMinor: credit ? parsed.amountMinor : -parsed.amountMinor,
      matchedEntrySeq: null,
    });
  });
  return { lines, errors };
}

export function parseOfx(text: string, currency: CurrencyCode, newId: () => string) {
  const lines: BankLine[] = [];
  const errors: string[] = [];
  const blocks = text.split(/<STMTTRN>/i).slice(1);
  blocks.forEach((block, i) => {
    const amountRaw = tag(block, "TRNAMT");
    const dateRaw = tag(block, "DTPOSTED").replace(/\D/g, "").slice(0, 8);
    const name = tag(block, "NAME"); const memo = tag(block, "MEMO");
    const description = [name, memo].filter(Boolean).join(" — ") || "Bank entry";
    const parsed = parseMoney(amountRaw, currency);
    if (!parsed.ok || dateRaw.length !== 8) {
      errors.push(`Transaction ${i + 1}: unreadable amount or date`);
      return;
    }
    lines.push({
      id: tag(block, "FITID") || newId(),
      date: `${dateRaw.slice(0, 4)}-${dateRaw.slice(4, 6)}-${dateRaw.slice(6, 8)}`,
      description,
      amountMinor: parsed.amountMinor,
      matchedEntrySeq: null,
    });
  });
  return { lines, errors };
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
