// SPDX-License-Identifier: Apache-2.0
// Stored interface preferences are untrusted input: a corrupt value
// (null, an array, a string) must fall back to defaults field by
// field, never crash the shell or leak a wrong type into state.
export interface Prefs {
  locale: string;
  density: "compact" | "comfortable";
  motion: "system" | "reduced" | "full";
  privacy: boolean;
  folded: boolean;
}
export const DEFAULT_PREFS: Prefs = {
  locale: "", density: "compact", motion: "system", privacy: false, folded: false,
};
/** Pre-parse cap: preferences are a handful of short fields. */
export const MAX_PREFS_RAW_CHARS = 10_000;
export function parsePrefs(raw: string | null): Prefs {
  if (raw !== null && raw.length > MAX_PREFS_RAW_CHARS) return { ...DEFAULT_PREFS };
  let parsed: unknown;
  try { parsed = JSON.parse(raw ?? "{}"); } catch { return { ...DEFAULT_PREFS }; }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ...DEFAULT_PREFS };
  }
  const r = parsed as Record<string, unknown>;
  return {
    locale: typeof r.locale === "string" && r.locale.length <= 35 ? r.locale : "",
    density: r.density === "comfortable" ? "comfortable" : "compact",
    motion: r.motion === "reduced" || r.motion === "full" ? r.motion : "system",
    privacy: r.privacy === true,
    folded: r.folded === true,
  };
}
export type ThemePref = "system" | "light" | "dark";
export const parseTheme = (raw: string | null): ThemePref =>
  raw === "dark" || raw === "light" || raw === "system" ? raw : "system";
/** localStorage can throw on access (blocked cookies, private mode);
 *  preference reads/writes must never take the app down with them. */
export function readStored(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
export function writeStored(key: string, value: string): boolean {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}
export function removeStored(key: string): void {
  try { localStorage.removeItem(key); } catch { /* storage unavailable */ }
}
