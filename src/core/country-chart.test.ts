// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { chartForCountry } from "./country-chart";
import { SEED_ACCOUNTS } from "./accounts";

describe("country chart starters", () => {
  it("keeps core codes and adds jurisdiction accounts", () => {
    const au = chartForCountry("AU");
    expect(au.some((a) => a.name.includes("PAYG"))).toBe(true);
    expect(au.filter((a) => a.code === "2100")).toHaveLength(1);
    expect(chartForCountry("XX")).toHaveLength(SEED_ACCOUNTS.length);
    const codes = chartForCountry("IN").map((a) => a.code);
    expect(new Set(codes).size).toBe(codes.length);
  });
});
