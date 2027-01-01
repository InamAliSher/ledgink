// SPDX-License-Identifier: Apache-2.0
import { useEffect, useState } from "react";
export type PanelsModule = typeof import("./panels");

const GROUPS = {
  core: () => import("./panels-group-core"),
  sales: () => import("./panels-group-sales"),
  bank: () => import("./panels-group-bank"),
  books: () => import("./panels-group-books"),
  settings: () => import("./panels-group-settings"),
} as const;
type Group = keyof typeof GROUPS;

export function panelGroupsForSection(section: string): Group[] {
  // Every group a section actually renders must be listed here, or
  // those panels stay on the loading placeholder for good. Dashboard
  // renders the cashflow forecast (books) and reminders (sales);
  // invoices render the timesheet panel (books); bills render the
  // receipt panel (bank); inventory renders price list and barcode
  // search (sales); accounts render chart import (bank).
  if (section === "journal") return ["core"];
  if (section === "dashboard") return ["core", "sales", "books"];
  if (section === "invoices") return ["core", "sales", "books"];
  if (section === "bills") return ["core", "sales", "bank"];
  if (section === "inventory") return ["core", "sales", "books"];
  if (section === "accounts") return ["core", "sales", "bank"];
  if (["orders", "contacts"].includes(section)) return ["core", "sales"];
  if (section === "bank") return ["core", "bank"];
  if (["reports", "assets", "payroll", "tax"].includes(section)) return ["core", "books"];
  if (section === "settings") return ["core", "settings"];
  return ["core", "sales", "bank", "books", "settings"];
}

const loaded = new Set<Group>();
let cache: Partial<PanelsModule> = {};
export function usePanels(section = "journal"): { module: PanelsModule | null; failed: boolean } {
  const [mod, setMod] = useState<Partial<PanelsModule> | null>(() => (loaded.size ? cache : null));
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    const wanted = panelGroupsForSection(section).filter((g) => !loaded.has(g));
    if (!wanted.length) { setMod(cache); setFailed(false); return; }
    void Promise.allSettled(wanted.map((g) => GROUPS[g]())).then((results) => {
      const parts: Partial<PanelsModule>[] = [];
      let anyFailed = false;
      results.forEach((result, i) => {
        if (result.status === "fulfilled") { loaded.add(wanted[i]!); parts.push(result.value); }
        else anyFailed = true;
      });
      cache = Object.assign({}, cache, ...parts) as Partial<PanelsModule>;
      // A section switch during loading must not strand the new
      // section on placeholders: cache is shared, and the next
      // effect run settles from it even when nothing is wanted.
      if (live) { setMod(cache); setFailed(anyFailed); }
    });
    return () => { live = false; };
  }, [section]);
  return { module: mod as PanelsModule | null, failed };
}

export function panelsOrEmpty(mod: PanelsModule | null, empty: PanelsModule[keyof PanelsModule]): PanelsModule {
  return new Proxy((mod ?? {}) as PanelsModule, {
    get: (target, prop) => (target as Record<string, unknown>)[prop as string] ?? empty,
  });
}
