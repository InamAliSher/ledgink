// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import sw from "../../public/sw.js?raw";
describe("PWA shell", () => {
  it("hand service worker is network-first for navigation", () => {
    expect(sw).toContain("ledgink-shell-v4");
    expect(sw).toContain('event.request.mode === "navigate"');
  });
});
