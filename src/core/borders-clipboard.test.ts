// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { buildMailto, sanitizeMailText, MAX_MAILTO_BODY_CHARS } from "./mailto";
import { dateTimeFormat, numberFormat } from "./intl-cache";
const sources = import.meta.glob("../**/*.{ts,tsx}", {
  query: "?raw", import: "default", eager: true,
}) as Record<string, string>;
const srcFiles = (): string[] => Object.keys(sources)
  .map((f) => f.startsWith("./") ? `src/core/${f.slice(2)}` : `src/${f.slice(3)}`)
  .filter((f) => !f.includes(".test."));
const read = (f: string): string => {
  const src = f.startsWith("src/core/")
    ? sources[`./${f.slice(9)}`] ?? sources[`../core/${f.slice(9)}`]
    : sources[`../${f.slice(4)}`];
  if (src === undefined) throw new Error(`missing source ${f}`);
  return src;
};

describe("company key, clipboard, cross-tab and reader borders", () => {
  it("no panel reimplements the company key or reads activeCompany raw", () => {
    const allowed = new Set([
      "src/core/companies.ts",
      "src/features/journal/screen-panels-tail.tsx",
    ]);
    for (const file of srcFiles()) {
      if (allowed.has(file)) continue;
      const text = read(file);
      // Reading the stored value is fine only through readStored +
      // companyScopedKey, which validates the name first.
      if (text.includes("ledgink.activeCompany")) {
        expect(text, file).toContain("companyScopedKey");
        expect(text, file).toContain('readStored("ledgink.activeCompany")');
        expect(text, file).not.toContain('localStorage.getItem("ledgink.activeCompany")');
      }
    }
  });

  it("clipboard success shows only after the write resolves", () => {
    const text = read("src/features/journal/panel-payment-link-panel.tsx");
    expect(text).toContain("await navigator.clipboard.writeText");
    expect(text).toContain('L("Copy failed. Copy it manually.")');
    expect(text).not.toContain("void navigator.clipboard");
    for (const file of srcFiles()) {
      if (file.endsWith("panel-payment-link-panel.tsx")) continue;
      expect(read(file), file).not.toContain("navigator.clipboard");
    }
  });

  it("cross-tab messages are shape-validated before use", () => {
    const text = read("src/features/journal/use-cross-tab.ts");
    expect(text).toContain('typeof company !== "string"');
    expect(text).toContain('typeof tabId !== "string"');
    expect(text).not.toContain("as { company?: string; tabId?: string }");
  });

  it("every FileReader handles error and abort", () => {
    for (const file of srcFiles()) {
      const text = read(file);
      if (!text.includes("new FileReader")) continue;
      expect(text, file).toContain(".onerror");
      expect(text, file).toContain(".onabort");
    }
  });

  it("mailto drafts are bounded and lone surrogates never throw", () => {
    expect(sanitizeMailText("a\uD800b\uDC00c😀")).toBe("a�b�c😀");
    const href = buildMailto("s".repeat(500), "x".repeat(50_000) + "\uD800");
    const body = decodeURIComponent(href.split("&body=")[1]!);
    expect(body.length).toBeLessThanOrEqual(MAX_MAILTO_BODY_CHARS);
    expect(() => buildMailto("\uD800", "\uDC00")).not.toThrow();
    for (const file of ["src/core/email-draft.ts", "src/core/reminders.ts"]) {
      expect(read(file), file).toContain("buildMailto(subject, body)");
      expect(read(file), file).not.toContain("encodeURIComponent(subject)");
    }
  });

  it("Intl formatters are cached and reused", () => {
    expect(numberFormat("en-AU")).toBe(numberFormat("en-AU"));
    expect(dateTimeFormat("en-AU", { day: "numeric" }))
      .toBe(dateTimeFormat("en-AU", { day: "numeric" }));
    expect(numberFormat("en-AU")).not.toBe(numberFormat("de-DE"));
    for (const file of srcFiles()) {
      if (file.endsWith("intl-cache.ts")) continue;
      const text = read(file);
      expect(text, file).not.toContain("new Intl.DateTimeFormat");
      expect(text, file).not.toContain("new Intl.NumberFormat");
      expect(text, file).not.toContain("new Intl.ListFormat");
    }
  });

  it("document balances compute once per row", () => {
    for (const file of [
      "src/features/journal/panel-documents.tsx",
      "src/features/journal/panel-payment-link-panel.tsx",
      "src/core/reminders.ts",
    ]) {
      const calls = read(file).match(/docBalance\(/g) ?? [];
      expect(calls.length, file).toBeLessThanOrEqual(2);
    }
  });
});
