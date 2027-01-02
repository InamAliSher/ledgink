// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { keyed } from "./list-cap";
import { encryptSyncText, parseEnvelopeText } from "./sync";

const sources = import.meta.glob("../**/*.{ts,tsx}", {
  query: "?raw", import: "default", eager: true,
}) as Record<string, string>;
const serverSource = import.meta.glob("../../server/index.mjs", {
  query: "?raw", import: "default", eager: true,
}) as Record<string, string>;
const srcFiles = Object.keys(sources)
  .map((f) => f.startsWith("./") ? `src/core/${f.slice(2)}` : `src/${f.slice(3)}`)
  .filter((f) => !f.includes(".test."));
const read = (f: string): string => {
  if (f === "server/index.mjs") return Object.values(serverSource)[0] ?? "";
  const src = f.startsWith("src/core/")
    ? sources[`./${f.slice(9)}`] ?? sources[`../core/${f.slice(9)}`]
    : sources[`../${f.slice(4)}`];
  if (src === undefined) throw new Error(`missing source ${f}`);
  return src;
};

describe("JSON.parse borders", () => {
  it("envelope text parse refuses corrupt, oversize and wrong-shape input", async () => {
    const good = await encryptSyncText("books", "passphrase");
    expect(parseEnvelopeText(JSON.stringify(good))).toEqual(good);
    for (const bad of ["", "not json", "[]", "null", "123",
      JSON.stringify({ ...good, cipher: "!!!" }),
      JSON.stringify({ ...good, v: 2 }), undefined, null, 42]) {
      expect(parseEnvelopeText(bad)).toBeNull();
    }
    expect(parseEnvelopeText("x".repeat(65_000_001))).toBeNull();
  });

  it("JSON.parse stays inside audited border modules", () => {
    // Every parse site was audited for a pre-parse cap and a
    // try/catch (or a caller that converts the throw). A new file
    // parsing JSON must join this list deliberately, with both.
    const allowed = new Set([
      "src/core/companies.ts", "src/core/idb.ts", "src/core/sync.ts",
      "src/core/snapshot.ts", "src/core/relay.ts",
      "src/core/workflow-storage.ts", "src/core/storage.ts",
      "src/core/share-feedback.ts", "src/core/prefs.ts",
      "src/core/at-rest.ts", "src/core/storage-assertions.ts",
    ]);
    const offenders = srcFiles.filter((f) => read(f).includes("JSON.parse") && !allowed.has(f));
    expect(offenders).toEqual([]);
    // Panels/hooks go through the envelope border, never raw parse.
    for (const f of ["src/features/settings/SyncPanel.tsx",
      "src/features/journal/use-backup-actions.ts",
      "src/features/journal/use-autosave.ts"]) {
      expect(read(f)).not.toContain("JSON.parse");
    }
    // Server stored rows parse through the corrupt-row filter.
    const server = read("server/index.mjs");
    expect(server).toContain("storedJson");
    expect(server).not.toMatch(/JSON\.parse\(row\./);
    expect(server).not.toMatch(/JSON\.parse\(r\.body\)/);
  });
});

describe("stable row keys", () => {
  it("keyed pairs identity keys, suffixing exact duplicates only", () => {
    const rows = [{ id: "a" }, { id: "b" }, { id: "a" }];
    expect(keyed(rows, (r) => r.id).map((r) => r.key)).toEqual(["a", "b", "a#2"]);
    // Reordering keeps each row's key with the row.
    const moved = keyed([rows[1]!, rows[0]!], (r) => r.id);
    expect(moved.map((r) => r.key)).toEqual(["b", "a"]);
  });

  it("no panel keys rows by render index", () => {
    const offenders = srcFiles.filter((f) => f.endsWith(".tsx"))
      .filter((f) => /key=\{(i|index|idx)\}/.test(read(f))
        || /key=\{`[^`]*\$\{(i|index|idx)\}`\}/.test(read(f)));
    expect(offenders).toEqual([]);
    // Editable rows carry their own id so removal cannot shift
    // another row's input state onto the row below.
    expect(read("src/features/journal/panel-documents.tsx")).toContain("key={line.id}");
    expect(read("src/features/journal/panel-opening-balances.tsx")).toContain("key={row.id}");
  });
});

describe("resource cleanup", () => {
  it("object URLs are created and revoked in one helper only", () => {
    const creators = srcFiles.filter((f) => read(f).includes("createObjectURL"));
    expect(creators).toEqual(["src/ui/download.ts"]);
    expect(read("src/ui/download.ts")).toContain("revokeObjectURL");
  });

  it("event listeners are removed or registered once", () => {
    for (const f of srcFiles.filter((x) => read(x).includes("addEventListener"))) {
      const src = read(f);
      expect(src.includes("removeEventListener") || src.includes("{ once: true }"), f).toBe(true);
    }
  });

  it("camera tracks stop in a finally and relay reader lock is released", () => {
    const barcode = read("src/features/journal/panel-barcode-search-panel.tsx");
    expect(barcode).toMatch(/finally \{[^}]*getTracks\(\)\.forEach\(\(t\) => t\.stop\(\)\)/);
    const relay = read("src/core/relay.ts");
    expect(relay).toContain("reader.releaseLock()");
    // Timeout spans body consumption, not just headers.
    expect(relay).toContain("consume: (response: Response) => Promise<T>");
    expect(relay).toContain("response?.body?.cancel()");
  });
});
