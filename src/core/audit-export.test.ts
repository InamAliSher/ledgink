// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { activityCsv, auditCsv } from "./audit-export";
import { webhookLogCsv } from "./workflow";
import { loadDictionary } from "../i18n/dictionaries";
import auditSource from "./audit-export.ts?raw";
import workflowSource from "./workflow.ts?raw";
describe("audit export", () => {
  it("exports every line with hash chain fields", () => {
    const entries = [{ seq: 1, date: "2026-12-01", currency: "PKR", hash: "abc", prevHash: "0".repeat(64),
      reversesSeq: null, lines: [{ account: "5000 Rent", description: "Rent, Dec", amountMinor: 100n }] }] as never[];
    const csv = auditCsv(entries);
    expect(csv).toContain('"Rent, Dec"');
    expect(csv).toContain("abc");
    expect(activityCsv([{ at: "2026-12-01T00:00:00Z", text: "Posted" }])).toContain("Posted");
  });

  it("localises headers and event text, machine values unchanged", async () => {
    await loadDictionary("ar-AE");
    const entries = [{ seq: 7, date: "2026-12-01", currency: "PKR", hash: "abc123",
      prevHash: "0".repeat(64), reversesSeq: null,
      lines: [{ account: "1010 Bank — Main", description: "Owner capital introduced",
        taxCode: "GST18", amountMinor: -100n }] }] as never[];
    const en = auditCsv(entries, "en-AU");
    for (const locale of ["ur-PK", "ar-AE"]) {
      const csv = auditCsv(entries, locale);
      expect(csv.split("\n")[0]).not.toBe(en.split("\n")[0]);
      expect(csv).not.toContain("Owner capital introduced");
      // Machine values are byte-identical in every language.
      for (const machine of ["7", "2026-12-01", "PKR", "GST18", "-100", "abc123"])
        expect(csv).toContain(machine);
      const activity = activityCsv(
        [{ at: "2026-12-01T00:00:00Z", text: "Owner capital introduced" }], locale);
      expect(activity).toContain("2026-12-01T00:00:00Z");
      expect(activity).not.toContain("Owner capital introduced");
      expect(activity.split("\n")[0]).not.toBe("Time,Event");
      const webhook = webhookLogCsv(
        [{ id: "1", type: "invoice.posted", at: "2026-12-24", payload: { id: "9" } }], locale);
      expect(webhook).toContain("invoice.posted");
      expect(webhook.split("\n")[0]).not.toBe("ID,Type,Time,Payload");
    }
  });

  it("keeps hardcoded English CSV header rows out of export code", () => {
    for (const source of [auditSource, workflowSource]) {
      expect(source).not.toContain("seq,date,currency");
      expect(source).not.toContain('"at,event"');
      expect(source).not.toContain('"id,type,at,payload"');
    }
  });
});
import { csvCell } from "./csv";
describe("csvCell", () => {
  it("neutralises formula leaders and quotes", () => {
    expect(csvCell("=cmd")).toBe(`"'=cmd"`);
    expect(csvCell("+1")).toBe(`"'+1"`);
    expect(csvCell('a"b')).toBe(`"a""b"`);
    expect(csvCell("2026-01-01")).toBe(`"2026-01-01"`);
  });
});
