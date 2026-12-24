// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { canManage, canPost } from "./roles";
describe("roles", () => {
  it("viewer cannot post, only owner manages", () => {
    expect(canPost("viewer")).toBe(false);
    expect(canPost("bookkeeper")).toBe(true);
    expect(canManage("bookkeeper")).toBe(false);
    expect(canManage("owner")).toBe(true);
  });
});
