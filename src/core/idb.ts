// SPDX-License-Identifier: Apache-2.0
// IndexedDB bundle store: same versioned JSON as localStorage,
// larger quota. localStorage remains the synchronous fallback.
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

export async function idbSave(json: string, key: string = KEY): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE, ENTRIES], "readwrite");
    tx.objectStore(STORE).put(json, key);
    try {
      const parsed = JSON.parse(json) as { entries?: { seq?: number }[] };
      const store = tx.objectStore(ENTRIES);
      store.clear();
      for (const entry of parsed.entries ?? []) if (typeof entry.seq === "number") store.put(entry, `${key}:${entry.seq}`);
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

export async function idbEntries(key: string = KEY): Promise<unknown[]> {
  const db = await openDb();
  const values = await new Promise<unknown[]>((resolve, reject) => {
    const req = db.transaction(ENTRIES, "readonly").objectStore(ENTRIES)
      .getAll(IDBKeyRange.bound(`${key}:`, `${key}:\uffff`));
    req.onsuccess = () => resolve(req.result as unknown[]);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return values;
}
