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
});
