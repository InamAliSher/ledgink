// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it, vi } from "vitest";
import { pullRelay, pushRelay, relayBase } from "./relay";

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
});
