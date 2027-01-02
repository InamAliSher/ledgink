// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
// @ts-expect-error node types are not bundled; vitest runs this in node
import { readFileSync } from "node:fs";
import { collectLockable, isLockableKey, parseLockedPayload, serializeLockedPayload } from "./at-rest";

describe("encryption at rest borders", () => {
  it("lockable keys cover book state, never prefs/theme/the locked copy", () => {
    for (const key of ["ledgink.v1", "ledgink.v1.acme-x", "ledgink.v1.snapshot",
      "ledgink.companies", "ledgink.activeCompany", "ledgink.assertions.v1",
      "ledgink.approvals.Acme", "ledgink.acceptedCommands.Acme",
      "employees.Acme", "leave.Acme", "paymentLink.Acme"]) {
      expect(isLockableKey(key)).toBe(true);
    }
    for (const key of ["ledgink.prefs", "ledgink.theme", "ledgink.atRest", "other", "employees"]) {
      expect(isLockableKey(key)).toBe(false);
    }
  });
  it("payload round-trips and legacy flat payloads still parse", () => {
    const payload = { v: 2 as const, local: { "ledgink.v1": "{}" },
      idbBundles: { v1: "{}" }, idbEntries: { "v1:1": { seq: 1 } } };
    expect(parseLockedPayload(serializeLockedPayload(payload))).toEqual(payload);
    expect(parseLockedPayload(JSON.stringify({ "ledgink.v1": "{}" })))
      .toEqual({ v: 2, local: { "ledgink.v1": "{}" }, idbBundles: {}, idbEntries: {} });
  });
  it("crafted payloads cannot write arbitrary keys or non-strings", () => {
    for (const text of ["null", "[]", '"x"', "42", "{}",
      JSON.stringify({ "ledgink.prefs": "{}" }),
      JSON.stringify({ "ledgink.atRest": "{}" }),
      JSON.stringify({ "evil.key": "x" }),
      JSON.stringify({ "ledgink.v1": 42 }),
      JSON.stringify({ "ledgink.v1": null }),
      JSON.stringify({ v: 2, local: { "ledgink.v1": "{}" }, idbBundles: { v1: 7 }, idbEntries: {} }),
      JSON.stringify({ v: 2, local: {}, idbBundles: {}, idbEntries: {} }),
      JSON.stringify({ v: 2, local: { "ledgink.v1": "{}" }, idbEntries: { "v1:1": "junk" } }),
    ]) {
      expect(parseLockedPayload(text)).toBeNull();
    }
  });
  it("collects only lockable keys from storage", () => {
    const data: Record<string, string> = {
      "ledgink.v1": "books", "ledgink.prefs": "{}", "ledgink.atRest": "cipher",
      "leave.Acme": "[]", unrelated: "x",
    };
    const keys = Object.keys(data);
    const storage = {
      length: keys.length,
      key: (i: number) => keys[i] ?? null,
      getItem: (key: string) => data[key] ?? null,
    };
    expect(collectLockable(storage)).toEqual({ "ledgink.v1": "books", "leave.Acme": "[]" });
  });
  it("lock clears IndexedDB and autosave cannot rewrite plain books", () => {
    const panel = readFileSync(new URL("../features/settings/SyncPanel.tsx", import.meta.url), "utf8");
    expect(panel).toContain("idbExportAll");
    expect(panel).toContain("idbClearAll");
    expect(panel).toContain("clearAttachmentBlobs");
    expect(panel).toContain("parseLockedPayload");
    const autosave = readFileSync(new URL("../features/journal/use-autosave.ts", import.meta.url), "utf8");
    expect(autosave).toContain("hasLockedBooks()");
  });
  it("prototype keys are refused, never silently dropped or polluting", () => {
    for (const text of [
      '{"v":2,"local":{"ledgink.v1":"{}"},"idbBundles":{"__proto__":"x"},"idbEntries":{}}',
      '{"v":2,"local":{"ledgink.v1":"{}"},"idbBundles":{},"idbEntries":{"__proto__":{"seq":1}}}',
      '{"v":2,"local":{"ledgink.v1":"{}"},"idbBundles":{"constructor":"x"},"idbEntries":{}}',
      '{"v":2,"local":{"ledgink.v1":"{}"},"idbBundles":{},"idbEntries":{"prototype":{"seq":1}}}',
    ]) expect(parseLockedPayload(text)).toBeNull();
    expect(({} as Record<string, unknown>).seq).toBeUndefined();
    const payload = { v: 2 as const, local: { "ledgink.v1": "{}" },
      idbBundles: { v1: "{}" }, idbEntries: { "v1:1": { seq: 1 } } };
    expect(parseLockedPayload(serializeLockedPayload(payload))).toEqual(payload);
  });
});
