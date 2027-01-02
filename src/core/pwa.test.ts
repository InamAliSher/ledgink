// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import sw from "../../public/sw.js?raw";
describe("PWA shell", () => {
  it("hand service worker is network-first for navigation", () => {
    expect(sw).toContain("ledgink-shell-v7");
    expect(sw).toContain('event.request.mode === "navigate"');
    // Localised manifest written by the app is served by the worker.
    expect(sw).toContain("manifest.webmanifest?localised=1");
    // Bounded cache: shell routes only, no query-variant filling,
    // navigation caches HTML only.
    expect(sw).toContain("const cacheable");
    expect(sw).toContain("!url.search");
    expect(sw).toContain('"/assets/"');
    expect(sw).toContain("if (!cacheable(url)) return;");
    expect(sw).toContain('includes("text/html")');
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
import storage from "./storage.ts?raw";
describe("file size guard", () => {
  it("large screens do not grow", () => {
    expect(journal.split("\n").length).toBeLessThan(520);
    expect(panels.split("\n").length).toBeLessThan(300);
    expect(storage.split("\n").length).toBeLessThan(460);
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
