// SPDX-License-Identifier: Apache-2.0
// Both sync paths: encrypted file first, self-hosted relay optional.
// Relay and file carry ciphertext only; passphrase never leaves device.
export interface SyncCommand { id: string; device: string; clock: number; kind: string; payload: string }
export interface SyncEnvelope { v: 1; salt: string; iv: string; cipher: string }

const b64 = (bytes: Uint8Array) => {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
};
const unb64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

async function keyFor(passphrase: string, salt: Uint8Array) {
  const material = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: 310000, hash: "SHA-256" },
    material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export async function encryptSyncText(text: string, passphrase: string): Promise<SyncEnvelope> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyFor(passphrase, salt);
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv as BufferSource }, key,
    new TextEncoder().encode(text));
  return { v: 1, salt: b64(salt), iv: b64(iv), cipher: b64(new Uint8Array(cipher)) };
}

export async function decryptSyncText(envelope: SyncEnvelope, passphrase: string): Promise<string> {
  if (envelope.v !== 1 || !envelope.salt || !envelope.iv || !envelope.cipher) {
    throw new Error("That file is not a Ledgink encrypted sync file");
  }
  const key = await keyFor(passphrase, unb64(envelope.salt));
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: unb64(envelope.iv) as BufferSource }, key,
    unb64(envelope.cipher) as BufferSource);
  return new TextDecoder().decode(plain);
}

export const encryptSyncLog = (commands: SyncCommand[], passphrase: string) =>
  encryptSyncText(JSON.stringify(commands), passphrase);
export async function decryptSyncLog(envelope: SyncEnvelope, passphrase: string): Promise<SyncCommand[]> {
  return JSON.parse(await decryptSyncText(envelope, passphrase)) as SyncCommand[];
}

// Union merge by id. Same id, different payload = conflict, never
// silent winner: both kept flagged for needs-attention.
export function mergeSyncLogs(a: SyncCommand[], b: SyncCommand[]) {
  const byId = new Map<string, SyncCommand>();
  const conflicts: SyncCommand[] = [];
  for (const command of [...a, ...b]) {
    const existing = byId.get(command.id);
    if (!existing) byId.set(command.id, command);
    else if (existing.payload !== command.payload) conflicts.push(command);
  }
  const merged = [...byId.values()].sort(
    (x, y) => x.clock - y.clock || x.device.localeCompare(y.device));
  return { merged, conflicts };
}
