// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { closeChecklist, closeReady } from "./close-checklist";
import { packFor } from "./tax";
describe("close checklist", () => {
  it("flags drafts, unmatched bank and tax", () => {
    const entries = [{ seq: 1, date: "2026-12-01", lines: [
      { account: "1010 Bank — Main", description: "", amountMinor: 11800n },
      { account: "4000 Sales", description: "", amountMinor: -10000n },
      { account: "2100 Tax payable", description: "", amountMinor: -1800n },
    ] }] as never;
    const docs = [{ id: "1", number: "INV-1", kind: "invoice", contact: "A",
      date: "2026-12-01", dueDate: "2026-12-31", status: "draft", paidMinor: 0n,
      entrySeq: null, lines: [] }] as never;
    const bank = [{ id: "b", date: "2026-12-01", description: "Fee",
      amountMinor: -100n, matchedEntrySeq: null }];
    const checks = closeChecklist(entries, docs, bank, packFor("PK"), "2026-12-27");
    expect(checks[0]?.ok).toBe(true);
    expect(closeReady(checks)).toBe(false);
    expect(checks.filter((c) => !c.ok)).toHaveLength(3);
  });
});
