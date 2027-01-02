// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
const sources = import.meta.glob("../**/*.{ts,tsx}", {
  query: "?raw", import: "default", eager: true,
}) as Record<string, string>;
const read = (f: string): string => {
  const src = f.startsWith("src/core/")
    ? sources[`./${f.slice(9)}`] ?? sources[`../core/${f.slice(9)}`]
    : sources[`../${f.slice(4)}`];
  if (src === undefined) throw new Error(`missing source ${f}`);
  return src;
};
const srcFiles = (): string[] => Object.keys(sources)
  .map((f) => f.startsWith("./") ? `src/core/${f.slice(2)}` : `src/${f.slice(3)}`)
  .filter((f) => !f.includes(".test."));

describe("storage-write failure honesty", () => {
  it("workflow saves are guarded, announced and keep the typed label", () => {
    const text = read("src/features/settings/WorkflowPanel.tsx");
    expect(text).toContain("Not saved on this device.");
    expect(text).toContain("const persist = (key: string, value: string): boolean");
    expect(text).toContain('role="status"');
    // The label clears only when the write landed.
    expect(text).toContain("])) setLabel(\"\")");
    expect(text).toContain("])) setDocName(\"\")");
    // Ids come from the app helper, which works on non-secure origins.
    expect(text).toContain("uuidv7()");
    for (const file of srcFiles()) {
      expect(read(file), file).not.toContain("crypto.randomUUID");
    }
  });

  it("feedback persistence reports failure and receipt stash is separate from OCR", () => {
    const text = read("src/features/settings/SetupToolsPanel.tsx");
    expect(text).toContain("const persistFeedback = (items: string[]): boolean");
    expect(text).toContain('L("Feedback could not be saved in this browser.")');
    expect(text).toContain(
      "Receipt text read, but it could not be kept for the receipt draft. Paste it in Bills instead.");
    // The sessionStorage stash has its own guard, after the OCR read.
    const ocr = text.indexOf("await readReceiptImage(file)");
    const stash = text.indexOf("sessionStorage.setItem(RECEIPT_TEXT_KEY, text)");
    expect(ocr).toBeGreaterThan(-1);
    expect(stash).toBeGreaterThan(ocr);
    expect(text.slice(ocr, stash)).toContain("try {");
  });

  it("lock failures are localised and unlock keeps the locked copy until restore verifies", () => {
    const text = read("src/features/settings/SyncPanel.tsx");
    expect(text).toContain('L("Locking failed. Nothing was locked; your plain-text books are unchanged.")');
    expect(text).toContain('L("Books are locked, but some plain-text copies could not be removed. Unlock, then lock again.")');
    expect(text).toContain('L("Unlock stopped while restoring. The locked copy is kept; unlock again to retry.")');
    // Wrong-passphrase wording belongs to the decrypt phase only.
    const unlock = text.slice(text.indexOf('L("Unlock books")') - 4000);
    expect(unlock).toContain('L("Unlock stopped while restoring.');
    expect(text.match(/setStatus\(L\("Unlock refused: wrong passphrase\."\)\)/g)).toHaveLength(2);
    // The locked copy is removed only after the read-back check.
    const verify = text.indexOf("const verified = Object.entries(payload.local)");
    const remove = text.indexOf("localStorage.removeItem(AT_REST_KEY);", verify);
    expect(verify).toBeGreaterThan(-1);
    expect(remove).toBeGreaterThan(verify);
    // Lock verifies the encrypted copy before removing plain copies.
    const stored = text.indexOf("encryptedStored = true");
    const clear = text.indexOf("await idbClearAll();", stored);
    expect(stored).toBeGreaterThan(-1);
    expect(clear).toBeGreaterThan(stored);
  });

  it("assertion, restore, accepted-log and autosave-lock writes are honest", () => {
    const tb = read("src/features/journal/panel-trial-balance.tsx");
    // Write first, show only when saved, failure announced localised.
    expect(tb.indexOf("localStorage.setItem(assertionsKeyFor(company)"))
      .toBeLessThan(tb.indexOf("setAssertions(next)"));
    expect(tb).toContain('role="status"');
    const journal = read("src/features/journal/JournalScreen.tsx");
    expect(journal).toContain("Approvals and inbox were not saved on this device.");
    const backup = read("src/features/journal/use-backup-actions.ts");
    expect(backup).toContain("A pre-replace snapshot could not be kept on this device.");
    expect(backup).toContain("const snapshotBeforeReplace = (): boolean");
    const sync = read("src/features/settings/SyncPanel.tsx");
    expect(sync).toContain("acceptedSaved");
    expect(sync).not.toContain("storage unavailable");
    const autosave = read("src/features/journal/use-autosave.ts");
    // A rejected lock request falls back to saving directly once.
    expect(autosave).toContain(".catch(runOnce)");
    expect(autosave).toContain("const runOnce");
  });
});
