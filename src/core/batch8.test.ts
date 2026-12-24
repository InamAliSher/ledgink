// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import {
  allocationSplit, applyCreditNote, emailDraftPack, notificationsCentre,
  reminderSchedule, statementRun, writeOffBadDebt,
} from "./batch8";

describe("batch8", () => {
  it("notifications reminders drafts statements", () => {
    expect(notificationsCentre([{ title: "A", read: false }]).unread).toBe(1);
    expect(reminderSchedule("2026-01-10")).toHaveLength(4);
    expect(emailDraftPack("A", "INV-1")).toContain("INV-1");
    expect(statementRun([{ name: "A", balanceMinor: 0n }, { name: "B", balanceMinor: 5n }]))
      .toHaveLength(1);
  });
  it("allocation credit writeoff", () => {
    expect(allocationSplit(150n, [{ id: "1", dueMinor: 100n }, { id: "2", dueMinor: 100n }])[1]
      ?.appliedMinor).toBe(50n);
    expect(applyCreditNote(30n, 100n).invoiceLeftMinor).toBe(70n);
    expect(writeOffBadDebt(100n, false).status).toBe("pending-approval");
    expect(writeOffBadDebt(100n, true).lines).toHaveLength(2);
  });
});
