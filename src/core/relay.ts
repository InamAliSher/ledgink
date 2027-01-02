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
/** Response borders: a relay is a dumb mailbox, but its answer is
 *  read whole into memory, so body size, item count and cipher size
 *  are capped and every request times out instead of hanging. The
 *  cipher cap sits above a 50 MB books backup, base64 included. */
export const MAX_RELAY_CIPHER_CHARS = 72_000_000;
export const MAX_RELAY_RESPONSE_BYTES = 80_000_000;
export const MAX_RELAY_ITEMS = 1_000;
export const RELAY_TIMEOUT_MS = 30_000;

/** One timeout covers headers and body: clearing it when headers
 *  arrive would let a slow-drip body hang the pull forever. The
 *  consume callback runs inside the timeout, and any unread body
 *  is cancelled so the connection is released. */
async function relayFetch<T>(
  fetchFn: typeof fetch, url: string, init: RequestInit,
  consume: (response: Response) => Promise<T>,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), RELAY_TIMEOUT_MS);
  let response: Response | undefined;
  try {
    response = await fetchFn(url, { ...init, signal: controller.signal });
    return await consume(response);
  } catch (err) {
    if (controller.signal.aborted) throw new Error("Relay request timed out");
    throw err;
  } finally {
    clearTimeout(timer);
    await response?.body?.cancel().catch(() => undefined);
  }
}

/** Read a relay JSON body with a hard byte cap: content-length is
 *  checked first, then the stream is counted as it arrives, so an
 *  oversize or endless body is refused instead of buffered whole. */
async function relayJson(response: Response): Promise<unknown> {
  const declared = Number(response.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_RELAY_RESPONSE_BYTES) {
    throw new Error("Relay response is not valid");
  }
  let text: string;
  if (response.body) {
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = []; let total = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > MAX_RELAY_RESPONSE_BYTES) {
          await reader.cancel().catch(() => undefined);
          throw new Error("Relay response is not valid");
        }
        chunks.push(value);
      }
    } finally { reader.releaseLock(); }
    const bytes = new Uint8Array(total); let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    text = new TextDecoder().decode(bytes);
  } else {
    text = await response.text();
    if (text.length > MAX_RELAY_RESPONSE_BYTES) throw new Error("Relay response is not valid");
  }
  try { return JSON.parse(text) as unknown; }
  catch { throw new Error("Relay response is not valid"); }
}
function validEnvelope(value: unknown): value is SyncEnvelope {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const e = value as Record<string, unknown>;
  return e.v === 1
    && typeof e.salt === "string" && BASE64.test(e.salt) && e.salt.length <= 128
    && typeof e.iv === "string" && BASE64.test(e.iv) && e.iv.length <= 128
    && typeof e.cipher === "string" && e.cipher.length > 0
    && e.cipher.length <= MAX_RELAY_CIPHER_CHARS && BASE64.test(e.cipher);
}
export async function pushRelay(
  server: string, token: string, envelope: SyncEnvelope, fetchFn: typeof fetch = fetch, room = "books",
): Promise<void> {
  if (!validEnvelope(envelope)) throw new Error("Relay details are not valid");
  await relayFetch(fetchFn, relayUrl(server, room), {
    method: "POST",
    headers: { "content-type": "application/json", authorization: bearer(token) },
    body: JSON.stringify(envelope),
  }, async (response) => {
    if (!response.ok) throw new Error(`Relay push refused (${response.status})`);
  });
}

export async function pullRelay(
  server: string, token: string, fetchFn: typeof fetch = fetch, room = "books",
): Promise<SyncEnvelope> {
  const envelopes = await relayFetch(fetchFn, relayUrl(server, room), {
    headers: { authorization: bearer(token) },
  }, async (response) => {
    if (!response.ok) throw new Error(`Relay pull refused (${response.status})`);
    return relayJson(response);
  });
  if (!Array.isArray(envelopes) || envelopes.length > MAX_RELAY_ITEMS) throw new Error("Relay response is not valid");
  const latest = envelopes.at(-1) as unknown;
  if (!latest) throw new Error("No encrypted books on relay yet");
  if (!validEnvelope(latest)) throw new Error("Relay response is not valid");
  return latest;
}

export async function pullRelaySince(server: string, token: string, since: number, fetchFn: typeof fetch = fetch, room = "books"): Promise<{ cursor: number; envelopes: SyncEnvelope[] }> {
  if (!Number.isSafeInteger(since) || since < 0) throw new Error("Relay details are not valid");
  const data = await relayFetch(fetchFn, `${relayUrl(server, room)}?since=${since}`,
    { headers: { authorization: bearer(token) } }, async (response) => {
      if (!response.ok) throw new Error(`Relay pull refused (${response.status})`);
      return relayJson(response);
    }) as { cursor?: unknown; items?: unknown };
  if (!data || typeof data !== "object" || !Number.isSafeInteger(data.cursor)
    || (data.cursor as number) < since || !Array.isArray(data.items)
    || data.items.length > MAX_RELAY_ITEMS) {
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
