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
  if (section === "dashboard" || section === "journal") return ["core"];
  if (["invoices", "bills", "orders", "contacts"].includes(section)) return ["core", "sales"];
  if (section === "bank") return ["core", "bank"];
  if (["reports", "inventory", "assets", "payroll", "tax"].includes(section)) return ["core", "books"];
  if (section === "settings") return ["core", "settings"];
  return ["core", "sales", "bank", "books", "settings"];
}

const loaded = new Set<Group>();
let cache: Partial<PanelsModule> = {};
export function usePanels(section = "journal"): PanelsModule | null {
  const [mod, setMod] = useState<Partial<PanelsModule> | null>(() => (loaded.size ? cache : null));
  useEffect(() => {
    let live = true;
    const wanted = panelGroupsForSection(section).filter((g) => !loaded.has(g));
    if (!wanted.length) return;
    void Promise.all(wanted.map((g) => GROUPS[g]())).then((parts) => {
      wanted.forEach((g) => loaded.add(g));
      cache = Object.assign({}, cache, ...parts) as Partial<PanelsModule>;
      if (live) setMod(cache);
    });
    return () => { live = false; };
  }, [section]);
  return mod as PanelsModule | null;
}

export function panelsOrEmpty(mod: PanelsModule | null, empty: PanelsModule[keyof PanelsModule]): PanelsModule {
  return new Proxy((mod ?? {}) as PanelsModule, {
    get: (target, prop) => (target as Record<string, unknown>)[prop as string] ?? empty,
  });
}
