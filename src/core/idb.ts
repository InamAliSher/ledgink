// SPDX-License-Identifier: Apache-2.0
// IndexedDB bundle store: same versioned JSON as localStorage,
// larger quota. localStorage remains the synchronous fallback.
import { validEntryRows } from "./entry-rows";
const DB_NAME = "ledgink";
const STORE = "bundle";
const ENTRIES = "entries";
const KEY = "v1";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 2);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE); if (!req.result.objectStoreNames.contains(ENTRIES)) req.result.createObjectStore(ENTRIES); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function idbSave(json: string, key: string = KEY, entriesChanged = true): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE, ENTRIES], "readwrite");
    tx.objectStore(STORE).put(json, key);
    try {
      // Pre-parse cap aligned with the backup bundle cap.
      if (!entriesChanged || json.length > 50_000_000) throw new Error("entries unchanged");
      const parsed = JSON.parse(json) as { entries?: unknown };
      const store = tx.objectStore(ENTRIES);
      // Append-only: insert new sequence rows in the same transaction
      // as the bundle; existing rows are never deleted or overwritten.
      const range = IDBKeyRange.bound(`${key}:`, `${key}:\uffff`);
      const keysReq = store.getAllKeys(range);
      keysReq.onsuccess = () => {
        const existing = new Set(keysReq.result.map(String));
        // First valid row wins; duplicates and corrupt records are
        // isolated and never overwrite an append-only row.
        for (const entry of validEntryRows(parsed.entries)) {
          if (!existing.has(`${key}:${entry.seq}`)) {
            store.put(entry, `${key}:${entry.seq}`);
          }
        }
      };
    } catch { /* bundle remains authoritative */ }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function idbLoad(key: string = KEY): Promise<string | null> {
  const db = await openDb();
  const value = await new Promise<string | null>((resolve, reject) => {
    const req = db.transaction(STORE, "readonly").objectStore(STORE).get(key);
    req.onsuccess = () => resolve(typeof req.result === "string" ? req.result : null);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return value;
}


/** Load append-only entry rows for a bundle key, sequence ordered.
 *  Used to prove crash/reload recovery independent of the bundle. */
export async function idbLoadEntryRows(key: string = KEY): Promise<Record<string, unknown>[]> {
  const db = await openDb();
  const rows = await new Promise<Record<string, unknown>[]>((resolve, reject) => {
    const range = IDBKeyRange.bound(`${key}:`, `${key}:\uffff`);
    const req = db.transaction(ENTRIES, "readonly").objectStore(ENTRIES).getAll(range);
    req.onsuccess = () => resolve(validEntryRows(req.result)
      .sort((a, b) => a.seq - b.seq));
    req.onerror = () => reject(req.error);
  });
  db.close();
  return rows;
}

/** Export every bundle and entry row, for encryption at rest. The
 *  locked copy must contain the IndexedDB books too, or locking
 *  would leave a plain-text copy behind. */
export async function idbExportAll(): Promise<{
  bundles: Record<string, string>; entries: Record<string, unknown>;
}> {
  const db = await openDb();
  const read = (store: string) => new Promise<[string, unknown][]>((resolve, reject) => {
    const objectStore = db.transaction(store, "readonly").objectStore(store);
    const keysReq = objectStore.getAllKeys();
    const valuesReq = objectStore.getAll();
    let keys: IDBValidKey[] | null = null;
    let values: unknown[] | null = null;
    const done = () => {
      if (keys && values) resolve(keys.map((k, i) => [String(k), values![i]]));
    };
    keysReq.onsuccess = () => { keys = keysReq.result; done(); };
    valuesReq.onsuccess = () => { values = valuesReq.result; done(); };
    keysReq.onerror = () => reject(keysReq.error);
    valuesReq.onerror = () => reject(valuesReq.error);
  });
  const bundles: Record<string, string> = Object.create(null);
  for (const [key, value] of await read(STORE)) {
    if (typeof value === "string") bundles[key] = value;
  }
  const entries: Record<string, unknown> = Object.create(null);
  for (const [key, value] of await read(ENTRIES)) entries[key] = value;
  db.close();
  return { bundles, entries };
}

/** Remove every plain-text bundle and entry row (locking). */
export async function idbClearAll(): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE, ENTRIES], "readwrite");
    tx.objectStore(STORE).clear();
    tx.objectStore(ENTRIES).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

/** Restore bundles and entry rows from a locked payload (unlocking). */
export async function idbImportAll(data: {
  bundles: Record<string, string>; entries: Record<string, unknown>;
}): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE, ENTRIES], "readwrite");
    for (const [key, value] of Object.entries(data.bundles)) {
      tx.objectStore(STORE).put(value, key);
    }
    for (const [key, value] of Object.entries(data.entries)) {
      tx.objectStore(ENTRIES).put(value, key);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}
