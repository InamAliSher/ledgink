// SPDX-License-Identifier: Apache-2.0
export function screenAudit(screens: string[]) {
  return { count: screens.length, unique: new Set(screens).size,
    missing: ["dashboard","journal","invoices","bank","reports"].filter((s)=>!screens.includes(s)) };
}
export function perfBudget(initialGzKb: number) {
  return { ok: initialGzKb <= 170, initialGzKb };
}
export function securityCheck(headers: string[]) {
  const need = ["content-security-policy","x-robots-tag"];
  return need.filter((h)=>!headers.map((x)=>x.toLowerCase()).includes(h));
}
