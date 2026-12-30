// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import sw from "../../public/sw.js?raw";
describe("PWA shell", () => {
  it("hand service worker is network-first for navigation", () => {
    expect(sw).toContain("ledgink-shell-v4");
    expect(sw).toContain('event.request.mode === "navigate"');
  });
});
import ctx from "../features/journal/screen-panels-context.ts?raw";
describe("typed panels guard", () => {
  it("only one explicit any remains", () => {
    expect((ctx.match(/ComponentType<any>/g) ?? []).length).toBe(1);
  });
});
import journal from "../features/journal/JournalScreen.tsx?raw";
import panels from "../features/journal/ScreenPanels.tsx?raw";
describe("file size guard", () => {
  it("large screens do not grow", () => {
    expect(journal.split("\n").length).toBeLessThan(1100);
    expect(panels.split("\n").length).toBeLessThan(720);
  });
});
