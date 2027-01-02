// SPDX-License-Identifier: Apache-2.0
import type { SyncEnvelope } from "./sync";

export function relayBase(server: string): string {
  // Whitespace/control characters are refused outright: URL parsing
  // silently strips some of them, which would send the bearer token
  // to a different address than the one shown. Embedded credentials,
  // a query string and a fragment are refused for the same reason.
  if (!server || server.length > 2048 || /\s/.test(server)
    || [...server].some((ch) => { const c = ch.codePointAt(0) ?? 0; return c < 0x20 || c === 0x7f; })) {
    throw new Error("Relay server must use https");
  }
  const url = new URL(server);
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]";
  if ((url.protocol !== "https:" && !local) || !url.hostname || url.username || url.password
    || url.search || url.hash) {
    throw new Error("Relay server must use https");
  }
  return url.origin + url.pathname.replace(/\/+$/, "");
}

export function relayRoom(company: string): string {
  let h = 5381; for (const ch of company) h = ((h << 5) + h + ch.charCodeAt(0)) >>> 0;
  return `books-${h.toString(36)}`;
}
// Room and token are path/header material: a room carrying slashes or
// dot segments would address a different endpoint, and a token with
// whitespace or controls cannot be a bearer header value.
function relayUrl(server: string, room: string): string {
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(room)) throw new Error("Relay details are not valid");
  return `${relayBase(server)}/api/sync/${room}`;
}
function bearer(token: string): string {
  if (!token || token.length > 4096 || /\s/.test(token)
    || [...token].some((ch) => { const c = ch.codePointAt(0) ?? 0; return c < 0x20 || c === 0x7f; })) {
    throw new Error("Relay details are not valid");
  }
  return `Bearer ${token}`;
}
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;
function validEnvelope(value: unknown): value is SyncEnvelope {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const e = value as Record<string, unknown>;
  return e.v === 1
    && typeof e.salt === "string" && BASE64.test(e.salt) && e.salt.length <= 128
    && typeof e.iv === "string" && BASE64.test(e.iv) && e.iv.length <= 128
    && typeof e.cipher === "string" && BASE64.test(e.cipher) && e.cipher.length > 0;
}
export async function pushRelay(
  server: string, token: string, envelope: SyncEnvelope, fetchFn: typeof fetch = fetch, room = "books",
): Promise<void> {
  if (!validEnvelope(envelope)) throw new Error("Relay details are not valid");
  const response = await fetchFn(relayUrl(server, room), {
    method: "POST",
    headers: { "content-type": "application/json", authorization: bearer(token) },
    body: JSON.stringify(envelope),
  });
  if (!response.ok) throw new Error(`Relay push refused (${response.status})`);
}

export async function pullRelay(
  server: string, token: string, fetchFn: typeof fetch = fetch, room = "books",
): Promise<SyncEnvelope> {
  const response = await fetchFn(relayUrl(server, room), {
    headers: { authorization: bearer(token) },
  });
  if (!response.ok) throw new Error(`Relay pull refused (${response.status})`);
  const envelopes = await response.json() as unknown;
  if (!Array.isArray(envelopes)) throw new Error("Relay response is not valid");
  const latest = envelopes.at(-1) as unknown;
  if (!latest) throw new Error("No encrypted books on relay yet");
  if (!validEnvelope(latest)) throw new Error("Relay response is not valid");
  return latest;
}

export async function pullRelaySince(server: string, token: string, since: number, fetchFn: typeof fetch = fetch, room = "books"): Promise<{ cursor: number; envelopes: SyncEnvelope[] }> {
  if (!Number.isSafeInteger(since) || since < 0) throw new Error("Relay details are not valid");
  const response = await fetchFn(`${relayUrl(server, room)}?since=${since}`, { headers: { authorization: bearer(token) } });
  if (!response.ok) throw new Error(`Relay pull refused (${response.status})`);
  const data = await response.json() as { cursor?: unknown; items?: unknown };
  if (!data || typeof data !== "object" || !Number.isSafeInteger(data.cursor)
    || (data.cursor as number) < since || !Array.isArray(data.items)) {
    throw new Error("Relay response is not valid");
  }
  const envelopes: SyncEnvelope[] = [];
  let lastSeq = since;
  for (const item of data.items as unknown[]) {
    const row = item as { seq?: unknown; envelope?: unknown } | null;
    if (!row || typeof row !== "object" || !Number.isSafeInteger(row.seq)
      || (row.seq as number) <= lastSeq || !validEnvelope(row.envelope)) {
      throw new Error("Relay response is not valid");
    }
    lastSeq = row.seq as number;
    envelopes.push(row.envelope);
  }
  if ((data.cursor as number) < lastSeq) throw new Error("Relay response is not valid");
  return { cursor: data.cursor as number, envelopes };
}
