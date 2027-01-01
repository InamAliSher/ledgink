// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { countryMeta, jurisdictionLocked, sanitizeProfile } from "./company-profile";

describe("company profile", () => {
  it("aligns country, currency and tax number label", () => {
    expect(countryMeta("AU")).toMatchObject({ currency: "AUD", taxNumberLabel: "ABN" });
    expect(countryMeta("PK")).toMatchObject({ currency: "PKR", taxNumberLabel: "NTN" });
    expect(countryMeta("XX").country).toBe("PK");
  });
  it("locks jurisdiction after first posting", () => {
    expect(jurisdictionLocked(0)).toBe(false);
    expect(jurisdictionLocked(1)).toBe(true);
  });
  it("sanitizes profile and rejects unsafe logo data", () => {
    const p = sanitizeProfile({ name: "Acme", logoDataUrl: "data:text/html;base64,PHNjcmlwdD4=", phone: 5 });
    expect(p.name).toBe("Acme");
    expect(p.logoDataUrl).toBeUndefined();
    expect(p.phone).toBe("");
  });
});
