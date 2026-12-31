// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { idbKeyFor, legacyStorageKeyFor, slugify, storageKeyFor } from "./companies";
describe("companies", () => {
  it("default books keep the original key, others are isolated", () => {
    expect(storageKeyFor("My books")).toBe("ledgink.v1");
    expect(storageKeyFor("Acme Pty Ltd")).toMatch(/^ledgink\.v1\.acme-pty-ltd-/);
    expect(idbKeyFor("Acme Pty Ltd")).toMatch(/^v1\.acme-pty-ltd-/);
    expect(slugify("  Urdu Books! ")).toBe("urdu-books");
    expect(legacyStorageKeyFor("Acme Pty Ltd")).toBe("ledgink.v1.acme-pty-ltd");
  });
  it("slug collisions never share a key", () => {
    expect(storageKeyFor("A B")).not.toBe(storageKeyFor("A-B"));
    expect(storageKeyFor("میری کتابیں")).not.toBe(storageKeyFor("دوسری کمپنی"));
  });
});
