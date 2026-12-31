// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { postEntry, reversalLines, verifyChain } from "./ledger";
import { deserializeState, serializeState } from "./storage";
import { docPostingLines, type Document } from "./documents";
import { receivingLines } from "./receiving";
import { packFor } from "./tax";
import { cogsLines, weightedAverageCost } from "./inventory";
import { taxSummary } from "./reports";
import { matchBankLines } from "./bank";
import { relayRoom } from "./relay";
const doc = (over: Partial<Document>): Document => ({ id: "d1", number: "PO-1", kind: "po", contact: "City", date: "2026-12-01", dueDate: "2026-12-31", status: "draft", paidMinor: 0n, entrySeq: null, lines: [{ description: "Stock", account: "5000 Rent", amountMinor: 10000n, taxCode: "GST18" }], ...over });
describe("deep audit fixes", () => {
  it("receiving uses GRNI net, bill clears GRNI and credits AP once", () => {
    const recv = receivingLines(doc({}), packFor("PK"), () => "x");
    expect(recv[0]?.amountMinor).toBe(10000n);
    expect(recv[1]?.account).toContain("Goods received");
    const bill = docPostingLines(doc({ kind: "bill", received: true }), packFor("PK"), () => "y");
    expect(bill.some((l) => l.account.includes("Goods received") && l.amountMinor === 10000n)).toBe(true);
    expect(bill.filter((l) => l.account.includes("Accounts payable"))).toHaveLength(1);
    expect(bill.reduce((n, l) => n + l.amountMinor, 0n)).toBe(0n);
  });
  it("COGS and weighted average", () => {
    const item = { id: "i", sku: "W", name: "Widget", quantity: 10, unitCostMinor: 100n };
    expect(cogsLines(item, 2, () => "x")[0]?.amountMinor).toBe(200n);
    expect(() => cogsLines(item, 11, () => "x")).toThrow(/Insufficient/);
    expect(weightedAverageCost(item, 10, 200n)).toBe(150n);
  });
  it("FX fields survive storage and hash tamper breaks chain", async () => {
    const { entry } = await postEntry([], { id: "e1", idempotencyKey: "k1", date: "2026-12-01", currency: "PKR", lines: [
      { id: "a", account: "1010 Bank — Main", description: "fx", amountMinor: 28000n, foreignMinor: 100n, fxRate: "280" },
      { id: "b", account: "4000 Sales", description: "fx", amountMinor: -28000n, foreignMinor: -100n, fxRate: "280" }] });
    expect(reversalLines(entry, () => "r")[0]?.foreignMinor).toBe(-100n);
    const tampered = { ...entry, lines: entry.lines.map((l, i) => i === 0 ? { ...l, foreignMinor: 999n } : l) };
    expect((await verifyChain([tampered])).ok).toBe(false);
    expect((await verifyChain([{ ...entry, seq: 5 }])).ok).toBe(false);
  });
  it("company and rev round-trip in bundle", () => {
    const json = serializeState({ company: "Acme", rev: 7, writer: "tab1", lines: [], entries: [], accounts: [], recent: [], country: "PK", currency: "PKR", date: "2026-12-01", lockDate: null, attachments: [], documents: [], contacts: [], bankLines: [], templates: [], activity: [], items: [], assets: [], budgets: [], projects: [], role: "owner", bankRules: [], recurringInvoices: [], status: "draft", draftId: "d", reversesSeq: null });
    const restored = deserializeState(json);
    expect(restored?.company).toBe("Acme"); expect(restored?.rev).toBe(7);
    expect(relayRoom("Acme")).not.toBe(relayRoom("Beta"));
  });
  it("tax summary nets reversals and attributes by own code", async () => {
    const mk = async (id: string, sign: bigint, prev: never[]) => (await postEntry(prev, { id, idempotencyKey: id, date: "2026-12-01", currency: "PKR", lines: [
      { id: "a", account: "1100 Accounts receivable", description: "", amountMinor: sign * 11800n },
      { id: "b", account: "4000 Sales", description: "", amountMinor: sign * -10000n, taxCode: "GST18" },
      { id: "c", account: "2100 Tax payable", description: "", amountMinor: sign * -1800n, taxCode: "GST18", isTaxLine: true }] })).entry;
    const sale = await mk("s1", 1n, []);
    const reversal = await mk("s2", -1n, [sale] as never[]);
    expect(taxSummary([sale, reversal])).toEqual([{ code: "GST18", net: 0n, tax: 0n, output: 1800n, input: 1800n }]);
  });
  it("bank matching prefers date and counterparty", async () => {
    const mk = async (id: string, date: string, desc: string, prev: never[]) => (await postEntry(prev, { id, idempotencyKey: id, date, currency: "PKR", lines: [
      { id: "a", account: "1010 Bank — Main", description: desc, amountMinor: 5000n },
      { id: "b", account: "4000 Sales", description: desc, amountMinor: -5000n }] })).entry;
    const far = await mk("f", "2026-11-01", "Other", []);
    const near = await mk("n", "2026-12-02", "Acme payment", [far] as never[]);
    const matched = matchBankLines([{ id: "b1", date: "2026-12-01", description: "Acme payment", amountMinor: 5000n, matchedEntrySeq: null }], [far, near], "1010 Bank — Main");
    expect(matched[0]?.matchedEntrySeq).toBe(near.seq);
  });
});
