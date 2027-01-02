// SPDX-License-Identifier: Apache-2.0

export interface SharedContent {
  title: string;
  text: string;
  url: string;
  combined: string;
}

const clean = (value: string | null, limit: number) =>
  (value ?? "").trim().slice(0, limit);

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
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(-100);
  } catch {
    return [];
  }
}

export function addFeedback(items: string[], value: string): string[] {
  const next = value.trim();
  return next ? [...items, next].slice(-100) : items;
}

export function removeFeedback(items: string[], index: number): string[] {
  return items.filter((_, itemIndex) => itemIndex !== index);
}
