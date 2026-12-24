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
