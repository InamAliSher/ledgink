// SPDX-License-Identifier: Apache-2.0
import { afterEach, describe, expect, it, vi } from "vitest";
import { attachmentHash, loadAttachmentBlob } from "./attachments-idb";
describe("attachment hash", () => {
  it("sha256 of blob content", async () => {
    expect(await attachmentHash(new Blob(["abc"]))).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
});
describe("attachment load fallback", () => {
  afterEach(() => vi.unstubAllGlobals());
  const fakeIdb = (value: unknown) => {
    const close = vi.fn();
    const db = { close, transaction: () => ({ objectStore: () => ({ get: () => {
      const req: Record<string, unknown> = {};
      queueMicrotask(() => { req.result = value; (req.onsuccess as () => void)(); });
      return req;
    } }) }) };
    vi.stubGlobal("indexedDB", { open: () => {
      const req: Record<string, unknown> = { result: db };
      queueMicrotask(() => (req.onsuccess as () => void)());
      return req;
    } });
    return close;
  };
  it("loads from IndexedDB when OPFS is unavailable, validates Blob, closes", async () => {
    vi.stubGlobal("navigator", { storage: { getDirectory: async () => { throw new Error("no opfs"); } } });
    const blob = new Blob(["receipt"]);
    const close = fakeIdb(blob);
    await expect(loadAttachmentBlob("a1")).resolves.toBe(blob);
    expect(close).toHaveBeenCalled();
    fakeIdb("not-a-blob");
    await expect(loadAttachmentBlob("a1")).resolves.toBeNull();
    fakeIdb(undefined);
    await expect(loadAttachmentBlob("missing")).resolves.toBeNull();
  });
  it("OPFS hit is returned without IndexedDB", async () => {
    const file = new Blob(["opfs"]);
    vi.stubGlobal("navigator", { storage: { getDirectory: async () => ({
      getFileHandle: async () => ({ getFile: async () => file }),
    }) } });
    await expect(loadAttachmentBlob("a1")).resolves.toBe(file);
  });
});
