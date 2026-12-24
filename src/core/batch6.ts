// SPDX-License-Identifier: Apache-2.0
export function mergeContacts<T extends { name: string }>(a: T, b: T) {
  return { ...a, ...b, mergedFrom: [a.name, b.name] };
}
export function archiveContact<T extends object>(contact: T) {
  return { ...contact, archived: true };
}
export function chartOrder(accounts: { code: string; parent?: string }[]) {
  return [...accounts].sort((a, b) =>
    (a.parent ?? a.code).localeCompare(b.parent ?? b.code) || a.code.localeCompare(b.code));
}
export function moveAccount<T>(items: T[], from: number, to: number) {
  const next = [...items]; const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(to, 0, item);
  return next;
}
export function accountLedger(rows: { account: string; amountMinor: bigint }[], account: string) {
  let balanceMinor = 0n;
  return rows.filter((row) => row.account === account).map((row) => {
    balanceMinor += row.amountMinor;
    return { ...row, balanceMinor };
  });
}
export function nextNumber(prefix: string, last: number) {
  return `${prefix}-${String(last + 1).padStart(4, "0")}`;
}
export function rateHistory(rates: { date: string; rate: string }[]) {
  return [...rates].sort((a, b) => a.date.localeCompare(b.date));
}
export const PERIOD_CLOSE = ["Reconcile bank", "Review aged", "Post depreciation", "Lock period"];
export const ROLE_PERMISSIONS = {
  owner: ["read", "write", "admin"], bookkeeper: ["read", "write"], viewer: ["read"],
} as const;
export function can(role: keyof typeof ROLE_PERMISSIONS, action: string) {
  return (ROLE_PERMISSIONS[role] as readonly string[]).includes(action);
}
