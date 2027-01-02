// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
// @ts-expect-error node types are not bundled; vitest runs this in node
import { readFileSync } from "node:fs";
import { ledginkStorageKeys } from "./demo-reset";
describe("demo reset storage keys", () => {
  it("clears every owned prefix and leaves unrelated keys", () => {
    expect(ledginkStorageKeys([
      "ledgink.v1", "ledgink.companies", "paymentLink", "paymentLink.Acme",
      "employees.Acme", "leave.Acme", "other-app", "employeeNotes",
    ])).toEqual([
      "ledgink.v1", "ledgink.companies", "paymentLink", "paymentLink.Acme",
      "employees.Acme", "leave.Acme",
    ]);
  });
  it("app reset awaits IndexedDB deletion and clears session storage", () => {
    const app = readFileSync("src/app/App.tsx", "utf8");
    expect(app).toContain("ledginkStorageKeys(Object.keys(localStorage))");
    expect(app).toContain("ledginkStorageKeys(Object.keys(sessionStorage))");
    expect(app).toContain("await deleteDatabase(");
    expect(app).not.toContain('k.startsWith("ledgink")');
  });
});
