// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { peppolReadiness, peppolScore } from "./peppol";
describe("peppol", () => {
  it("checks ids and lines", () => {
    const doc = { number: "INV-1", date: "2026-12-24", dueDate: "2027-01-23",
      lines: [{ description: "Work", taxCode: "GST" }] } as never;
    const checks = peppolReadiness(doc, "My Books", "0151:123", "0151:456");
    expect(peppolScore(checks)).toBe(88);
    expect(checks.at(-1)?.ok).toBe(false);
  });
});

describe("peppol score and vacuous checks", () => {
  it("no checks scores 0, never NaN", () => {
    expect(peppolScore([])).toBe(0);
    expect(Number.isNaN(peppolScore([]))).toBe(false);
  });
  it("an invoice with no lines passes neither line check", () => {
    const doc = { number: "INV-1", date: "2026-12-24", dueDate: "2027-01-23", lines: [] } as never;
    const checks = peppolReadiness(doc, "My Books", "0151:123", "0151:456");
    expect(checks.find((c) => c.label === "Lines with descriptions")?.ok).toBe(false);
    expect(checks.find((c) => c.label === "Tax code on lines")?.ok).toBe(false);
  });
  it("impossible or reversed dates and blank fields are not ready", () => {
    const base = { number: "INV-1", lines: [{ description: "Work", taxCode: "GST" }] };
    const bad = peppolReadiness({ ...base, date: "2027-02-31", dueDate: "2027-03-01" } as never, "My Books", "0151:123", "0151:456");
    expect(bad.find((c) => c.label === "Issue and due dates")?.ok).toBe(false);
    const reversed = peppolReadiness({ ...base, date: "2027-01-23", dueDate: "2026-12-24" } as never, "My Books", "0151:123", "0151:456");
    expect(reversed.find((c) => c.label === "Issue and due dates")?.ok).toBe(false);
    const blank = peppolReadiness({ ...base, number: "  ", date: "2026-12-24", dueDate: "2027-01-23" } as never, " ", "0151:123", "0151:456");
    expect(blank.find((c) => c.label === "Invoice number")?.ok).toBe(false);
    expect(blank.find((c) => c.label === "Supplier name")?.ok).toBe(false);
  });
});
