// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { initialJournal, journalReducer, validateLines, type JournalLine } from "./journal";
import { generateAccounts, rankAccounts, SEED_ACCOUNTS } from "./accounts";
import { uuidv7 } from "./id";
import { proofTotals } from "./money";

const line = (id: string, amountMinor: bigint, account = "5000 Rent"): JournalLine =>
  ({ id, account, description: "", amountMinor });

describe("journal reducer", () => {
  it("edits keep untouched line references (memoised rows stay cheap)", () => {
    const s0 = initialJournal([line("a", 100n), line("b", -100n)]);
    const s1 = journalReducer(s0, { type: "setAmount", id: "a", amountMinor: 200n });
    expect(s1.lines[0]?.amountMinor).toBe(200n);
    expect(s1.lines[1]).toBe(s0.lines[1]);
  });
  it("Alt+B fillDifference balances explicitly, and only that line moves", () => {
    const s0 = initialJournal([line("a", 85000n), line("b", 0n), line("c", -1000n)]);
    const s1 = journalReducer(s0, { type: "fillDifference", id: "b" });
    expect(s1.lines[1]?.amountMinor).toBe(-84000n);
    expect(proofTotals(s1.lines).balanced).toBe(true);
  });
  it("duplicate, add, remove, undo, redo", () => {
    let s = initialJournal([line("a", 100n)]);
    s = journalReducer(s, { type: "duplicateLine", id: "a", newId: "a2" });
    expect(s.lines).toHaveLength(2);
    s = journalReducer(s, { type: "addLine", line: line("b", -200n), afterId: "a2" });
    expect(s.lines.map((l) => l.id)).toEqual(["a", "a2", "b"]);
    s = journalReducer(s, { type: "removeLine", id: "a2" });
    expect(s.lines.map((l) => l.id)).toEqual(["a", "b"]);
    s = journalReducer(s, { type: "undo" });
    expect(s.lines.map((l) => l.id)).toEqual(["a", "a2", "b"]);
    s = journalReducer(s, { type: "redo" });
    expect(s.lines.map((l) => l.id)).toEqual(["a", "b"]);
    // A fresh edit clears the redo stack.
    s = journalReducer(s, { type: "undo" });
    s = journalReducer(s, { type: "setAmount", id: "a", amountMinor: 5n });
    expect(journalReducer(s, { type: "redo" })).toBe(s);
  });
  it("never removes the last line", () => {
    const s = initialJournal([line("a", 0n)]);
    expect(journalReducer(s, { type: "removeLine", id: "a" })).toBe(s);
  });
  it("validation flags missing account and zero amount separately", () => {
    const issues = validateLines([line("a", 100n, ""), line("b", 0n), line("c", -100n)]);
    expect(issues.map((i) => i.id)).toEqual(["a", "b"]);
  });
  it("property: fillDifference always balances any journal", () => {
    fc.assert(fc.property(
      fc.array(fc.bigInt({ min: -(10n ** 12n), max: 10n ** 12n }), { minLength: 1, maxLength: 30 }),
      (amounts) => {
        const lines = amounts.map((a, i) => line(`l${i}`, a));
        lines.push(line("plug", 0n));
        const s = journalReducer(initialJournal(lines), { type: "fillDifference", id: "plug" });
        expect(proofTotals(s.lines).difference).toBe(0n);
      },
    ));
  });
});

describe("account ranking", () => {
  it("exact code beats prefix beats name", () => {
    expect(rankAccounts(SEED_ACCOUNTS, "1010")[0]?.name).toBe("Bank — Main");
    expect(rankAccounts(SEED_ACCOUNTS, "10")[0]?.code).toBe("1000");
    expect(rankAccounts(SEED_ACCOUNTS, "rent")[0]?.code).toBe("5000");
    expect(rankAccounts(SEED_ACCOUNTS, "bnk")[0]?.code).toBe("1010"); // fuzzy
  });
  it("recent use breaks ties and leads an empty query", () => {
    const ranked = rankAccounts(SEED_ACCOUNTS, "", ["5000 Rent"]);
    expect(ranked[0]?.code).toBe("5000");
  });
  it("ranks over 10,000 accounts and finds the exact code", () => {
    const many = generateAccounts(10_000);
    rankAccounts(many, "warmup"); // index is prebuilt at load in the app
    const runs: number[] = [];
    let ranked = rankAccounts(many, "10999");
    for (let i = 0; i < 7; i++) {
      const start = performance.now();
      ranked = rankAccounts(many, "10999");
      runs.push(performance.now() - start);
    }
    const elapsed = runs.sort((a, b) => a - b)[3]!; // median, load-proof
    expect(ranked[0]?.code).toBe("10999");
    expect(elapsed).toBeLessThan(50);
  });
});

describe("uuidv7", () => {
  it("has version 7, variant bits, and sorts by time", () => {
    const a = uuidv7(1_700_000_000_000);
    const b = uuidv7(1_700_000_001_000);
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(a < b).toBe(true);
    expect(uuidv7()).not.toBe(uuidv7());
  });
});

import { SEED_ACCOUNTS } from "./accounts";
describe("seed chart audit", () => {
  it("no duplicate account codes", () => {
    const codes = SEED_ACCOUNTS.map((a) => a.code);
    expect(new Set(codes).size).toBe(codes.length);
  });
});
