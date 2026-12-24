// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { revaluationLines, revaluations } from "./fx-revaluation";
import { packFor } from "./tax";
describe("fx revaluation", () => {
  it("invoice gain when rate rises, lines balance", () => {
    const doc = { id: "1", number: "INV-1", kind: "invoice", contact: "A", date: "2026-12-01",
      dueDate: "2026-12-31", status: "posted", paidMinor: 0n, entrySeq: 1,
      currency: "USD", rate: "278.50",
      lines: [{ id: "l", description: "Work", amountMinor: 10000n }] } as never;
    const rows = revaluations([doc], packFor("PK"), "USD", "285.00");
    expect(rows[0]!.diffMinor).toBe(65000n);
    const lines = revaluationLines(rows, "285.00", () => "x");
    expect(lines.reduce((n, l) => n + l.amountMinor, 0n)).toBe(0n);
  });
});
