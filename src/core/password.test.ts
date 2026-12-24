// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS server module
import { hashPassword, verifyPassword } from "../../server/password.mjs";
describe("password KDF", () => {
  it("scrypt salted hash verifies only correct password", () => {
    const stored = hashPassword("correct horse") as string;
    expect(stored.startsWith("scrypt$32768$8$1$")).toBe(true);
    expect(stored).not.toContain("correct horse");
    expect(verifyPassword("correct horse", stored)).toBe(true);
    expect(verifyPassword("wrong", stored)).toBe(false);
    expect(hashPassword("correct horse")).not.toBe(stored);
  });
});
