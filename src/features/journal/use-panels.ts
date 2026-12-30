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
