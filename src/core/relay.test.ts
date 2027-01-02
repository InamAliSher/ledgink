// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it, vi } from "vitest";
import { pullRelay, pullRelaySince, pushRelay, relayBase } from "./relay";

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
});
