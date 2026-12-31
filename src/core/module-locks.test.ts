// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { effectiveLockDate, moduleLockRefusal, sanitizeModuleLocks } from "./module-locks";
import { deserializeState, serializeState } from "./storage";

describe("module locks", () => {
  it("effective lock is the later of global and module", () => {
    expect(effectiveLockDate("bank", "2026-12-31", { bank: "2026-11-30" })).toBe("2026-12-31");
    expect(effectiveLockDate("bank", "2026-11-30", { bank: "2026-12-31" })).toBe("2026-12-31");
    expect(effectiveLockDate("bank", null, {})).toBeNull();
    expect(effectiveLockDate("payroll", null, { bank: "2026-12-31" })).toBeNull();
  });
  it("refusal names the module, other modules unaffected", () => {
    const locks = { bank: "2026-12-31" };
    expect(moduleLockRefusal("bank", "2026-12-15", null, locks)).toContain("Bank is locked to 2026-12-31");
    expect(moduleLockRefusal("bank", "2027-01-01", null, locks)).toBeNull();
    expect(moduleLockRefusal("journal", "2026-12-15", null, locks)).toBeNull();
    expect(moduleLockRefusal("documents", "2026-12-15", "2026-12-31", {})).toContain("Documents is locked");
    expect(moduleLockRefusal("bank", "2026-12-15", null, locks, "ur-PK")).toContain("بینک");
  });
  it("sanitizes stored locks and round-trips through saved state", () => {
    expect(sanitizeModuleLocks({ bank: "2026-12-31", journal: "junk", evil: "2026-01-01" }))
      .toEqual({ bank: "2026-12-31" });
    expect(sanitizeModuleLocks(null)).toEqual({});
    const json = serializeState({
      lines: [], entries: [], accounts: [], recent: [], country: "PK", currency: "PKR",
      date: "2026-12-31", lockDate: null, moduleLocks: { payroll: "2026-12-31" },
      attachments: [], documents: [], contacts: [], bankLines: [], templates: [],
      activity: [], items: [], assets: [], budgets: [], projects: [], role: "owner",
      bankRules: [], recurringInvoices: [], status: "draft", draftId: "d1", reversesSeq: null,
    });
    expect(deserializeState(json)?.moduleLocks).toEqual({ payroll: "2026-12-31" });
  });
});
