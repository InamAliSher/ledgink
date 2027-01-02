// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it, vi } from "vitest";
import { MAX_RELAY_ITEMS, MAX_RELAY_RESPONSE_BYTES, pullRelay, pullRelaySince, pushRelay, relayBase } from "./relay";
import relaySource from "./relay.ts?raw";

describe("encrypted relay client", () => {
  it("requires https except localhost and sends ciphertext only", async () => {
    expect(() => relayBase("http://example.com")).toThrow("https");
    expect(relayBase("http://localhost:8080/")).toBe("http://localhost:8080");
    const envelope = { v: 1 as const, salt: "s", iv: "i", cipher: "c" };
    const fetchFn = vi.fn(async (_url: string, _init?: RequestInit) => new Response("{}", { status: 201 }));
    await pushRelay("https://books.example", "token", envelope, fetchFn as never);
    expect(fetchFn.mock.calls[0]![0]).toBe("https://books.example/api/sync/books");
    expect(JSON.parse(String(fetchFn.mock.calls[0]![1]?.body))).toEqual(envelope);
    const pull = vi.fn(async () => Response.json([envelope]));
    await expect(pullRelay("https://books.example", "token", pull as never)).resolves.toEqual(envelope);
  });
  it("refuses credentials, query, bad room/token/cursor and malformed responses", async () => {
    expect(() => relayBase("https://user:secret@books.example")).toThrow("https");
    expect(() => relayBase("https://books.example/?x=1")).toThrow("https");
    expect(() => relayBase("https://books.example/a b")).toThrow("https");
    expect(relayBase("http://[::1]:8080//")).toBe("http://[::1]:8080");
    const envelope = { v: 1 as const, salt: "c2FsdA==", iv: "aXY=", cipher: "Y2lwaGVy" };
    const fetchFn = vi.fn(async () => new Response("{}", { status: 201 }));
    await expect(pushRelay("https://books.example", "tok en", envelope, fetchFn as never)).rejects.toThrow("details");
    await expect(pushRelay("https://books.example", "token", envelope, fetchFn as never, "../other")).rejects.toThrow("details");
    await expect(pushRelay("https://books.example", "token", { ...envelope, cipher: "not base64!" }, fetchFn as never)).rejects.toThrow("details");
    expect(fetchFn).not.toHaveBeenCalled();
    await expect(pullRelaySince("https://books.example", "token", -1, fetchFn as never)).rejects.toThrow("details");
    const bad = vi.fn(async () => Response.json({ cursor: 1, items: [{ seq: 2, envelope: { v: 2 } }] }));
    await expect(pullRelaySince("https://books.example", "token", 0, bad as never)).rejects.toThrow("not valid");
    const good = vi.fn(async () => Response.json({ cursor: 2, items: [{ seq: 2, envelope }] }));
    await expect(pullRelaySince("https://books.example", "token", 0, good as never))
      .resolves.toEqual({ cursor: 2, envelopes: [envelope] });
  });
  it("caps response size and item count, and times out", async () => {
    const envelope = { v: 1 as const, salt: "c2FsdA==", iv: "aXY=", cipher: "Y2lwaGVy" };
    const oversize = vi.fn(async () => new Response("[]", {
      headers: { "content-length": String(MAX_RELAY_RESPONSE_BYTES + 1) },
    }));
    await expect(pullRelay("https://books.example", "token", oversize as never))
      .rejects.toThrow("not valid");
    const many = vi.fn(async () => Response.json(
      Array.from({ length: MAX_RELAY_ITEMS + 1 }, () => envelope)));
    await expect(pullRelay("https://books.example", "token", many as never))
      .rejects.toThrow("not valid");
    const manyItems = vi.fn(async () => Response.json({
      cursor: MAX_RELAY_ITEMS + 1,
      items: Array.from({ length: MAX_RELAY_ITEMS + 1 }, (_, i) => ({ seq: i + 1, envelope })),
    }));
    await expect(pullRelaySince("https://books.example", "token", 0, manyItems as never))
      .rejects.toThrow("not valid");
    const garbage = vi.fn(async () => new Response("not json"));
    await expect(pullRelay("https://books.example", "token", garbage as never))
      .rejects.toThrow("not valid");
    // Cipher cap is enforced in the envelope border itself.
    expect(relaySource).toContain("e.cipher.length <= MAX_RELAY_CIPHER_CHARS");
    vi.useFakeTimers();
    try {
      const hanging = vi.fn((_url: string, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
      }));
      const pending = pullRelay("https://books.example", "token", hanging as never);
      const assertion = expect(pending).rejects.toThrow("timed out");
      await vi.advanceTimersByTimeAsync(30_000);
      await assertion;
    } finally { vi.useRealTimers(); }
  });
});
