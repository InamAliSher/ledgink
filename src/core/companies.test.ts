// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { idbKeyFor, legacyStorageKeyFor, parseCompanies, slugify, storageKeyFor, validCompanyName } from "./companies";
describe("companies", () => {
  it("default books keep the original key, others are isolated", () => {
    expect(storageKeyFor("My books")).toBe("ledgink.v1");
    expect(storageKeyFor("Acme Pty Ltd")).toMatch(/^ledgink\.v1\.acme-pty-ltd-/);
    expect(idbKeyFor("Acme Pty Ltd")).toMatch(/^v1\.acme-pty-ltd-/);
    expect(slugify("  Urdu Books! ")).toBe("urdu-books");
    expect(legacyStorageKeyFor("Acme Pty Ltd")).toBe("ledgink.v1.acme-pty-ltd");
  });
  it("corrupt stored lists sanitise record by record", () => {
    expect(parseCompanies('"Acme"', "Acme")).toEqual({ companies: ["My books"], active: "My books" });
    expect(parseCompanies('{"0":"Acme"}', null).companies).toEqual(["My books"]);
    expect(parseCompanies("{nope", "Acme").companies).toEqual(["My books"]);
    expect(parseCompanies(JSON.stringify(["Acme", "Acme", 7, null, "", "  ", "Beta", "Bad\u0001Name"]), "Beta"))
      .toEqual({ companies: ["Acme", "Beta"], active: "Beta" });
    expect(parseCompanies(JSON.stringify(["Acme"]), "Ghost").active).toBe("Acme");
    expect(parseCompanies(JSON.stringify(["x".repeat(121), "Acme"]), null).companies).toEqual(["Acme"]);
    expect(parseCompanies(JSON.stringify(Array.from({ length: 150 }, (_, i) => `Co ${i}`)), null).companies).toHaveLength(100);
    expect(validCompanyName("Acme Pty Ltd")).toBe(true);
    expect(validCompanyName("")).toBe(false);
    expect(validCompanyName(7)).toBe(false);
  });
  it("slug collisions never share a key", () => {
    expect(storageKeyFor("A B")).not.toBe(storageKeyFor("A-B"));
    expect(storageKeyFor("میری کتابیں")).not.toBe(storageKeyFor("دوسری کمپنی"));
  });
});
