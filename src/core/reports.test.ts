// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { postEntry } from "./ledger";
import { accountLedger, balanceSheet, profitLoss, roleOf } from "./reports";
import { SEED_ACCOUNTS } from "./accounts";

const entry = async (key: string, lines: [string, bigint][]) =>
  (await postEntry([], {
    id: key, idempotencyKey: key, date: "2026-12-23", currency: "PKR",
    lines: lines.map(([account, amountMinor], i) => ({
      id: `${key}-${i}`, account, description: key, amountMinor,
    })),
  })).entry;

describe("reports", () => {
  it("classifies by chart then code digit", () => {
    expect(roleOf("5000 Rent", SEED_ACCOUNTS)).toBe("expense");
    expect(roleOf("1010 Bank — Main", SEED_ACCOUNTS)).toBe("asset");
    expect(roleOf("2999 Mystery", [])).toBe("liability");
    expect(roleOf("4999 Mystery", [])).toBe("income");
  });
  it("P&L and balance sheet agree, BS balances with retained earnings", async () => {
    const sale = await entry("sale", [["1010 Bank — Main", 100000n], ["4000 Sales", -100000n]]);
    const rent = await entry("rent", [["5000 Rent", 30000n], ["1010 Bank — Main", -30000n]]);
    const entries = [sale, rent];
    const pl = profitLoss(entries, SEED_ACCOUNTS);
    expect(pl.totalIncome).toBe(100000n);
    expect(pl.totalExpenses).toBe(30000n);
    expect(pl.netProfit).toBe(70000n);
    const bs = balanceSheet(entries, SEED_ACCOUNTS);
    expect(bs.totalAssets).toBe(70000n);
    expect(bs.retainedEarnings).toBe(70000n);
    expect(bs.balances).toBe(true);
  });
  it("balance sheet still balances after year-end close", async () => {
    const sale = await entry("sale2", [["1010 Bank — Main", 100000n], ["4000 Sales", -100000n]]);
    const close = await entry("close-2026", [["4000 Sales", 100000n], ["3100 Retained earnings", -100000n]]);
    const bs = balanceSheet([sale, close], SEED_ACCOUNTS);
    expect(bs.retainedEarnings).toBe(0n);
    expect(bs.balances).toBe(true);
  });
  it("account ledger running balance", async () => {
    const sale = await entry("sale", [["1010 Bank — Main", 100000n], ["4000 Sales", -100000n]]);
    const rent = await entry("rent", [["5000 Rent", 30000n], ["1010 Bank — Main", -30000n]]);
    const rows = accountLedger([sale, rent], "1010 Bank — Main");
    expect(rows.map((r) => r.running)).toEqual([100000n, 70000n]);
    expect(rows[1]?.credit).toBe(30000n);
  });
});

import { agedPayables, agedReceivables, reportCsv, taxSummary } from "./reports";
import { packFor } from "./tax";
import type { Document } from "./documents";

describe("aging, tax summary, csv", () => {
  it("buckets overdue invoices", () => {
    const doc = (dueDate: string): Document => ({
      id: dueDate, number: "INV-1", kind: "invoice", contact: "Acme",
      date: "2026-01-01", dueDate,
      lines: [{ description: "x", account: "4000 Sales", amountMinor: 10000n }],
      status: "posted", paidMinor: 0n, entrySeq: 1,
    });
    const aging = agedReceivables(
      [doc("2027-01-01"), doc("2026-12-01"), doc("2026-10-01")],
      packFor("PK"), "2026-12-24",
    );
    expect(aging.current).toBe(10000n);
    expect(aging.d30).toBe(10000n);
    expect(aging.d90plus).toBe(10000n);
    expect(aging.d60).toBe(0n);
    const bill = { ...doc("2026-12-01"), kind: "bill" as const };
    expect(agedPayables([bill], packFor("PK"), "2026-12-24").d30).toBe(10000n);
  });
  it("tax summary and csv", async () => {
    const e = await entry("tax", [["1100 Accounts receivable", 11800n], ["4000 Sales", -10000n], ["2100 Tax payable", -1800n]]);
    const withTax = { ...e, lines: [
      e.lines[0]!,
      { ...e.lines[1]!, taxCode: "GST18" },
      { ...e.lines[2]!, isTaxLine: true },
    ] };
    expect(taxSummary([withTax])).toEqual([{ code: "GST18", net: 10000n, tax: 1800n, output: 1800n, input: 0n }]);
    expect(reportCsv([{ account: "4000 Sales", amount: 11800n }], 2))
      .toBe('"Account","Amount"\n"4000 Sales",118.00');
  });
});

import { closingLines, comparativeReport } from "./reports";
import { proofTotals } from "./money";

describe("year-end close", () => {
  it("zeroes income and expense into retained earnings", async () => {
    const sale = await entry("s", [["1010 Bank — Main", 10000n], ["4000 Sales", -10000n]]);
    const rent = await entry("r", [["5000 Rent", 3000n], ["1010 Bank — Main", -3000n]]);
    let n = 0;
    const lines = closingLines([sale, rent], SEED_ACCOUNTS, () => `c-${++n}`);
    expect(proofTotals(lines).balanced).toBe(true);
    const retained = lines.find((l) => l.account.includes("Retained"));
    expect(retained?.amountMinor).toBe(-7000n); // profit 70 to equity credit
    expect(closingLines([], SEED_ACCOUNTS, () => "x")).toEqual([]);
  });
});

describe("report periods", () => {
  it("profit period and balance sheet as at", async () => {
    const jan = await postEntry([], { id: "jan", idempotencyKey: "jan", date: "2026-01-15",
      lockDate: null, currency: "PKR", lines: [
        { id: "1", account: "1010 Bank — Main", description: "", amountMinor: 10000n },
        { id: "2", account: "4000 Sales", description: "", amountMinor: -10000n }] });
    const feb = await postEntry([jan.entry], { id: "feb", idempotencyKey: "feb", date: "2026-02-15",
      lockDate: null, currency: "PKR", lines: [
        { id: "3", account: "5000 Rent", description: "", amountMinor: 3000n },
        { id: "4", account: "1010 Bank — Main", description: "", amountMinor: -3000n }] });
    const entries = [jan.entry, feb.entry];
    expect(profitLoss(entries, SEED_ACCOUNTS, "2026-02-01", "2026-02-28").netProfit).toBe(-3000n);
    expect(balanceSheet(entries, SEED_ACCOUNTS, "2026-01-31").totalAssets).toBe(10000n);
    expect(balanceSheet(entries, SEED_ACCOUNTS, "2026-01-31").balances).toBe(true);
  });
});

describe("aging boundaries and csv escaping", () => {
  it("due today is current and csv quotes are doubled", () => {
    const doc: Document = {
      id: "due-today", number: "INV-2", kind: "invoice", contact: "Acme",
      date: "2026-12-01", dueDate: "2026-12-24",
      lines: [{ description: "x", account: "4000 Sales", amountMinor: 5000n }],
      status: "posted", paidMinor: 0n, entrySeq: 2,
    };
    expect(agedReceivables([doc], packFor("PK"), "2026-12-24").current).toBe(5000n);
    expect(reportCsv([{ account: '4000 "Sales"', amount: -123n }], 2))
      .toBe('"Account","Amount"\n"4000 ""Sales""",-1.23');
    // Currency exponent drives decimals (JPY 0, KWD 3) and headers
    // come from the caller so they follow the interface language.
    expect(reportCsv([{ account: "1010 Bank", amount: 11800n }], 0))
      .toBe('"Account","Amount"\n"1010 Bank",11800');
    expect(reportCsv([{ account: "1010 Bank", amount: 11800n }], 3, ["الحساب", "المبلغ"]))
      .toBe('"الحساب","المبلغ"\n"1010 Bank",11.800');
  });
});

describe("comparative report", () => {
  it("shows change by account", () => {
    expect(comparativeReport(new Map([["4000", 10n]]), new Map([["4000", 7n]]))[0]?.changeMinor).toBe(3n);
  });
});
