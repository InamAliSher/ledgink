// SPDX-License-Identifier: Apache-2.0
import { useEffect, type RefObject } from "react";
import { stateFingerprint } from "../../core/storage";
import { shouldSnapshot } from "../../core/snapshot";
import { idbSave } from "../../core/idb";
import { idbKeyFor } from "../../core/companies";

export function useAutosave(opts: {
  currentJson: () => string;
  deps: unknown[];
  storageKey: string;
  company: string;
  tabIdRef: RefObject<string>;
  externalFingerprintRef: RefObject<string>;
  setAnnounce: (m: string) => void;
  setIdbStatus: (v: "idle" | "saving" | "saved" | "fallback") => void;
  setStorageKb: (v: number) => void;
  setSavedAt: (v: string) => void;
}) {
  const { currentJson, deps, storageKey, company, tabIdRef, externalFingerprintRef, setAnnounce, setIdbStatus, setStorageKb, setSavedAt } = opts;
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const json = currentJson();
        if (stateFingerprint(json) === externalFingerprintRef.current) return;
        try { localStorage.setItem(storageKey, json); } catch { setAnnounce("Browser storage full; saved to IndexedDB only. Export a backup."); }
        try {
          const channel = new BroadcastChannel("ledgink-state");
          channel.postMessage({ company, tabId: tabIdRef.current });
          channel.close();
        } catch { /* storage event fallback stands */ }
        try { const snapKey = storageKey + ".snapshot"; if (shouldSnapshot(localStorage.getItem(snapKey), Date.now())) localStorage.setItem(snapKey, JSON.stringify({ at: Date.now(), json })); } catch { setAnnounce("Hourly snapshot could not be saved. Export a backup."); }
        setIdbStatus("saving");
        void idbSave(json, idbKeyFor(company))
          .then(() => setIdbStatus("saved"))
          .catch(() => setIdbStatus("fallback"));
        setStorageKb(Math.round(json.length / 1024));
        setSavedAt(JSON.parse(json).savedAt as string);
      } catch { setAnnounce("Save failed: storage full or blocked. Export a backup now."); setIdbStatus("fallback"); }
    }, 300);
    return () => window.clearTimeout(timer);
  }, deps);
}
