// SPDX-License-Identifier: Apache-2.0
import type { SyncEnvelope } from "./sync";

export function relayBase(server: string): string {
  const url = new URL(server.trim());
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol !== "https:" && !local) throw new Error("Relay server must use https");
  return url.origin + url.pathname.replace(/\/$/, "");
}

export function relayRoom(company: string): string {
  let h = 5381; for (const ch of company) h = ((h << 5) + h + ch.charCodeAt(0)) >>> 0;
  return `books-${h.toString(36)}`;
}
export async function pushRelay(
  server: string, token: string, envelope: SyncEnvelope, fetchFn: typeof fetch = fetch, room = "books",
): Promise<void> {
  const response = await fetchFn(`${relayBase(server)}/api/sync/${room}`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify(envelope),
  });
  if (!response.ok) throw new Error(`Relay push refused (${response.status})`);
}

export async function pullRelay(
  server: string, token: string, fetchFn: typeof fetch = fetch, room = "books",
): Promise<SyncEnvelope> {
  const response = await fetchFn(`${relayBase(server)}/api/sync/${room}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error(`Relay pull refused (${response.status})`);
  const envelopes = await response.json() as SyncEnvelope[];
  const latest = envelopes.at(-1);
  if (!latest) throw new Error("No encrypted books on relay yet");
  return latest;
}
