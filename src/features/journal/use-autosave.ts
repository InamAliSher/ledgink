// SPDX-License-Identifier: Apache-2.0
import { useEffect, useRef, type RefObject } from "react";
import { deserializeState, stateFingerprint } from "../../core/storage";
import { shouldSnapshot } from "../../core/snapshot";
import { idbSave } from "../../core/idb";
import { idbKeyFor } from "../../core/companies";
import { hasLockedBooks } from "../../core/at-rest";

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
  const lastEntriesRef = useRef("");
  const lockAnnouncedRef = useRef(false);
  const { currentJson, deps, storageKey, company, tabIdRef, externalFingerprintRef, setAnnounce, setIdbStatus, setStorageKb, setSavedAt } = opts;
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const save = () => {
      // While books are locked at rest, autosave must not rewrite a
      // plain-text copy from memory in this or any other tab.
      if (hasLockedBooks()) {
        if (!lockAnnouncedRef.current) {
          lockAnnouncedRef.current = true;
          setAnnounce("Books locked on this device. Reload shows a fresh start until you unlock here.");
        }
        return;
      }
      try {
        const json = currentJson();
        if (stateFingerprint(json) === externalFingerprintRef.current) return;
        const mine = deserializeState(json);
        try {
          const existingRaw = localStorage.getItem(storageKey);
          const existing = existingRaw ? deserializeState(existingRaw) : null;
          if (existing && mine && (existing.rev ?? 0) >= (mine.rev ?? 0)
            && existing.writer && existing.writer !== tabIdRef.current
            && stateFingerprint(existingRaw!) !== stateFingerprint(json)) {
            setAnnounce("Another tab saved newer books. Reload to see them; this tab did not overwrite them.");
            return;
          }
        } catch { /* CAS check best effort */ }
        try { localStorage.setItem(storageKey, json); } catch { setAnnounce("Browser storage full; saved to IndexedDB only. Export a backup."); }
        try {
          const channel = new BroadcastChannel("ledgink-state");
          channel.postMessage({ company, tabId: tabIdRef.current });
          channel.close();
        } catch { /* storage event fallback stands */ }
        try { const snapKey = storageKey + ".snapshot"; if (shouldSnapshot(localStorage.getItem(snapKey), Date.now())) localStorage.setItem(snapKey, JSON.stringify({ at: Date.now(), json })); } catch { setAnnounce("Hourly snapshot could not be saved. Export a backup."); }
        setIdbStatus("saving");
        const entriesFp = stateFingerprint(JSON.stringify(mine?.entries ?? [],
          (_key, value: unknown) => typeof value === "bigint" ? value.toString() : value));
        const entriesChanged = entriesFp !== lastEntriesRef.current; lastEntriesRef.current = entriesFp;
        void idbSave(json, idbKeyFor(company), entriesChanged)
          .then(() => setIdbStatus("saved"))
          .catch(() => setIdbStatus("fallback"));
        setStorageKb(Math.round(json.length / 1024));
        setSavedAt(mine?.savedAt ?? "");
      } catch { setAnnounce("Save failed: storage full or blocked. Export a backup now."); setIdbStatus("fallback"); }
      };
      // A rejected or throwing lock request must not silently drop
      // the save: fall back to saving directly, exactly once.
      let ran = false;
      const runOnce = () => { if (!ran) { ran = true; save(); } };
      if (navigator.locks?.request) {
        try {
          void navigator.locks.request(`ledgink-save-${company}`, runOnce)
            .catch(runOnce);
        } catch { runOnce(); }
      } else runOnce();
    }, 300);
    return () => window.clearTimeout(timer);
  }, deps);
}
