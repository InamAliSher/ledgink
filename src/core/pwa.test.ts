// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import sw from "../../public/sw.js?raw";
describe("PWA shell", () => {
  it("hand service worker is network-first for navigation", () => {
    expect(sw).toContain("ledgink-shell-v5");
    expect(sw).toContain('event.request.mode === "navigate"');
  });
});
import ctx from "../features/journal/screen-panels-context.ts?raw";
describe("typed panels guard", () => {
  it("no explicit any remains", () => {
    expect((ctx.match(/ComponentType<any>/g) ?? []).length).toBe(0);
  });
});
import journal from "../features/journal/JournalScreen.tsx?raw";
import panels from "../features/journal/ScreenPanels.tsx?raw";
describe("file size guard", () => {
  it("large screens do not grow", () => {
    expect(journal.split("\n").length).toBeLessThan(900);
    expect(panels.split("\n").length).toBeLessThan(600);
  });
});
import pkg from "../../package.json";
describe("Workbox decision guard", () => {
  it("no workbox dependency; hand SW stays small", () => {
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    expect(Object.keys(deps).filter((d) => d.includes("workbox") || d.includes("vite-plugin-pwa"))).toEqual([]);
    expect(sw.length).toBeLessThan(3000);
    expect(sw).toContain("caches.delete");
  });
});
