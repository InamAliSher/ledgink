// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { decryptSyncLog, encryptSyncLog, mergeSyncLogs } from "./sync";

describe("sync both paths", () => {
  it("two-device encrypted file roundtrip, no plaintext", async () => {
    const phone = [{ id: "1", device: "phone", clock: 1, kind: "post", payload: "rent" }];
    const envelope = await encryptSyncLog(phone, "passphrase");
    expect(JSON.stringify(envelope)).not.toContain("rent");
    const laptop = await decryptSyncLog(envelope, "passphrase");
    expect(laptop).toEqual(phone);
    await expect(decryptSyncLog(envelope, "wrong")).rejects.toThrow();
  });
  it("merge union, conflict flagged never silent winner", () => {
    const a = [{ id: "1", device: "phone", clock: 2, kind: "post", payload: "rent" }];
    const b = [
      { id: "1", device: "laptop", clock: 1, kind: "post", payload: "changed" },
      { id: "2", device: "laptop", clock: 3, kind: "post", payload: "sales" },
    ];
    const { merged, conflicts } = mergeSyncLogs(a, b);
    expect(merged.map((c) => c.id)).toEqual(["1", "2"]);
    expect(conflicts).toHaveLength(1);
  });
});

describe("encrypted books file", () => {
  it("round-trips large text without plaintext", async () => {
    const { decryptSyncText, encryptSyncText } = await import("./sync");
    const text = JSON.stringify({ books: "rent ".repeat(30000) });
    const envelope = await encryptSyncText(text, "correct horse");
    expect(JSON.stringify(envelope)).not.toContain("rent rent");
    expect(await decryptSyncText(envelope, "correct horse")).toBe(text);
    await expect(decryptSyncText(envelope, "wrong")).rejects.toThrow();
  });
});

describe("per-command merge review", () => {
  it("classifies new, duplicate, conflict and money conflict", async () => {
    const { reviewCommands, applyCommandDecisions, parseCommandLog } = await import("./sync");
    const local = [
      { id: "1", device: "phone", clock: 1, kind: "post", payload: "rent 100" },
      { id: "2", device: "phone", clock: 2, kind: "note", payload: "hello" },
    ];
    const incoming = parseCommandLog(JSON.stringify([
      { id: "1", device: "laptop", clock: 3, kind: "post", payload: "rent 200" },
      { id: "2", device: "laptop", clock: 4, kind: "note", payload: "hello" },
      { id: "3", device: "laptop", clock: 5, kind: "note", payload: "new note" },
      { id: "4", device: "laptop", clock: 6, kind: "note", payload: "changed" },
    ]));
    // id 4 is new here; make a non-money conflict by reviewing against itself
    const reviews = reviewCommands([...local, { id: "4", device: "phone", clock: 0, kind: "note", payload: "old" }], incoming);
    expect(reviews.map((r) => r.status)).toEqual(["money-conflict", "duplicate", "new", "conflict"]);
    expect(reviews[0]?.canAccept).toBe(false);
    const { merged, applied, refused } = applyCommandDecisions(
      local, reviews, new Set(["1", "3", "4"]));
    expect(refused).toEqual(["1"]); // money conflict never merges, even if accepted
    expect(applied).toEqual(["3", "4"]);
    expect(merged.find((c) => c.id === "1")?.payload).toBe("rent 100");
    expect(merged.map((c) => c.id)).toEqual(["1", "2", "3", "4"]);
    expect(() => parseCommandLog("{}")).toThrow();
    expect(() => parseCommandLog('[{"id":"x"}]')).toThrow();
  });
});
describe("money guard hardening", () => {
  it("structural payload and intra-batch duplicates cannot accept", async () => {
    const { reviewCommands, applyCommandDecisions, isMoneyCommand } = await import("./sync");
    expect(isMoneyCommand({ id: "x", device: "d", clock: 1, kind: "journal", payload: '{"amount":5}' })).toBe(true);
    expect(isMoneyCommand({ id: "x", device: "d", clock: 1, kind: "note", payload: '{"amount\\u004dinor":5}' })).toBe(true);
    const local = [{ id: "1", device: "a", clock: 1, kind: "note", payload: '{"amount":1}' }];
    const incoming = [
      { id: "1", device: "b", clock: 2, kind: "note", payload: '{"amount":2}' },
      { id: "2", device: "b", clock: 3, kind: "note", payload: "one" },
      { id: "2", device: "b", clock: 4, kind: "note", payload: "two" },
    ];
    const reviews = reviewCommands(local, incoming);
    expect(reviews[0]!.status).toBe("money-conflict");
    expect(reviews[2]!.canAccept).toBe(false);
    const forged = [{ command: incoming[0]!, status: "conflict" as const, canAccept: true }];
    expect(applyCommandDecisions(local, forged, new Set(["1"])).refused).toEqual(["1"]);
  });
});
describe("parseCommandEntry", () => {
  it("posts only balanced entry commands", async () => {
    const { parseCommandEntry } = await import("./sync");
    const good = { id: "1", device: "d", clock: 1, kind: "post", payload: JSON.stringify({ date: "2026-12-31", currency: "PKR", lines: [{ account: "1010 Bank", amountMinor: "100" }, { account: "4000 Sales", amountMinor: "-100" }] }) };
    expect(parseCommandEntry(good)?.lines).toHaveLength(2);
    expect(parseCommandEntry({ ...good, kind: "note" })).toBeNull();
    expect(parseCommandEntry({ ...good, payload: '{"date":"2026-12-31","currency":"PKR","lines":[{"account":"A","amountMinor":"1"},{"account":"B","amountMinor":"-2"}]}' })).toBeNull();
    expect(parseCommandEntry({ ...good, payload: "not json" })).toBeNull();
  });
});
