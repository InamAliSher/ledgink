// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { accountRoleLabel, roleAccountCode, roleAccountLabel } from "./accounts";
describe("account role labels", () => {
  it("human labels, unknown passes through", () => {
    expect(accountRoleLabel("ar_control")).toBe("Receivables control");
    expect(accountRoleLabel("custom_role")).toBe("custom_role");
  });
});

describe("role account resolution", () => {
  const chart = [{ code: "6100", name: "Payroll costs", role: "expense" }, { code: "6200", name: "Old", role: "expense", archived: true }];
  it("renumbered chart wins, fallback otherwise", () => {
    expect(roleAccountLabel(chart, "expense", "5100 Salaries")).toBe("6100 Payroll costs");
    expect(roleAccountCode(chart, "expense", "5100")).toBe("6100");
    expect(roleAccountLabel([], "expense", "5100 Salaries")).toBe("5100 Salaries");
    expect(roleAccountLabel(undefined, "expense", "5100 Salaries")).toBe("5100 Salaries");
  });
});
