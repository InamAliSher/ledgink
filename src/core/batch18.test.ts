// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { perfBudget, screenAudit, securityCheck } from "./batch18";
describe("batch18 audit", () => {
  it("screens perf security", () => {
    expect(screenAudit(["dashboard","journal","invoices","bank","reports"]).missing).toEqual([]);
    expect(perfBudget(128).ok).toBe(true);
    expect(securityCheck(["Content-Security-Policy","X-Robots-Tag"])).toEqual([]);
  });
});
