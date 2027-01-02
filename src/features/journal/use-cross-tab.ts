// SPDX-License-Identifier: Apache-2.0
import { useEffect, useRef } from "react";
import { deserializeState, stateFingerprint, type SavedState } from "../../core/storage";
import { uuidv7 } from "../../core/id";
import { hasLockedBooks } from "../../core/at-rest";
export function useCrossTab(opts: {
  savedAt: string; savedSavedAt: string; storageKey: string; company: string;
  applyRestored: (restored: SavedState, message: string) => void;
}) {
  const tabIdRef = useRef(uuidv7());
  const externalFingerprintRef = useRef("");
  const lastSavedAtRef = useRef(opts.savedSavedAt);
  useEffect(() => { lastSavedAtRef.current = opts.savedAt; }, [opts.savedAt]);
  useEffect(() => {
    const applyExternal = (json: string | null) => {
      if (!json || hasLockedBooks()) return;
      const restored = deserializeState(json);
      if (!restored || (restored.company && restored.company !== opts.company)) return;
      if (restored.savedAt <= lastSavedAtRef.current && !(restored.rev && restored.writer !== tabIdRef.current)) return;
      externalFingerprintRef.current = stateFingerprint(json);
      opts.applyRestored(restored, "Updated from another tab");
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === opts.storageKey) applyExternal(event.newValue);
    };
    window.addEventListener("storage", onStorage);
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel("ledgink-state");
      channel.onmessage = (event: MessageEvent) => {
        const data: unknown = event.data;
        if (!data || typeof data !== "object" || Array.isArray(data)) return;
        const { company, tabId } = data as { company?: unknown; tabId?: unknown };
        if (typeof company !== "string" || typeof tabId !== "string") return;
        if (company !== opts.company || tabId === tabIdRef.current) return;
        try { applyExternal(localStorage.getItem(opts.storageKey)); } catch { /* ignore */ }
      };
    } catch { channel = null; }
    return () => { window.removeEventListener("storage", onStorage); channel?.close(); };
  }, []);
  return { tabIdRef, externalFingerprintRef };
}
