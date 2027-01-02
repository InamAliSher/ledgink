// SPDX-License-Identifier: Apache-2.0
function attachmentStoreName() { return "ledgink-attachments"; }
export async function saveAttachmentBlob(id: string, blob: Blob): Promise<void> {
  try {
    const root = await navigator.storage.getDirectory();
    const handle = await root.getFileHandle(`attachment-${id}`, { create: true });
    const writable = await handle.createWritable();
    await writable.write(blob); await writable.close(); return;
  } catch { /* OPFS unavailable: IndexedDB fallback */ }
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction("blobs", "readwrite");
    tx.objectStore("blobs").put(blob, id);
    tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error);
  });
  db.close();
}
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(attachmentStoreName(), 1);
    request.onupgradeneeded = () => request.result.createObjectStore("blobs");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export async function attachmentHash(blob: Blob): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function loadAttachmentBlob(id: string): Promise<Blob | null> {
  try {
    const root = await navigator.storage.getDirectory();
    const handle = await root.getFileHandle(`attachment-${id}`);
    const file = await handle.getFile();
    if (file instanceof Blob) return file;
  } catch { /* OPFS unavailable or missing: IndexedDB fallback */ }
  // Blobs saved through the IndexedDB fallback must load from there.
  let db: IDBDatabase | null = null;
  try {
    db = await openDb();
    const value = await new Promise<unknown>((resolve, reject) => {
      const req = db!.transaction("blobs", "readonly").objectStore("blobs").get(id);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return value instanceof Blob ? value : null;
  } catch { return null; } finally { db?.close(); }
}

/** Attachment blobs duplicate the dataUrl kept in the books bundle,
 *  so locking can delete the plain blob copies; the restored bundle
 *  still carries the attachment itself. */
export async function clearAttachmentBlobs(): Promise<void> {
  try {
    const root = await navigator.storage.getDirectory();
    const names: string[] = [];
    for await (const name of (root as unknown as {
      keys: () => AsyncIterable<string>;
    }).keys()) {
      if (name.startsWith("attachment-")) names.push(name);
    }
    for (const name of names) await root.removeEntry(name);
  } catch { /* OPFS unavailable or empty */ }
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction("blobs", "readwrite");
    tx.objectStore("blobs").clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}
