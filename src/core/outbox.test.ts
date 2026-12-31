// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { checkAncestry, enqueueCommand, outboxHead, pendingSince, produceEntryCommand } from "./outbox";
import { parseCommandEntry } from "./sync";
const entry = { date: "2026-12-31", currency: "AUD", lines: [
  { account: "1010 Bank", description: "Sale", amountMinor: 11000n },
  { account: "4000 Sales", description: "Sale", amountMinor: -10000n },
  { account: "2100 Tax payable", description: "GST", amountMinor: -1000n },
] };
describe("sync outbox producer", () => {
  it("produces a balanced post command the receiver can parse", () => {
    const command = produceEntryCommand(entry, { id: "c1", device: "phone", clock: 1, company: "Acme" });
    expect(parseCommandEntry(command)?.lines).toHaveLength(3);
    expect(command.headHash).toBeTruthy();
  });
  it("refuses unbalanced entries and dedupes by id", () => {
    expect(() => produceEntryCommand({ ...entry, lines: entry.lines.slice(0, 2) },
      { id: "x", device: "d", clock: 1, company: "Acme" })).toThrow(/balance/);
    const c1 = produceEntryCommand(entry, { id: "c1", device: "d", clock: 1, company: "Acme" });
    expect(enqueueCommand(enqueueCommand([], c1), c1)).toHaveLength(1);
    expect(pendingSince([c1], 0)).toHaveLength(1);
    expect(pendingSince([c1], 1)).toHaveLength(0);
  });
  it("ancestry chains parent heads and flags gaps and tampering", () => {
    const c1 = produceEntryCommand(entry, { id: "c1", device: "d", clock: 1, company: "Acme" });
    const c2 = produceEntryCommand(entry, { id: "c2", device: "d", clock: 2, company: "Acme", parentHash: outboxHead([c1]) });
    expect(checkAncestry(new Set(), [c1, c2]).ok).toBe(true);
    expect(checkAncestry(new Set(), [c2]).gaps).toEqual(["c2"]);
    expect(checkAncestry(new Set(), [{ ...c1, payload: "{}" }]).badHashes).toEqual(["c1"]);
  });
});
