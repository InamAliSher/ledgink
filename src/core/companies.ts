// SPDX-License-Identifier: Apache-2.0
export const DEFAULT_COMPANY = "My books";
export const slugify = (name: string) =>
  name.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "books";
const nameHash = (name: string) => {
  let h = 5381;
  for (const ch of name) h = ((h << 5) + h + ch.codePointAt(0)!) >>> 0;
  return h.toString(36);
};
export const storageKeyFor = (company: string) =>
  company === DEFAULT_COMPANY ? "ledgink.v1" : `ledgink.v1.${slugify(company)}-${nameHash(company)}`;
export const idbKeyFor = (company: string) =>
  company === DEFAULT_COMPANY ? "v1" : `v1.${slugify(company)}-${nameHash(company)}`;
export const MAX_COMPANIES = 100;
/** Pre-parse cap for the stored list: 100 bounded names, JSON-escaped. */
export const MAX_COMPANIES_RAW_CHARS = 100_000;
export const MAX_COMPANY_NAME = 120;
/** A usable company name: non-blank, bounded, no control characters.
 *  The exact stored spelling is kept, because storage keys derive
 *  from it and trimming here would orphan that company's books. */
export const validCompanyName = (name: unknown): name is string =>
  typeof name === "string" && name.trim().length > 0
  && name.length <= MAX_COMPANY_NAME
  && ![...name].some((ch) => { const c = ch.codePointAt(0)!; return c < 0x20 || c === 0x7f; });
/** Sanitise the stored company list record by record: a corrupt
 *  shape (a bare string, an object, non-string or duplicate entries)
 *  must not become a one-character company or share a storage key. */
export function parseCompanies(raw: string | null, activeRaw: string | null): { companies: string[]; active: string } {
  let parsed: unknown;
  try { parsed = raw !== null && raw.length > MAX_COMPANIES_RAW_CHARS ? null : JSON.parse(raw ?? "[]"); } catch { parsed = null; }
  const list: string[] = [];
  if (Array.isArray(parsed)) {
    for (const name of parsed) {
      if (validCompanyName(name) && !list.includes(name)) list.push(name);
      if (list.length >= MAX_COMPANIES) break;
    }
  }
  const companies = list.length ? list : [DEFAULT_COMPANY];
  const active = validCompanyName(activeRaw) && companies.includes(activeRaw)
    ? activeRaw : companies[0]!;
  return { companies, active };
}
/** Add only a new, valid name within the stored-list cap. Returning
 *  null prevents writing a 101st company that parseCompanies would
 *  silently drop on the next load, orphaning its books. */
export function addCompany(companies: string[], name: string): string[] | null {
  const trimmed = name.trim();
  if (!validCompanyName(trimmed) || companies.includes(trimmed)
    || companies.length >= MAX_COMPANIES) return null;
  return [...companies, trimmed];
}
/** Scope a per-company key from the stored active-company value.
 *  A corrupt active value (control characters, overlong) must not
 *  become part of a storage key. */
export const companyScopedKey = (name: string, activeRaw: string | null) =>
  validCompanyName(activeRaw) && activeRaw !== "default" ? `${name}.${activeRaw}` : name;
export function loadCompanies(): { companies: string[]; active: string } {
  try {
    return parseCompanies(
      localStorage.getItem("ledgink.companies"),
      localStorage.getItem("ledgink.activeCompany"));
  } catch {
    return { companies: [DEFAULT_COMPANY], active: DEFAULT_COMPANY };
  }
}
export const legacyStorageKeyFor = (company: string) =>
  company === DEFAULT_COMPANY ? "ledgink.v1" : `ledgink.v1.${slugify(company)}`;
export const legacyIdbKeyFor = (company: string) =>
  company === DEFAULT_COMPANY ? "v1" : `v1.${slugify(company)}`;
