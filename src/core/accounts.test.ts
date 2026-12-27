// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { accountRoleLabel } from "./accounts";
describe("account role labels", () => {
  it("human labels, unknown passes through", () => {
    expect(accountRoleLabel("ar_control")).toBe("Receivables control");
    expect(accountRoleLabel("custom_role")).toBe("custom_role");
  });
});
