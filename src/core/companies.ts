// SPDX-License-Identifier: Apache-2.0
export const DEFAULT_COMPANY = "My books";
export const slugify = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "books";
export const storageKeyFor = (company: string) =>
  company === DEFAULT_COMPANY ? "ledgink.v1" : `ledgink.v1.${slugify(company)}`;
export const idbKeyFor = (company: string) =>
  company === DEFAULT_COMPANY ? "v1" : `v1.${slugify(company)}`;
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
