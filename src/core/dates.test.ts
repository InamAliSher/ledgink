// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { formatDate } from "./dates";
describe("formatDate", () => {
  it("one format, western digits in Urdu", () => {
    expect(formatDate("2026-12-31", "en-AU")).toBe("31 Dec 2026");
    expect(formatDate("2026-12-31", "ur-PK")).toContain("2026");
    expect(formatDate("not-a-date", "en-AU")).toBe("not-a-date");
  });
});
