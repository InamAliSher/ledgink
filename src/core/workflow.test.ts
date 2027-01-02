// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import {
  decideApproval, inboxQueue, localApiSchema, statementPortalHtml, webhookLogCsv,
} from "./workflow";

describe("workflow", () => {
  it("approval decides once", () => {
    const items = [{ id: "1", kind: "bill" as const, label: "Rent", amountMinor: 100n, state: "pending" as const, decidedBy: "", decidedAt: "" }];
    const approved = decideApproval(items, "1", "approved", "Inam", "2026-12-24");
    expect(approved[0]?.state).toBe("approved");
    expect(decideApproval(approved, "1", "rejected", "X", "2026-12-25")[0]?.state).toBe("approved");
  });

  it("inbox queue oldest first, done excluded", () => {
    const q = inboxQueue([
      { id: "2", name: "b", kind: "receipt", receivedAt: "2026-12-24", done: false },
      { id: "1", name: "a", kind: "bill", receivedAt: "2026-12-23", done: false },
      { id: "3", name: "c", kind: "other", receivedAt: "2026-12-22", done: true },
    ]);
    expect(q.map((i) => i.id)).toEqual(["1", "2"]);
  });

  it("webhook csv, schema and portal html", () => {
    expect(webhookLogCsv([{ id: "1", type: "invoice.posted", at: "2026-12-24", payload: { id: "9" } }]))
      .toContain("invoice.posted");
    expect(localApiSchema.properties.version.const).toBe(1);
    const html = statementPortalHtml("A & B", [{ date: "2026-12-24", label: "INV-1", amountMinor: 10000n }]);
    expect(html).toContain("A &amp; B");
    expect(html).toContain("INV-1");
    expect(html).toContain('lang="en-AU" dir="ltr"');
    expect(html).toContain("24 Dec 2026");
    expect(html).toContain("100.00 PKR");
  });
  it("statement html follows locale language, direction, date and money", () => {
    const urdu = statementPortalHtml("Acme", [{ date: "2026-12-24", label: "INV-1", amountMinor: 123456n }], "ur-PK", "PKR");
    expect(urdu).toContain('lang="ur-PK" dir="rtl"');
    expect(urdu).toContain("Acme کا اسٹیٹمنٹ");
    expect(urdu).toContain("1,234.56 PKR");
    expect(urdu).not.toContain("Statement for");
  });
});

import { MAX_WORKFLOW_ITEMS, MAX_WORKFLOW_LABEL_CHARS, parseApprovals, parseInbox, readWorkflow } from "./workflow-storage";
import workflowPanel from "../features/settings/WorkflowPanel.tsx?raw";
describe("workflow corrupt-record isolation", () => {
  it("one bad approval drops alone, valid records survive", () => {
    const parsed = parseApprovals(JSON.stringify([
      { id: "a1", kind: "bill", label: "Rent", amountMinor: "8500000", state: "pending", decidedBy: "", decidedAt: "" },
      { id: "a2", kind: "bill", label: "Bad", amountMinor: "x", state: "pending" },
      null, "junk",
      { id: "a3", kind: "weird", label: "Odd", amountMinor: 100, state: "weird" },
    ]));
    expect(parsed.map((a) => a.id)).toEqual(["a1", "a3"]);
    expect(parsed[0]?.amountMinor).toBe(8500000n);
    expect(parsed[1]).toMatchObject({ kind: "bill", state: "pending", amountMinor: 100n });
  });
  it("non-array and broken JSON parse to empty, inbox coerces kinds", () => {
    expect(parseApprovals("{}")).toEqual([]);
    expect(parseApprovals("not json")).toEqual([]);
    expect(parseApprovals(null)).toEqual([]);
    expect(parseInbox(JSON.stringify([
      { id: "i1", name: "receipt.pdf", kind: "receipt", receivedAt: "2026-12-27", done: false },
      { id: "i2", name: 42, kind: "weird", receivedAt: null, done: "yes" },
      null,
    ]))).toEqual([
      { id: "i1", name: "receipt.pdf", kind: "receipt", receivedAt: "2026-12-27", done: false },
      { id: "i2", name: "", kind: "other", receivedAt: "", done: false },
    ]);
    expect(parseInbox("{}")).toEqual([]);
  });
  it("corrupt approvals never empty the inbox, and vice versa", () => {
    const store = new Map<string, string>([
      ["ledgink.approvals", "not json"],
      ["ledgink.inbox", JSON.stringify([{ id: "i1", name: "r.pdf", kind: "receipt", receivedAt: "2026-12-27", done: false }])],
    ]);
    const original = (globalThis as { localStorage?: unknown }).localStorage;
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
    };
    try {
      const first = readWorkflow("default");
      expect(first.approvals).toEqual([]);
      expect(first.inbox).toHaveLength(1);
      store.set("ledgink.approvals", JSON.stringify([
        { id: "a1", kind: "bill", label: "Rent", amountMinor: "100", state: "pending" }]));
      store.set("ledgink.inbox", "{broken");
      const second = readWorkflow("default");
      expect(second.approvals).toHaveLength(1);
      expect(second.inbox).toEqual([]);
    } finally {
      (globalThis as { localStorage?: unknown }).localStorage = original;
    }
  });
  it("panel reads through the isolating parsers, no raw JSON.parse", () => {
    expect(workflowPanel).toContain("parseApprovals(");
    expect(workflowPanel).toContain("parseInbox(");
    expect(workflowPanel).not.toContain("JSON.parse(localStorage");
  });
});

describe("workflow caps", () => {
  it("stored lists cap count, field length, duplicates and payload size", () => {
    const many = Array.from({ length: MAX_WORKFLOW_ITEMS + 5 }, (_, i) => ({
      id: `a${i}`, kind: "bill", label: "x".repeat(900), amountMinor: "100",
      state: "pending", decidedBy: "y".repeat(900), decidedAt: "2027-01-01",
    }));
    const parsed = parseApprovals(JSON.stringify(many));
    expect(parsed).toHaveLength(MAX_WORKFLOW_ITEMS);
    expect(parsed[0]?.label).toHaveLength(MAX_WORKFLOW_LABEL_CHARS);
    expect(parsed[0]?.decidedBy).toHaveLength(200);
    const dup = parseInbox(JSON.stringify([
      { id: "i1", name: "first", kind: "other", receivedAt: "2027-01-01", done: false },
      { id: "i1", name: "second", kind: "other", receivedAt: "2027-01-01", done: false },
    ]));
    expect(dup.map((i) => i.name)).toEqual(["first"]);
    expect(parseApprovals("[" + " ".repeat(2_000_001) + "]")).toEqual([]);
    expect(parseApprovals(JSON.stringify([
      { id: "big", kind: "bill", label: "Big", amountMinor: "9".repeat(51), state: "pending" },
    ]))).toEqual([]);
  });
  it("exports cap rows and payload fields", () => {
    const events = Array.from({ length: 10_005 }, (_, i) => ({
      id: String(i), type: "t", at: "2027-01-01", payload: { label: "x" },
    }));
    expect(webhookLogCsv(events).split("\n")).toHaveLength(10_001);
    const wide = webhookLogCsv([{ id: "1", type: "t", at: "2027-01-01",
      payload: Object.fromEntries(Array.from({ length: 60 },
        (_, k) => [`k${k}`, "v".repeat(2_000)])) }]);
    expect(wide).not.toContain("k50");
    expect(wide).not.toContain("v".repeat(1_001));
  });
});
