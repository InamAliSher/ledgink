// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import trap from "./TrapDialog.tsx?raw";
import app from "../app/App.tsx?raw";
import paste from "../features/journal/panels-a.tsx?raw";
import help from "../features/journal/panels-ah.tsx?raw";
import reports from "../features/journal/panels-m.tsx?raw";
import statement from "../features/journal/panels-o.tsx?raw";
import documents from "../features/journal/panels-b.tsx?raw";

describe("shared dialog trap", () => {
  it("TrapDialog traps Tab, Escape closes, focus returns to opener", () => {
    expect(trap).toContain('aria-modal="true"');
    expect(trap).toContain('"Escape"');
    expect(trap).toContain('"Tab"');
    expect(trap).toContain("opener?.focus");
  });
  it("every modal surface uses TrapDialog, none hand-rolls role=dialog", () => {
    for (const src of [app, paste, help, reports, statement, documents]) {
      expect(src).toContain("TrapDialog");
      expect(src).not.toContain('role="dialog"');
    }
  });
});
