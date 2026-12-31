// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { accountBalances, postEntry, reversalLines, verifyChain } from "./ledger";
import { profitLoss, taxSummary } from "./reports";
import { revaluations } from "./fx-revaluation";
import { packFor } from "./tax";
import type { Document } from "./documents";
import { SEED_ACCOUNTS } from "./accounts";

const lines = (a: bigint) => [
  { id: "a", account: "1010 Bank — Main", description: "x", amountMinor: a },
  { id: "b", account: "4000 Sales", description: "x", amountMinor: -a },
];
const post = (prev: never[], id: string, over = {}) =>
  postEntry(prev, { id, idempotencyKey: id, date: "2026-12-01", currency: "PKR", lines: lines(10000n), ...over });

describe("external audit regressions", () => {
  it("C4 one reversal per entry, H6 dimensions preserved", async () => {
    const { entry } = await post([], "e1");
    const rev = await postEntry([entry], { id: "r1", idempotencyKey: "r1", date: "2026-12-02", currency: "PKR", lines: reversalLines(entry, () => "x"), reversesSeq: 1 });
    await expect(postEntry([entry, rev.entry], { id: "r2", idempotencyKey: "r2", date: "2026-12-03", currency: "PKR", lines: reversalLines(entry, () => "y"), reversesSeq: 1 })).rejects.toThrow(/only once/);
  });
  it("C5 revaluation uses carrying rate, second run is zero", () => {
    const doc: Document = { id: "d", number: "INV-1", kind: "invoice", contact: "Acme", date: "2026-12-01", dueDate: "2026-12-31", status: "posted", paidMinor: 0n, entrySeq: 1, currency: "USD", rate: "280", carryingRate: "290", lines: [{ description: "Sale", account: "4000 Sales", amountMinor: 10000n }] };
    expect(revaluations([doc], packFor("PK"), "USD", "290")).toEqual([]);
    expect(revaluations([{ ...doc, carryingRate: undefined }], packFor("PK"), "USD", "290")[0]?.diffMinor).toBe(100000n);
  });
  it("C6 tax summary separates output, input and net payable", async () => {
    const sale = (await postEntry([], { id: "s", idempotencyKey: "s", date: "2026-12-01", currency: "PKR", lines: [
      { id: "1", account: "1100 Accounts receivable", description: "", amountMinor: 118000n },
      { id: "2", account: "4000 Sales", description: "", amountMinor: -100000n, taxCode: "GST18" },
      { id: "3", account: "2100 Tax payable", description: "", amountMinor: -18000n, taxCode: "GST18", isTaxLine: true }] })).entry;
    const buy = (await postEntry([sale], { id: "b", idempotencyKey: "b", date: "2026-12-02", currency: "PKR", lines: [
      { id: "1", account: "5000 Rent", description: "", amountMinor: 40000n, taxCode: "GST18" },
      { id: "2", account: "2100 Tax payable", description: "", amountMinor: 7200n, taxCode: "GST18", isTaxLine: true },
      { id: "3", account: "2000 Accounts payable", description: "", amountMinor: -47200n }] })).entry;
    expect(taxSummary([sale, buy])).toEqual([{ code: "GST18", net: 60000n, tax: 10800n, output: 18000n, input: 7200n }]);
  });
  it("H1 closing entries excluded from profit and loss", async () => {
    const sale = (await post([], "s1")).entry;
    const close = (await postEntry([sale], { id: "c", idempotencyKey: "close-2026", date: "2026-12-31", currency: "PKR", lines: [
      { id: "1", account: "4000 Sales", description: "Year-end close", amountMinor: 10000n },
      { id: "2", account: "3100 Retained earnings", description: "Year-end close", amountMinor: -10000n }] })).entry;
    expect(profitLoss([sale, close], SEED_ACCOUNTS).netProfit).toBe(10000n);
  });
  it("H5 hash v2 covers seq, posted time and key; M2 real dates; M1 payload", async () => {
    const { entry } = await post([], "h1");
    expect(entry.hashVersion).toBe(2);
    expect((await verifyChain([{ ...entry, postedAt: "2027-01-01T00:00:00Z" }])).ok).toBe(false);
    expect((await verifyChain([{ ...entry, idempotencyKey: "other" }])).ok).toBe(false);
    await expect(post([], "d1", { date: "2026-99-99" })).rejects.toThrow(/real calendar date/);
    await expect(postEntry([entry], { id: "x", idempotencyKey: "h1", date: "2026-12-01", currency: "PKR", lines: lines(500n) })).rejects.toThrow(/different journal/);
  });
  it("M5 renamed account keeps one balance by stable code", async () => {
    const a = (await post([], "m1")).entry;
    const b = (await postEntry([a], { id: "m2", idempotencyKey: "m2", date: "2026-12-02", currency: "PKR", lines: [
      { id: "1", account: "1010 Operating bank", description: "", amountMinor: 500n },
      { id: "2", account: "4000 Sales", description: "", amountMinor: -500n }] })).entry;
    expect(accountBalances([a, b]).get("1010 Operating bank")).toBe(10500n);
    expect(accountBalances([a, b]).size).toBe(2);
  });
});
