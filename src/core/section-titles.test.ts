// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { sectionTitle } from "./section-titles";
describe("section titles", () => {
  it("English and Urdu", () => {
    expect(sectionTitle("bank", "en-AU")).toBe("Bank");
    expect(sectionTitle("bank", "ur-PK")).toBe("بینک");
    expect(sectionTitle("unknown", "en-AU")).toBe("unknown");
  });
});
