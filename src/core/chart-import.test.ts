// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { parseChartCsv, roleForCode } from "./chart-import";
describe("chart import", () => {
  it("parses, infers role, skips duplicates", () => {
    const { accounts, errors } = parseChartCsv(
      "code,name,role\n6100,Marketing,expense\n1010,Bank duplicate,\nbad,row,",
      [{ code: "1010", name: "Bank", role: "cash" }]);
    expect(accounts).toEqual([{ code: "6100", name: "Marketing", role: "expense" }]);
    expect(errors).toHaveLength(2);
  });
  it("role aliases, seed ranges, unknown and singleton roles", () => {
    expect(roleForCode("1010")).toBe("cash");
    expect(roleForCode("1100")).toBe("ar_control");
    expect(roleForCode("1200")).toBe("inventory");
    expect(roleForCode("2000")).toBe("ap_control");
    const { accounts, errors } = parseChartCsv(
      "code,name,role\n6100,Marketing,Expenses\n6200,Ads,banana\n1150,Receivables 2,Accounts receivable\n01010,Shadow bank,cash\n6300,  Spaced name  , expense ",
      [{ code: "1010", name: "Bank", role: "cash" }, { code: "1100", name: "AR", role: "ar_control" }]);
    expect(accounts).toEqual([
      { code: "6100", name: "Marketing", role: "expense" },
      { code: "6300", name: "Spaced name", role: "expense" },
    ]);
    expect(errors).toEqual([
      "Row 3: unknown role banana, skipped",
      "Row 4: role ar_control already exists, skipped",
      "Row 5: code 01010 already exists, skipped",
    ]);
  });
});
