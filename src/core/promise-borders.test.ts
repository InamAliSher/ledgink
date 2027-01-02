// SPDX-License-Identifier: Apache-2.0
// @ts-expect-error node types are not bundled; vitest runs this in node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadDictionaryWithRetry } from "../i18n/dictionaries";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

describe("user-facing promise borders", () => {
  it("retries a failed dictionary load a bounded number of times", async () => {
    let calls = 0;
    const flaky = async () => {
      calls += 1;
      if (calls < 3) throw new Error("chunk failed");
      return {};
    };
    await expect(loadDictionaryWithRetry("es-ES", flaky, 3, 0)).resolves.toBe(true);
    expect(calls).toBe(3);
  });

  it("reports failure instead of rejecting when every attempt fails", async () => {
    let calls = 0;
    const broken = async (): Promise<Record<string, string>> => {
      calls += 1;
      throw new Error("chunk failed");
    };
    await expect(loadDictionaryWithRetry("es-ES", broken, 3, 0)).resolves.toBe(false);
    expect(calls).toBe(3);
    await expect(loadDictionaryWithRetry("es-ES", broken, 99, 0)).resolves.toBe(false);
    expect(calls).toBe(8);
  });

  it("pins a catch on each audited user-facing promise", () => {
    const app = read("../app/App.tsx");
    expect(app).toContain("loadDictionaryWithRetry(locale)");
    expect(app).toMatch(/loadDictionaryWithRetry\(locale\)[\s\S]*?\.catch\(/);
    expect(app).toContain('import("../design/fonts-urdu.css").catch(');
    const bank = read("../features/journal/panel-bank-panel.tsx");
    expect(bank).toMatch(/f\.text\(\)[\s\S]*?\.catch\(\(\) => setFileNote\(/);
    const posted = read("../features/journal/panel-posted-entries.tsx");
    expect(posted).toMatch(/verifyChain\(entries\)[\s\S]*?\.catch\(\(\) => setChainResult\(/);
    // Stale success is cleared before a new verification runs.
    expect(posted.indexOf('setChainResult("");')).toBeLessThan(posted.indexOf("verifyChain(entries)"));
  });
});
