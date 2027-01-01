// SPDX-License-Identifier: Apache-2.0
// Per-module period locks on top of the global period lock. The
// effective lock for a module is the later of the global lock date
// and that module's own lock date; posting on or before it is refused
// with a message naming the module.
import { fill, makeL } from "../i18n/catalog";

export const LOCK_MODULES = ["journal", "documents", "bank", "payroll", "inventory"] as const;
export type LockModule = typeof LOCK_MODULES[number];
export type ModuleLocks = Partial<Record<LockModule, string | null>>;

export const MODULE_LABELS: Record<LockModule, { en: string; ur: string }> = {
  journal: { en: "Journal", ur: "جرنل" },
  documents: { en: "Documents", ur: "دستاویزات" },
  bank: { en: "Bank", ur: "بینک" },
  payroll: { en: "Payroll", ur: "پے رول" },
  inventory: { en: "Inventory", ur: "انوینٹری" },
};

export function effectiveLockDate(
  module: LockModule, globalLock: string | null, locks: ModuleLocks | undefined,
): string | null {
  const own = locks?.[module] ?? null;
  if (!globalLock) return own;
  if (!own) return globalLock;
  return own > globalLock ? own : globalLock;
}

export function moduleLockRefusal(
  module: LockModule, date: string, globalLock: string | null,
  locks: ModuleLocks | undefined, locale = "en-AU",
): string | null {
  const lock = effectiveLockDate(module, globalLock, locks);
  if (!lock || date > lock) return null;
  const L = makeL(locale);
  return fill(L("{module} is locked to {lock}. Cannot post on {date}."),
    { module: L(MODULE_LABELS[module].en), lock, date });
}

export function sanitizeModuleLocks(raw: unknown): ModuleLocks {
  if (!raw || typeof raw !== "object") return {};
  const out: ModuleLocks = {};
  for (const module of LOCK_MODULES) {
    const value = (raw as Record<string, unknown>)[module];
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) out[module] = value;
  }
  return out;
}
