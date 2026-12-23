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
  it("account ledger running balance", async () => {
    const sale = await entry("sale", [["1010 Bank — Main", 100000n], ["4000 Sales", -100000n]]);
    const rent = await entry("rent", [["5000 Rent", 30000n], ["1010 Bank — Main", -30000n]]);
    const rows = accountLedger([sale, rent], "1010 Bank — Main");
    expect(rows.map((r) => r.running)).toEqual([100000n, 70000n]);
    expect(rows[1]?.credit).toBe(30000n);
  });
});
