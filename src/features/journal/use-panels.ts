// SPDX-License-Identifier: Apache-2.0
import { useEffect, useState } from "react";
export type PanelsModule = typeof import("./panels");
export function usePanels(): PanelsModule | null {
  const [mod, setMod] = useState<PanelsModule | null>(null);
  useEffect(() => {
    let live = true;
    void import("./panels").then((m) => { if (live) setMod(m); });
    return () => { live = false; };
  }, []);
  return mod;
}

export function panelsOrEmpty(mod: PanelsModule | null, empty: PanelsModule[keyof PanelsModule]): PanelsModule {
  return new Proxy((mod ?? {}) as PanelsModule, {
    get: (target, prop) => (target as Record<string, unknown>)[prop as string] ?? empty,
  });
}
