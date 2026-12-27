// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { backupSummary, backupSummaryText, deserializeState, serializeState, stateFingerprint, newerSavedState } from "./storage";
import { postEntry } from "./ledger";

describe("local persistence bundle", () => {
  it("round-trips lines, entries, tax codes and bigints beyond 2^53", async () => {
    const big = 9007199254740993n;
    const { entry } = await postEntry([], {
      id: "e1", idempotencyKey: "e1", date: "2026-12-23", currency: "PKR",
      lines: [
        { id: "a", account: "5000 Rent", description: "x", amountMinor: big, taxCode: "GST18" },
        { id: "b", account: "1010 Bank", description: "", amountMinor: -big },
      ],
    });
    const json = serializeState({
      lines: entry.lines.map((l) => ({ ...l })),
      entries: [entry],
      accounts: [{ code: "5000", name: "Rent", role: "expense" }],
      recent: ["5000 Rent"], country: "PK", currency: "PKR", date: "2026-12-23", lockDate: null, attachments: [], documents: [], contacts: [], bankLines: [], templates: [], activity: [], items: [], assets: [], budgets: [], projects: [], role: "owner", bankRules: [], recurringInvoices: [], status: "posted",
      draftId: "e1", reversesSeq: null,
    });
    const back = deserializeState(json);
    expect(back?.entries[0]?.lines[0]?.amountMinor).toBe(big);
    expect(back?.entries[0]?.hash).toBe(entry.hash);
    expect(back?.lines[0]?.taxCode).toBe("GST18");
    expect(back?.status).toBe("posted");
  });
  it("queued never restores as posted; corrupt data returns null", () => {
    const json = serializeState({
      lines: [], entries: [], accounts: [], recent: [], country: "AU", currency: "AUD", date: "", lockDate: "2026-11-30", attachments: [], documents: [], contacts: [], bankLines: [], templates: [], activity: [], items: [], assets: [], budgets: [], projects: [], role: "owner", bankRules: [], recurringInvoices: [],
      status: "queued", draftId: "d", reversesSeq: null,
    });
    expect(deserializeState(json)?.status).toBe("draft");
    expect(deserializeState("{nope")).toBeNull();
    expect(deserializeState('{"v":99,"lines":[],"entries":[]}')).toBeNull();
    expect(deserializeState('{"v":1}')).toBeNull();
  });
});

describe("state fingerprint", () => {
  it("ignores savedAt but sees content changes", () => {
    const a = JSON.stringify({ v: 1, savedAt: "2026-01-01", lines: [] });
    const b = JSON.stringify({ v: 1, savedAt: "2026-01-02", lines: [] });
    const c = JSON.stringify({ v: 1, savedAt: "2026-01-02", lines: [{ id: "x" }] });
    expect(stateFingerprint(a)).toBe(stateFingerprint(b));
    expect(stateFingerprint(a)).not.toBe(stateFingerprint(c));
  });
});

describe("backup dry-run summary", () => {
  it("counts restored records before import", () => {
    const json = serializeState({
      lines: [], entries: [], accounts: [{ code: "1010", name: "Bank", role: "cash" }],
      recent: [], country: "PK", currency: "PKR", date: "2026-12-27", lockDate: null,
      attachments: [], documents: [], contacts: ["Acme"], bankLines: [], templates: [],
      activity: [], items: [], assets: [], budgets: [], projects: [], role: "owner",
      bankRules: [], recurringInvoices: [], status: "draft", draftId: "d", reversesSeq: null,
    });
    const restored = deserializeState(json)!;
    expect(backupSummary(restored)).toMatchObject({ entries: 0, contacts: 1, accounts: 1 });
    expect(backupSummaryText(backupSummary(restored))).toContain("1 contacts");
  });
});

describe("workflow in backup", () => {
  it("approvals and inbox round-trip", () => {
    const json = serializeState({
      lines: [], entries: [], accounts: [], recent: [], country: "PK", currency: "PKR",
      date: "2026-12-27", lockDate: null, attachments: [], documents: [], contacts: [],
      bankLines: [], templates: [], activity: [], items: [], assets: [], budgets: [],
      projects: [], role: "owner", bankRules: [], recurringInvoices: [],
      status: "draft", draftId: "d", reversesSeq: null,
      approvals: [{ id: "a1", kind: "bill", label: "Rent bill", amountMinor: 8500000n,
        state: "approved", decidedBy: "Owner", decidedAt: "2026-12-27" }],
      inbox: [{ id: "i1", name: "receipt.pdf", kind: "receipt", receivedAt: "2026-12-27", done: false }],
    });
    const restored = deserializeState(json)!;
    expect(restored.approvals?.[0]?.amountMinor).toBe(8500000n);
    expect(restored.inbox?.[0]?.name).toBe("receipt.pdf");
    expect(backupSummary(restored)).toMatchObject({ approvals: 1, inbox: 1 });
  });
});

describe("newer saved state", () => {
  it("IndexedDB wins ties, newer local wins", () => {
    const base = deserializeState(serializeState({
      lines: [], entries: [], accounts: [], recent: [], country: "PK", currency: "PKR",
      date: "2026-12-27", lockDate: null, attachments: [], documents: [], contacts: [],
      bankLines: [], templates: [], activity: [], items: [], assets: [], budgets: [],
      projects: [], role: "owner", bankRules: [], recurringInvoices: [],
      status: "draft", draftId: "d", reversesSeq: null,
    }))!;
    const older = { ...base, savedAt: "2026-12-27T10:00:00.000Z" };
    const newer = { ...base, savedAt: "2026-12-27T11:00:00.000Z" };
    expect(newerSavedState(older, newer)).toBe(newer);
    expect(newerSavedState(newer, older)).toBe(newer);
    expect(newerSavedState(older, older)).toBe(older);
    expect(newerSavedState(null, older)).toBe(older);
  });
});

describe("inventory unit in backup", () => {
  it("unit round-trips", () => {
    const json = serializeState({
      lines: [], entries: [], accounts: [], recent: [], country: "PK", currency: "PKR",
      date: "2026-12-27", lockDate: null, attachments: [], documents: [], contacts: [],
      bankLines: [], templates: [], activity: [],
      items: [{ id: "i1", sku: "RICE", name: "Rice", quantity: 2.5, unitCostMinor: 333n, unit: "kg" }],
      assets: [], budgets: [], projects: [], role: "owner", bankRules: [], recurringInvoices: [],
      status: "draft", draftId: "d", reversesSeq: null,
    });
    expect(deserializeState(json)!.items[0]?.unit).toBe("kg");
  });
});

describe("contact details in backup", () => {
  it("email phone type round-trip", () => {
    const json = serializeState({
      lines: [], entries: [], accounts: [], recent: [], country: "PK", currency: "PKR",
      date: "2026-12-27", lockDate: null, attachments: [], documents: [], contacts: ["Acme"],
      contactDetails: { Acme: { email: "a@example.com", phone: "0300", kind: "supplier" } },
      bankLines: [], templates: [], activity: [], items: [], assets: [], budgets: [],
      projects: [], role: "owner", bankRules: [], recurringInvoices: [],
      status: "draft", draftId: "d", reversesSeq: null,
    });
    expect(deserializeState(json)!.contactDetails?.Acme).toMatchObject({ email: "a@example.com", kind: "supplier" });
  });
});
