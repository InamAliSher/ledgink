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
export function loadCompanies(): { companies: string[]; active: string } {
  try {
    const companies = JSON.parse(localStorage.getItem("ledgink.companies") ?? "[]") as string[];
    const active = localStorage.getItem("ledgink.activeCompany") ?? DEFAULT_COMPANY;
    const list = companies.length ? companies : [DEFAULT_COMPANY];
    return { companies: list, active: list.includes(active) ? active : list[0]! };
  } catch {
    return { companies: [DEFAULT_COMPANY], active: DEFAULT_COMPANY };
  }
}
export const legacyStorageKeyFor = (company: string) =>
  company === DEFAULT_COMPANY ? "ledgink.v1" : `ledgink.v1.${slugify(company)}`;
export const legacyIdbKeyFor = (company: string) =>
  company === DEFAULT_COMPANY ? "v1" : `v1.${slugify(company)}`;
