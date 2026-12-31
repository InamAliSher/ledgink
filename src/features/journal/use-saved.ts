// SPDX-License-Identifier: Apache-2.0
import { useState } from "react";
import { deserializeState, type SavedState } from "../../core/storage";
import { loadCompanies, storageKeyFor } from "../../core/companies";
export function useSaved() {
  const [companyState] = useState(loadCompanies);
  const storageKey = storageKeyFor(companyState.active);
  const [saved] = useState<SavedState | null>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? deserializeState(raw) : null;
    } catch { return null; }
  });
  return { companyState, storageKey, saved };
}
