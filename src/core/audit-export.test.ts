// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { activityCsv, auditCsv } from "./audit-export";
describe("audit export", () => {
  it("exports every line with hash chain fields", () => {
    const entries = [{ seq: 1, date: "2026-12-01", currency: "PKR", hash: "abc", prevHash: "0".repeat(64),
      reversesSeq: null, lines: [{ account: "5000 Rent", description: "Rent, Dec", amountMinor: 100n }] }] as never[];
    const csv = auditCsv(entries);
    expect(csv).toContain('"Rent, Dec"');
    expect(csv).toContain("abc");
    expect(activityCsv([{ at: "2026-12-01T00:00:00Z", text: "Posted" }])).toContain("Posted");
  });
});
