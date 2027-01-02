// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import {
  accountBalances, backdateWarning, postEntry, postingProblems, reversalLines, verifyChain,
  type PostedEntry,
} from "./ledger";
import type { JournalLine } from "./journal";

const lines = (a: bigint): JournalLine[] => [
  { id: "l1", account: "5000 Rent", description: "December", amountMinor: a },
  { id: "l2", account: "1010 Bank — Main", description: "", amountMinor: -a },
];
const input = (key: string, a = 8500000n) =>
  ({ id: `entry-${key}`, idempotencyKey: key, date: "2026-12-23", currency: "PKR", lines: lines(a) });

describe("posting", () => {
  it("posts a balanced journal with seq, hash and genesis prev", async () => {
    const { entry, duplicate } = await postEntry([], input("k1"));
    expect(duplicate).toBe(false);
    expect(entry.seq).toBe(1);
    expect(entry.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(entry.prevHash).toBe("0".repeat(64));
    expect(Object.isFrozen(entry)).toBe(true);
    expect(Object.isFrozen(entry.lines)).toBe(true);
  });
  it("refuses unbalanced, one-line, zero and account-less journals", async () => {
    await expect(postEntry([], { ...input("k"), lines: lines(100n).slice(0, 1) })).rejects.toThrow();
    const unbalanced = lines(100n);
    unbalanced[1] = { ...unbalanced[1]!, amountMinor: -99n };
    await expect(postEntry([], { ...input("k"), lines: unbalanced })).rejects.toThrow(/unbalanced/);
    expect(postingProblems(lines(0n))).toContain("Journal total is zero");
  });
  it("idempotency: same key posts once, however many clicks", async () => {
    const first = await postEntry([], input("same"));
    const second = await postEntry([first.entry], input("same"));
    expect(second.duplicate).toBe(true);
    expect(second.entry).toBe(first.entry);
  });
  it("chain links and verifies; tampering breaks it at the right seq", async () => {
    const e1 = (await postEntry([], input("a"))).entry;
    const e2 = (await postEntry([e1], input("b", 100n))).entry;
    expect(e2.prevHash).toBe(e1.hash);
    expect(await verifyChain([e1, e2])).toEqual({ ok: true, brokenAtSeq: null });
    const tampered: PostedEntry = {
      ...e1,
      lines: e1.lines.map((l, i) => (i === 0 ? { ...l, amountMinor: 1n } : l)),
    };
    expect(await verifyChain([tampered, e2])).toEqual({ ok: false, brokenAtSeq: 1 });
  });
  it("reversal cancels the original in account balances", async () => {
    const e1 = (await postEntry([], input("orig"))).entry;
    let n = 0;
    const reversal = reversalLines(e1, () => `r${n++}`);
    expect(reversal[0]?.description).toContain("Reversal of #1");
    const e2 = (await postEntry([e1], {
      id: "entry-rev", idempotencyKey: "rev", date: "2026-12-24", currency: "PKR",
      lines: reversal, reversesSeq: 1,
    })).entry;
    const balances = accountBalances([e1, e2]);
    expect(balances.get("5000 Rent")).toBe(0n);
    expect(balances.get("1010 Bank — Main")).toBe(0n);
    expect(await verifyChain([e1, e2])).toEqual({ ok: true, brokenAtSeq: null });
  });
  it("blank trailing lines are dropped, not posted", async () => {
    const withBlank = [...lines(500n), { id: "x", account: "", description: "", amountMinor: 0n }];
    const { entry } = await postEntry([], { ...input("blank"), lines: withBlank });
    expect(entry.lines).toHaveLength(2);
  });
});

describe("period lock and backdating", () => {
  it("refuses posting on or before the lock date", async () => {
    await expect(postEntry([], { ...input("lock"), lockDate: "2026-12-23" }))
      .rejects.toThrow(/Period locked/);
    const ok = await postEntry([], { ...input("open"), date: "2026-12-24", lockDate: "2026-12-23" });
    expect(ok.entry.date).toBe("2026-12-24");
  });
  it("warns on backdating before the latest posted entry", async () => {
    const e1 = (await postEntry([], input("a"))).entry;
    expect(backdateWarning([e1], "2026-12-01")).toMatch(/Backdated/);
    expect(backdateWarning([e1], "2026-12-23")).toBeNull();
    expect(backdateWarning([], "2026-12-01")).toBeNull();
  });
});

describe("immutable account id", () => {
  it("stamps account code at posting", async () => {
    const { entry } = await postEntry([], input("acct"));
    expect(entry.lines[0]?.accountId).toBe("5000");
    expect(entry.lines[1]?.accountId).toBe("1010");
  });
});

describe("early-year journal dates", () => {
  it("0099-01-15 is a real date, not 1999 or an error", async () => {
    const { entry } = await postEntry([], { ...input("early"), date: "0099-01-15" });
    expect(entry.date).toBe("0099-01-15");
    await expect(postEntry([], { ...input("early-bad"), date: "0099-02-31" }))
      .rejects.toThrow(/real calendar date/);
  });
});
