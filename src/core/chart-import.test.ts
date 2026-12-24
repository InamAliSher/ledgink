// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { parseChartCsv } from "./chart-import";
describe("chart import", () => {
  it("parses, infers role, skips duplicates", () => {
    const { accounts, errors } = parseChartCsv(
      "code,name,role\n6100,Marketing,expense\n1010,Bank duplicate,\nbad,row,",
      [{ code: "1010", name: "Bank", role: "cash" }]);
    expect(accounts).toEqual([{ code: "6100", name: "Marketing", role: "expense" }]);
    expect(errors).toHaveLength(2);
  });
});
