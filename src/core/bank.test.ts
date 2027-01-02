// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { bankSummary, matchBankLines, parseBankCsv } from "./bank";
import { postEntry } from "./ledger";

let n = 0;
const id = () => `b-${++n}`;

describe("bank import", () => {
  it("parses signed amounts, dmy dates, header, errors", () => {
    const { lines, errors } = parseBankCsv(
      "Date,Description,Amount\n23/12/2026,Client receipt,118000.00\n2026-12-24,Rent,-85000.00\nbad,row,x",
      "PKR", id,
    );
    expect(lines).toHaveLength(2);
    expect(lines[0]?.date).toBe("2026-12-23");
    expect(lines[0]?.amountMinor).toBe(11800000n);
    expect(lines[1]?.amountMinor).toBe(-8500000n);
    expect(errors).toHaveLength(1);
  });
  it("matches posted bank lines once each", async () => {
    const { entry } = await postEntry([], {
      id: "e1", idempotencyKey: "e1", date: "2026-12-23", currency: "PKR",
      lines: [
        { id: "a", account: "1010 Bank — Main", description: "", amountMinor: 11800000n },
        { id: "b", account: "1100 Accounts receivable", description: "", amountMinor: -11800000n },
      ],
    });
    const { lines } = parseBankCsv(
      "2026-12-23,Receipt,118000.00\n2026-12-23,Receipt again,118000.00\n2026-12-24,Unknown,500.00",
      "PKR", id,
    );
    const matched = matchBankLines(lines, [entry], "1010 Bank — Main");
    expect(matched[0]?.matchedEntrySeq).toBe(1);
    expect(matched[1]?.matchedEntrySeq).toBeNull();
    expect(matched[2]?.matchedEntrySeq).toBeNull();
  });
});

describe("bank reconciliation summary", () => {
  it("matched, unmatched and difference", () => {
    const lines = [
      { id: "1", date: "2026-12-01", description: "In", amountMinor: 10000n, matchedEntrySeq: 1 },
      { id: "2", date: "2026-12-02", description: "Fee", amountMinor: -500n, matchedEntrySeq: null },
    ];
    expect(bankSummary(lines, 12000n)).toEqual({
      matchedCount: 1, unmatchedCount: 1, matchedMinor: 10000n, unmatchedMinor: -500n,
      statementMinor: 9500n, ledgerMinor: 12000n, differenceMinor: 2500n,
    });
  });
});

describe("fuller reconciliation report", () => {
  it("statement vs book, cleared/uncleared, difference explained", async () => {
    const { reconciliationReport } = await import("./bank");
    const mk = async (id: string, amount: bigint) => (await postEntry([], {
      id, idempotencyKey: id, date: "2026-12-23", currency: "PKR",
      lines: [
        { id: `${id}a`, account: "1010 Bank — Main", description: "", amountMinor: amount },
        { id: `${id}b`, account: "4000 Sales", description: "", amountMinor: -amount },
      ],
    })).entry;
    const e1 = { ...(await mk("r1", 10000n)), seq: 1 };
    const e2 = { ...(await mk("r2", -3000n)), seq: 2 }; // in books, not on statement
    const lines = [
      { id: "1", date: "2026-12-23", description: "In", amountMinor: 10000n, matchedEntrySeq: 1 },
      { id: "2", date: "2026-12-24", description: "Fee", amountMinor: -500n, matchedEntrySeq: null },
    ];
    const report = reconciliationReport(lines, [e1, e2], "1010 Bank — Main", 2000n);
    expect(report.statementBalanceMinor).toBe(11500n);
    expect(report.bookBalanceMinor).toBe(7000n);
    expect(report.clearedMinor).toBe(10000n);
    expect(report.unclearedStatementMinor).toBe(-500n);
    expect(report.unclearedBookMinor).toBe(-3000n);
    expect(report.differenceMinor).toBe(-4500n);
    expect(report.explainedMinor).toBe(-4500n);
    expect(report.unexplainedMinor).toBe(0n);
    expect(report.reconciled).toBe(false);
  });
  it("reconciled when everything clears; mismatched match is unexplained", async () => {
    const { reconciliationReport } = await import("./bank");
    const entry = { seq: 1, lines: [{ account: "1010 Bank — Main", amountMinor: 9000n }] } as never;
    const ok = reconciliationReport(
      [{ id: "1", date: "2026-12-23", description: "In", amountMinor: 9000n, matchedEntrySeq: 1 }],
      [entry], "1010 Bank — Main");
    expect(ok.reconciled).toBe(true);
    const bad = reconciliationReport(
      [{ id: "1", date: "2026-12-23", description: "In", amountMinor: 9500n, matchedEntrySeq: 1 }],
      [entry], "1010 Bank — Main");
    expect(bad.unexplainedMinor).toBe(-500n);
    expect(bad.reconciled).toBe(false);
  });
});
import { dedupeBankLines } from "./bank";
describe("dedupeBankLines", () => {
  it("re-import adds nothing twice", () => {
    const line = { id: "a", date: "2026-01-01", description: "Fee", amountMinor: -100n, matchedEntrySeq: null };
    expect(dedupeBankLines([line], [{ ...line, id: "b" }])).toEqual([]);
    expect(dedupeBankLines([line], [{ ...line, id: "c", amountMinor: -200n }])).toHaveLength(1);
  });
});

import {
  MAX_BANK_DESCRIPTION_CHARS, MAX_BANK_ERRORS, MAX_BANK_IMPORT_LINES,
} from "./bank";
import { parseCamt053, parseMt940, parseOfx } from "./bank-formats";
describe("bank import caps", () => {
  it("caps lines, description and errors, and reports truncation", () => {
    const rows = Array.from({ length: MAX_BANK_IMPORT_LINES + 5 }, (_, i) =>
      `2027-01-01,Fee ${i},-1.00`).join("\n");
    const capped = parseBankCsv(rows, "PKR", id);
    expect(capped.lines).toHaveLength(MAX_BANK_IMPORT_LINES);
    expect(capped.errors.at(-1)).toContain("Statement import stopped at");
    const long = parseBankCsv(`2027-01-01,${"x".repeat(5000)},-1.00`, "PKR", id);
    expect(long.lines[0]?.description).toHaveLength(MAX_BANK_DESCRIPTION_CHARS);
    const bad = parseBankCsv(
      Array.from({ length: MAX_BANK_ERRORS + 50 }, () => "bad,row,x").join("\n"),
      "PKR", id);
    expect(bad.errors.length).toBeLessThanOrEqual(MAX_BANK_ERRORS + 1);
    expect(bad.errors.at(-1)).toContain("Statement import stopped at");
  });
  it("caps CAMT, MT940 and OFX entries and descriptions", () => {
    const camt = `<BkToCstmrStmt>${"<Ntry><Amt Ccy=\"PKR\">1.00</Amt><CdtDbtInd>CRDT</CdtDbtInd><BookgDt><Dt>2027-01-01</Dt></BookgDt><Ustrd>"
      + "y".repeat(3000) + "</Ustrd></Ntry>"}</BkToCstmrStmt>`;
    expect(parseCamt053(camt, "PKR", id).lines[0]?.description)
      .toHaveLength(MAX_BANK_DESCRIPTION_CHARS);
    const mt940 = `:20:X\n:60F:C270101PKR0,00\n${":61:270101C1,00NTRF//REF\n:86:"
      + "z".repeat(3000) + "\n"}`;
    expect(parseMt940(mt940, "PKR", id).lines[0]?.description)
      .toHaveLength(MAX_BANK_DESCRIPTION_CHARS);
    const ofx = `<OFX><CURDEF>PKR<STMTTRN><TRNAMT>1.00<DTPOSTED>20270101<NAME>${
      "w".repeat(3000)}<FITID>${"f".repeat(500)}`;
    const parsed = parseOfx(ofx, "PKR", id);
    expect(parsed.lines[0]?.description).toHaveLength(MAX_BANK_DESCRIPTION_CHARS);
    expect(parsed.lines[0]?.id).toHaveLength(200);
  });
});
