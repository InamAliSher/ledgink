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
