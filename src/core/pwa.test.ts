// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
describe("PWA shell", () => {
  it("hand service worker is network-first for navigation", () => {
    const sw = readFileSync("public/sw.js", "utf8");
    expect(sw).toContain("ledgink-shell-v4");
    expect(sw).toContain('event.request.mode === "navigate"');
    expect(sw).toContain("caches.match");
  });
});
