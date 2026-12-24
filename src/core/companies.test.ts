// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { idbKeyFor, slugify, storageKeyFor } from "./companies";
describe("companies", () => {
  it("default books keep the original key, others are isolated", () => {
    expect(storageKeyFor("My books")).toBe("ledgink.v1");
    expect(storageKeyFor("Acme Pty Ltd")).toBe("ledgink.v1.acme-pty-ltd");
    expect(idbKeyFor("Acme Pty Ltd")).toBe("v1.acme-pty-ltd");
    expect(slugify("  Urdu Books! ")).toBe("urdu-books");
  });
});
