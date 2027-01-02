// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { backupFileTooLarge, backupSummary, MAX_BACKUP_FILE_BYTES, MAX_TEMPLATE_LINES, MAX_TEMPLATE_NAME_CHARS, backupSummaryText, deserializeState, exportReminderState, serializeState, stateFingerprint, storedTimestampMs, newerSavedState } from "./storage";
import { postEntry } from "./ledger";

describe("local persistence bundle", () => {
  it("backup files are size-capped before reading", () => {
    expect(backupFileTooLarge(1024)).toBe(false);
    expect(backupFileTooLarge(MAX_BACKUP_FILE_BYTES)).toBe(false);
    expect(backupFileTooLarge(MAX_BACKUP_FILE_BYTES + 1)).toBe(true);
    expect(backupFileTooLarge(Number.NaN)).toBe(true);
    expect(backupFileTooLarge(-1)).toBe(true);
  });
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

describe("corrupt record sanitisation", () => {
  it("one bad record does not make the whole bundle unreadable", () => {
    const restored = deserializeState(JSON.stringify({
      v: 1, savedAt: "2027-02-31T10:00:00.000Z", rev: "x", country: "pakistan", currency: "rupees",
      lines: [
        { id: "a", account: "5000 Rent", description: "", amountMinor: "100" },
        { id: "b", account: "1010 Bank", description: "", amountMinor: "12.5" },
        null, "junk",
      ],
      entries: [
        { seq: 1, id: "e1", idempotencyKey: "e1", postedAt: "2027-01-01T00:00:00.000Z",
          date: "2027-01-01", currency: "PKR", reversesSeq: "x", prevHash: "p", hash: "h",
          lines: [{ id: "a", account: "5000 Rent", description: "", amountMinor: "100" }],
          attachments: [null, { id: "f", name: "r.png", mime: "image/png", size: "big",
            dataUrl: "data:image/png;base64,AA==", hash: "a".repeat(64) }] },
        { seq: "two", lines: [] },
        { seq: 2, lines: [{ id: "x", account: "A", amountMinor: "NaN" }] },
        null,
      ],
      accounts: [null, { code: "1010", name: "Bank", role: 7 }, { code: 5, name: "Bad" }],
      documents: [
        { id: "d1", number: "INV-1", kind: "invoice", contact: "Acme", date: "2027-01-01",
          dueDate: "2027-01-31", status: "posted", paidMinor: "0", entrySeq: 1, received: true,
          lines: [{ description: "Work", account: "4000 Sales", amountMinor: "1000" }] },
        { id: "d2", number: "INV-2", paidMinor: "oops", lines: [] },
      ],
      bankLines: [
        { id: "b1", date: "2027-01-02", description: "In", amountMinor: "500",
          matchedEntrySeq: null, suggestedEntrySeq: 1 },
        { id: "b2", amountMinor: "1e3" },
      ],
      items: [
        { id: "i1", sku: "A", name: "A", quantity: 2.5, unitCostMinor: "100" },
        { id: "i2", sku: "B", name: "B", quantity: "many", unitCostMinor: "100" },
        { id: "i3", sku: "C", name: "C", quantity: 1.0001, unitCostMinor: "100" },
        { id: "i4", sku: "D", name: "D", quantity: 1, unitCostMinor: "x" },
      ],
      assets: [
        { id: "a1", name: "Laptop", costMinor: "1000", lifeYears: 3, monthsDepreciated: 2 },
        { id: "a2", name: "Bad", costMinor: "1000", lifeYears: "three", monthsDepreciated: 0 },
        { id: "a3", name: "Bad", costMinor: "1000", lifeYears: 3, monthsDepreciated: 1.5 },
      ],
      budgets: [{ id: "g1", account: "5000 Rent", month: "2027-01", amountMinor: "100" },
        { id: "g2", account: "5000 Rent", month: "2027-01", amountMinor: null }],
      projects: ["Alpha", 42, { name: "Beta" }],
      recurringInvoices: [
        { id: "r1", contact: "Acme", description: "Retainer", amountMinor: "100",
          intervalDays: 30, nextDate: "2027-02-01" },
        { id: "r2", contact: "Acme", description: "Bad", amountMinor: "100",
          intervalDays: 0, nextDate: "2027-02-01" },
        { id: "r3", contact: "Acme", description: "Huge", amountMinor: "100",
          intervalDays: 1000000000, nextDate: "2027-02-01" },
      ],
      approvals: [{ id: "p1", kind: "bill", label: "Rent", amountMinor: "100", state: "pending" },
        { id: "p2", kind: "bill", label: "Bad", amountMinor: "x", state: "pending" }],
      activity: [{ at: "2027-01-01T00:00:00.000Z", text: "Posted", hash: "h1", prevHash: "genesis" },
        null, { text: 42 }],
      contactDetails: { Acme: "junk", Beta: { email: "b@example.com", phone: 5 } },
    }))!;
    expect(restored.savedAt).toBe("");
    expect(restored.country).toBe("PK");
    expect(restored.currency).toBe("PKR");
    expect(restored.lines).toHaveLength(1);
    expect(restored.entries).toHaveLength(1);
    expect(restored.entries[0]?.reversesSeq).toBeNull();
    expect(restored.entries[0]?.attachments[0]).toMatchObject({ size: 1, mime: "image/png", hash: "a".repeat(64) });
    expect(restored.accounts).toEqual([{ code: "1010", name: "Bank", role: "expense", archived: undefined }]);
    expect(restored.documents.map((d) => d.number)).toEqual(["INV-1"]);
    expect(restored.documents[0]?.received).toBe(true);
    expect(restored.bankLines).toHaveLength(1);
    expect(restored.bankLines[0]?.suggestedEntrySeq).toBe(1);
    expect(restored.items.map((i) => i.sku)).toEqual(["A"]);
    expect(restored.assets.map((a) => a.id)).toEqual(["a1"]);
    expect(restored.budgets).toHaveLength(1);
    expect(restored.projects).toEqual(["Alpha"]);
    expect(restored.recurringInvoices.map((r) => r.id)).toEqual(["r1"]);
    expect(restored.approvals).toHaveLength(1);
    expect(restored.activity).toEqual([
      { at: "2027-01-01T00:00:00.000Z", text: "Posted", hash: "h1", prevHash: "genesis" },
    ]);
    expect(restored.contactDetails?.Beta).toEqual({ email: "b@example.com", phone: undefined, kind: undefined });
  });
});

describe("export reminder timestamp", () => {
  const now = storedTimestampMs("2027-01-15T12:00:00.000Z")!;
  it("corrupt and far-future stamps never suppress the reminder", () => {
    expect(exportReminderState("", now)).toBe("never");
    expect(exportReminderState("not-a-date", now)).toBe("never");
    expect(exportReminderState("2027-02-31T12:00:00.000Z", now)).toBe("never");
    expect(exportReminderState("2028-01-15T12:00:00.000Z", now)).toBe("never");
    expect(exportReminderState("2027-01-15T12:30:00.000Z", now)).toBe("fresh");
    expect(exportReminderState("2027-01-14T12:00:00.000Z", now)).toBe("fresh");
    expect(exportReminderState("2027-01-07T11:59:59.000Z", now)).toBe("stale");
    expect(storedTimestampMs("2027-01-15T17:00:00+05:00")).toBe(now);
  });
});

describe("balance assertions storage", () => {
  it("corrupt records drop alone, valid ones survive", async () => {
    const { assertionsKeyFor, checkBalanceAssertions, parseAssertions, serializeAssertions } =
      await import("./storage");
    const raw = JSON.stringify([
      { account: "1010 Bank — Main", date: "2026-12-31", expectedMinor: "1500" },
      { account: 7, date: "2026-12-31", expectedMinor: "1" },
      { account: "1010 Bank — Main", date: "2027-02-31", expectedMinor: "1" },
      { account: "1010 Bank — Main", date: "2026-12-31", expectedMinor: "1.5" },
      null, "junk",
      { account: "1010 Bank — Main", date: "2026-12-31", expectedMinor: "1500" },
      { account: "4000 Sales", date: "2026-12-31", expectedMinor: -2000 },
    ]);
    const parsed = parseAssertions(raw);
    expect(parsed).toEqual([
      { account: "1010 Bank — Main", date: "2026-12-31", expectedMinor: 1500n },
      { account: "4000 Sales", date: "2026-12-31", expectedMinor: -2000n },
    ]);
    expect(parseAssertions(serializeAssertions(parsed))).toEqual(parsed);
    expect(parseAssertions('{"account":"x"}')).toEqual([]);
    expect(parseAssertions("null")).toEqual([]);
    expect(assertionsKeyFor("Acme")).not.toBe(assertionsKeyFor("Beta"));
    expect(assertionsKeyFor("My books")).toBe("ledgink.assertions.v1");
    const checked = checkBalanceAssertions(
      [{ date: "2026-12-01", lines: [{ account: "1010 Bank — Main", amountMinor: 1500n }] }],
      [...parsed, { account: "1010 Bank — Main", date: "2027-02-31", expectedMinor: 0n }]);
    expect(checked).toHaveLength(2);
    expect(checked[0]?.ok).toBe(true);
  });
});

describe("attachment restore border", () => {
  const bundle = (attachments: unknown[]) => deserializeState(JSON.stringify({
    v: 1, savedAt: "2027-01-01T00:00:00.000Z", lines: [], entries: [], accounts: [],
    recent: [], country: "PK", currency: "PKR", date: "2027-01-01", lockDate: null,
    attachments, documents: [], contacts: [], bankLines: [], templates: [],
    activity: [], items: [], assets: [], budgets: [], projects: [], role: "owner",
    bankRules: [], recurringInvoices: [], status: "posted", draftId: "", reversesSeq: null,
  }))!;
  it("derives mime and size from the dataUrl, drops corrupt records", () => {
    const restored = bundle([
      { id: "ok", name: "r.png", mime: "application/pdf", size: 999_999,
        dataUrl: "data:image/png;base64,AA==" },
      { id: "bad64", name: "x.png", mime: "image/png", size: 1,
        dataUrl: "data:image/png;base64,not base64!" },
      { id: "empty", name: "x.png", mime: "image/png", size: 0,
        dataUrl: "data:image/png;base64," },
      { id: "badhash", name: "x.png", mime: "image/png", size: 1,
        dataUrl: "data:image/png;base64,AA==", hash: "abc" },
      { id: "script", name: "x.html", mime: "text/html", size: 1,
        dataUrl: "data:text/html;base64,AA==" },
    ]);
    expect(restored.attachments).toEqual([{
      id: "ok", name: "r.png", mime: "image/png", size: 1,
      dataUrl: "data:image/png;base64,AA==", hash: undefined,
    }]);
  });
  it("caps attachment count and name length", () => {
    const many = Array.from({ length: 25 }, (_, i) => ({
      id: `a${i}`, name: "n".repeat(300), mime: "image/png", size: 1,
      dataUrl: "data:image/png;base64,AA==",
    }));
    const restored = bundle(many);
    expect(restored.attachments).toHaveLength(20);
    expect(restored.attachments[0]?.name).toHaveLength(200);
  });
});

describe("recurring template restore bounds", () => {
  it("bounds name and lines without dropping stored templates", () => {
    const line = { id: "l", account: "5000 Rent", description: "", amountMinor: "100" };
    const templates = Array.from({ length: 300 }, (_, i) => ({
      id: `t${i}`, name: i === 0 ? "n".repeat(MAX_TEMPLATE_NAME_CHARS + 50) : `Template ${i}`,
      lines: i === 0 ? Array.from({ length: MAX_TEMPLATE_LINES + 5 }, () => line) : [line],
    }));
    const restored = deserializeState(JSON.stringify({
      v: 1, lines: [], entries: [], templates,
    }))!;
    expect(restored.templates).toHaveLength(300);
    expect(restored.templates[0]?.name).toHaveLength(MAX_TEMPLATE_NAME_CHARS);
    expect(restored.templates[0]?.lines).toHaveLength(MAX_TEMPLATE_LINES);
    expect(restored.templates[299]?.name).toBe("Template 299");
    expect(restored.templates[299]?.lines).toHaveLength(1);
  });
});
