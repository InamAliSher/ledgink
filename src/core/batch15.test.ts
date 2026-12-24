// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import {
  accountingCheck, captureApprove, comparativeReport, importerRoundtrip,
  serverApiPlan, urduCompleteness,
} from "./batch15";
describe("batch15", () => {
  it("comparative importer urdu server capture accounting", () => {
    expect(comparativeReport(new Map([["4000", 10n]]), new Map([["4000", 7n]]))[0]?.changeMinor).toBe(3n);
    expect(importerRoundtrip("Date,Amount\n2026-01-01,10").rowCount).toBe(1);
    expect(urduCompleteness({ a: "x" }, { h: "y" }).missing).toEqual([]);
    expect(serverApiPlan("https://example.com").mode).toBe("optional");
    expect(() => serverApiPlan("http://example.com")).toThrow();
    expect(captureApprove([{ id: "1", status: "pending" }], "1", true)[0]?.status).toBe("approved");
    expect(accountingCheck([{ amountMinor: 5n }, { amountMinor: -5n }]).balanced).toBe(true);
  });
});
