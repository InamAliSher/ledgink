// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { parseTimesheet, timesheetAmountMinor } from "./timesheet";
describe("timesheet", () => {
  it("parses rows and exact amounts", () => {
    const { rows, errors } = parseTimesheet("description,hours,rate\nBookkeeping,7.5,2000\nBad,0,10");
    expect(rows).toHaveLength(1);
    expect(errors).toHaveLength(1);
    expect(timesheetAmountMinor("7.5", 200000n)).toBe(1500000n);
  });
});
