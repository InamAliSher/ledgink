// SPDX-License-Identifier: Apache-2.0

export interface SharedContent {
  title: string;
  text: string;
  url: string;
  combined: string;
}

export const MAX_FEEDBACK_LENGTH = 4000;
/** Pre-parse cap: 100 capped items, JSON-escaped worst case. */
export const MAX_FEEDBACK_RAW_CHARS = 3_000_000;
/** Truncate without splitting a surrogate pair (emoji stay intact). */
export function truncateText(value: string, limit: number): string {
  if (value.length <= limit) return value;
  let end = limit;
  const code = value.charCodeAt(end - 1);
  if (code >= 0xd800 && code <= 0xdbff) end--;
  return value.slice(0, end);
}
const clean = (value: string | null, limit: number) =>
  truncateText((value ?? "").trim(), limit);

/** Content delivered by the installed app's share target. */
export function parseSharedContent(search: string): SharedContent | null {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const title = clean(params.get("title"), 200);
  const text = clean(params.get("text"), 4000);
  let url = clean(params.get("url"), 2000);
  if (url) {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") url = "";
    } catch {
      url = "";
    }
  }
  const parts = [title, text, url].filter(
    (part, index, all) => part && all.indexOf(part) === index,
  );
  if (!parts.length) return null;
  return { title, text, url, combined: parts.join("\n") };
}

export function hasSharedContent(search: string): boolean {
  return parseSharedContent(search) !== null;
}

/** Remove only share-target parameters, preserving app state. */
export function withoutSharedContent(search: string): string {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  params.delete("title");
  params.delete("text");
  params.delete("url");
  const next = params.toString();
  return next ? `?${next}` : "";
}

export function parseFeedback(raw: string | null): string[] {
  if (!raw || raw.length > MAX_FEEDBACK_RAW_CHARS) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === "string")
      .map((item) => truncateText(item.trim(), MAX_FEEDBACK_LENGTH))
      .filter(Boolean)
      .slice(-100);
  } catch {
    return [];
  }
}

export function addFeedback(items: string[], value: string): string[] {
  const next = truncateText(value.trim(), MAX_FEEDBACK_LENGTH);
  const capped = items.map((item) => truncateText(item, MAX_FEEDBACK_LENGTH));
  return next ? [...capped, next].slice(-100) : capped;
}

export function removeFeedback(items: string[], index: number): string[] {
  return items.filter((_, itemIndex) => itemIndex !== index);
}
