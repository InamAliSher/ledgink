// SPDX-License-Identifier: Apache-2.0
/** Every storage key Ledgink owns, including the legacy plain
 *  prefixes that do not start with "ledgink". Demo reset must clear
 *  all of them or a payment link / employee / leave record from a
 *  previous session survives into the synthetic books. Unrelated
 *  keys on the same origin are left alone. */
const OWNED_PREFIXES = ["ledgink", "paymentLink", "employees.", "leave."];
export const isLedginkStorageKey = (key: string): boolean =>
  OWNED_PREFIXES.some((prefix) => key.startsWith(prefix));
export const ledginkStorageKeys = (keys: Iterable<string>): string[] =>
  [...keys].filter(isLedginkStorageKey);

/** Delete an IndexedDB database and wait for the request to settle
 *  (success, error, blocked, or a two-second timeout) so a reload
 *  cannot read the old books back before deletion lands. */
export const deleteDatabase = (name: string): Promise<void> =>
  new Promise((resolve) => {
    try {
      const request = indexedDB.deleteDatabase(name);
      const timer = setTimeout(resolve, 2000);
      const done = () => { clearTimeout(timer); resolve(); };
      request.onsuccess = done; request.onerror = done; request.onblocked = done;
    } catch { resolve(); }
  });
