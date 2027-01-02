// SPDX-License-Identifier: Apache-2.0
import type { Dispatch, SetStateAction } from "react";
import { postEntry, type PostedEntry } from "../../core/ledger";
import { parseCommandEntry, type SyncCommand } from "../../core/sync";
import { uuidv7 } from "../../core/id";
/** Accepted post/journal commands actually post to the books, in
 *  clock order, idempotent per command id. Non-entry commands and
 *  duplicates are skipped, never silently merged. */
export function makeApplySyncCommands(
  entries: PostedEntry[], setEntries: Dispatch<SetStateAction<PostedEntry[]>>,
  lockDate: string | null, record: (text: string) => void,
  currency?: string,
) {
  return async (commands: SyncCommand[]): Promise<{ posted: number; skipped: number }> => {
    let current = entries; let posted = 0; let skipped = 0;
    for (const command of [...commands].sort((a, b) => a.clock - b.clock)) {
      const draft = parseCommandEntry(command);
      // Books post in their base currency only; a foreign-currency
      // command is skipped, never posted at face value.
      if (!draft || (currency && draft.currency !== currency)) { skipped++; continue; }
      try {
        const { entry, duplicate } = await postEntry(current, {
          id: uuidv7(), idempotencyKey: `sync-${command.id}`,
          date: draft.date, lockDate, currency: draft.currency,
          lines: draft.lines.map((l) => ({ id: uuidv7(), ...l })),
        });
        if (duplicate) { skipped++; continue; }
        current = [...current, entry]; posted++;
      } catch { skipped++; }
    }
    if (posted) { setEntries(current); record(`Sync commands posted: ${posted}`); }
    return { posted, skipped };
  };
}
