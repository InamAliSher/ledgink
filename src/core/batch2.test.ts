// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import {
  bankMatchScore, EMAIL_TEMPLATES, encryptLogPreview, fillTemplate,
  I18N_STARTERS, importerPreview, recurringSchedule, roundtripXml,
} from "./batch2";

describe("batch2", () => {
  it("matching schedule templates importers", () => {
    expect(bankMatchScore("rent payment", "rent", true)).toBeGreaterThan(60);
    expect(recurringSchedule("2026-01-31", 2)).toHaveLength(2);
    expect(fillTemplate(EMAIL_TEMPLATES.reminder, { name: "A", number: "1" })).toContain("A");
    expect(importerPreview("tally", "Date,Ledger,Amount").ready).toBe(true);
    expect(importerPreview("sage", "x,y").ready).toBe(false);
  });
  it("xml i18n encrypted log", () => {
    expect(roundtripXml("<Invoice/>")).toBe(true);
    expect(I18N_STARTERS.ar.journal.length).toBeGreaterThan(2);
    expect(I18N_STARTERS.hi.invoice.length).toBeGreaterThan(2);
    const cipher = encryptLogPreview("post rent", "key");
    expect(cipher).not.toBe("post rent");
    expect(encryptLogPreview(cipher, "key")).toBe("post rent");
  });
});
