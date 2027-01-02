// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import {
  aiProposeOnly, cashflowScenarios, CHART_TEMPLATES, mergeCommands,
  migrationPreview, payPagePayload, timingProxy,
} from "./setup-tools";

describe("setup tools", () => {
  it("chart templates and migration preview", () => {
    expect(CHART_TEMPLATES.retail!.length).toBeGreaterThan(2);
    expect(migrationPreview("xero", "Date,Description,Amount\n2026-01-01,Sale,10").ready).toBe(true);
    expect(migrationPreview("wave", "foo,bar\n1,2").ready).toBe(false);
  });
  it("pay page, scenarios, ai propose only", () => {
    expect(payPagePayload("INV-1", 1000n, "https://pay.example").qrText).toContain("INV-1");
    expect(payPagePayload("INV-1", 1000n, "http://bad").qrText).toBe("");
    expect(cashflowScenarios(0n, 100n)[0]!.weeks).toHaveLength(13);
    expect(aiProposeOnly("monthly rent").account).toContain("Rent");
  });
  it("sync merge two devices and timing proxy", () => {
    const merged = mergeCommands(
      [{ id: "1", device: "phone", clock: 2, kind: "post", payload: "a" }],
      [{ id: "1", device: "phone", clock: 2, kind: "post", payload: "a" },
       { id: "2", device: "laptop", clock: 1, kind: "post", payload: "b" }]);
    expect(merged.map((c) => c.id)).toEqual(["2", "1"]);
    expect(timingProxy(20, 50).note).toContain("human");
  });
  it("pay page link border and exact scenarios", () => {
    expect(payPagePayload("INV-1", 1000n, "https://user:secret@pay.example/x").qrText).toBe("");
    expect(payPagePayload("INV-1", 0n, "https://pay.example/x").qrText).toBe("");
    expect(payPagePayload("  ", 1000n, "https://pay.example/x").qrText).toBe("");
    const url = new URL(payPagePayload("INV 1", 1000n, "https://pay.example/x?ref=a#frag").qrText);
    expect(url.searchParams.get("ref")).toBe("a");
    expect(url.searchParams.get("invoice")).toBe("INV 1");
    expect(url.searchParams.get("amount")).toBe("1000");
    expect(url.hash).toBe("#frag");
    // Exact cumulative rounding: 1/week upside is 15.6 over 13 weeks.
    expect(cashflowScenarios(0n, 1n).map((s) => s.endingMinor)).toEqual([13n, 16n, 9n]);
    // A losing week loses less on the upside, more on the downside.
    expect(cashflowScenarios(0n, -100n).map((s) => s.endingMinor)).toEqual([-1300n, -910n, -1560n]);
  });
});

import { MAX_MIGRATION_PREVIEW_ROWS } from "./setup-tools";
describe("migration preview caps", () => {
  it("caps rows and reports truncation", () => {
    const csv = "Date,Description,Amount\n" + Array.from(
      { length: MAX_MIGRATION_PREVIEW_ROWS + 3 },
      () => "2027-01-01,Sale,10").join("\n");
    const preview = migrationPreview("xero", csv);
    expect(preview.rows).toBe(MAX_MIGRATION_PREVIEW_ROWS);
    expect(preview.truncated).toBe(true);
    expect(migrationPreview("xero", "Date,Description,Amount\n2027-01-01,Sale,10").truncated)
      .toBe(false);
  });
});
