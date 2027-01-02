// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { urduMessages } from "./messages";
import { PALETTE_COMMANDS } from "../core/palette";
import { MODULE_LABELS } from "../core/module-locks";
import { payrollTerms } from "../core/payroll";
import { peppolReadiness } from "../core/peppol";
import { aiProposeOnly } from "../core/setup-tools";
import type { Document } from "../core/documents";

// Every string that reaches L() through a variable (not a literal the
// catalog guard can see) must still be a catalog key, so it localises
// in Urdu and, by dictionary parity, in every other language.
describe("dynamic L() sources are catalogued", () => {
  it("palette, module, payroll, peppol, leave, help and proposal strings", () => {
    const doc = {
      id: "d1", kind: "invoice", number: "INV-1", contact: "Acme",
      date: "2026-01-01", dueDate: "2026-01-31", status: "draft",
      paidMinor: 0n, entrySeq: null,
      lines: [{ description: "Work", amountMinor: 100n, taxCode: "GST" }],
    } as unknown as Document;
    const keys = [
      ...PALETTE_COMMANDS.flatMap((c) => [c.label, c.hint]),
      ...Object.values(MODULE_LABELS).map((m) => m.en),
      ...["AU", "PK", "GB", "NZ"].flatMap((c) => {
        const t = payrollTerms(c);
        return [t.tax, t.contribution];
      }),
      ...peppolReadiness(doc, "Supplier", "0151:1", "0151:2")
        .flatMap((c) => [c.label, c.hint]),
      "Annual", "Personal", "Sick", "Long service",
      "Invoice", "Bill", "Quote", "Purchase order", "Sales order",
      "Move between cells", "Edit cell", "Commit, move down",
      "Commit, move next", "Cancel edit", "Fill balancing amount on this line",
      "Duplicate line", "Create account from typed text", "Add line below",
      "Add tax lines from pack", "Paste rows with preview",
      "Jump to next error", "Undo / redo", "Clear cell", "Delete row",
      "Leave grid",
      aiProposeOnly("office rent").reason,
      aiProposeOnly("monthly payroll").reason,
      aiProposeOnly("misc").reason,
    ];
    const missing = [...new Set(keys)].filter((k) => !(k in urduMessages));
    expect(missing).toEqual([]);
  });
});
