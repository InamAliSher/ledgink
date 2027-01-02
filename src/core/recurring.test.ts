// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { advance, catchUp, dueRecurring, MAX_CATCH_UP_DRAFTS, MAX_INTERVAL_DAYS, validInterval } from "./recurring";
import tail from "../features/journal/screen-panels-tail.tsx?raw";
describe("recurring invoices", () => {
  it("due filter and advance", () => {
    const r = { id: "1", contact: "Acme", description: "Retainer", amountMinor: 10000n,
      intervalDays: 30, nextDate: "2026-12-24" };
    expect(dueRecurring([r], "2026-12-24")).toHaveLength(1);
    expect(advance(r).nextDate).toBe("2027-01-23");
  });

  it("catches up every missed period and advances past today", () => {
    const r = { id: "1", contact: "Acme", description: "Retainer", amountMinor: 10000n,
      intervalDays: 30, nextDate: "2026-10-26" };
    const { dates, next } = catchUp(r, "2027-01-02");
    expect(dates).toEqual(["2026-10-26", "2026-11-25", "2026-12-25"]);
    expect(next.nextDate).toBe("2027-01-24");
    expect(catchUp(next, "2027-01-02").dates).toEqual([]);
    // Corrupt interval or date generates nothing, never loops.
    expect(catchUp({ ...r, intervalDays: 0 }, "2027-01-02").dates).toEqual([]);
    expect(catchUp({ ...r, nextDate: "not-a-date" }, "2027-01-02").dates).toEqual([]);
    // A daily template years behind is capped per run and stays due.
    const daily = { ...r, intervalDays: 1, nextDate: "2020-01-01" };
    const capped = catchUp(daily, "2027-01-02");
    expect(capped.dates).toHaveLength(MAX_CATCH_UP_DRAFTS);
    expect(capped.next.nextDate <= "2027-01-02").toBe(true);
  });

  it("generate handler catches up on the revenue-role account", () => {
    const handler = tail.slice(tail.indexOf("<RecurringPanel"), tail.indexOf("<PaymentLinkPanel"));
    expect(handler).toContain("catchUp(r, today)");
    expect(handler).toContain("roleAccountLabel(");
    expect(handler).toContain("account: salesAccount");
    expect(handler).not.toContain('account: "4000 Sales"');
  });
});

describe("recurring invalid calendar dates", () => {
  it("impossible nextDate is never due, advanced or caught up", () => {
    const r = { id: "1", contact: "Acme", description: "Retainer", amountMinor: 10000n,
      intervalDays: 30, nextDate: "2027-02-31" };
    expect(dueRecurring([r], "2027-03-15")).toHaveLength(0);
    expect(advance(r).nextDate).toBe("2027-02-31");
    expect(catchUp(r, "2027-03-15").dates).toEqual([]);
    expect(catchUp({ ...r, nextDate: "2027-01-31" }, "2027-02-31").dates).toEqual([]);
  });
});

describe("recurring huge intervals", () => {
  const r = { id: "1", contact: "Acme", description: "Retainer", amountMinor: 10000n,
    intervalDays: 30, nextDate: "2027-01-02" };
  it("an overflowing interval never throws or truncates the year", () => {
    for (const days of [1_000_000_000, Number.MAX_SAFE_INTEGER, MAX_INTERVAL_DAYS + 1]) {
      expect(validInterval(days)).toBe(false);
      expect(advance({ ...r, intervalDays: days }).nextDate).toBe("2027-01-02");
      expect(catchUp({ ...r, intervalDays: days }, "2027-01-02").dates).toEqual([]);
    }
    expect(validInterval(MAX_INTERVAL_DAYS)).toBe(true);
    expect(advance({ ...r, intervalDays: MAX_INTERVAL_DAYS }).nextDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it("a next date near year 9999 generates once, no duplicates", () => {
    const edge = { ...r, intervalDays: 365, nextDate: "9999-06-01" };
    expect(advance(edge).nextDate).toBe("9999-06-01");
    expect(catchUp(edge, "9999-12-31").dates).toEqual(["9999-06-01"]);
  });
});
