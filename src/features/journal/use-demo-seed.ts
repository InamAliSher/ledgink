// SPDX-License-Identifier: Apache-2.0
import { errorAnnouncement } from "../../i18n/catalog";
import { useEffect, useRef } from "react";
import { DEMO_CONTACTS, DEMO_CONTACT_DETAILS, DEMO_ENTRIES, DEMO_ITEMS, demoBankLines, demoDocuments } from "../../core/demo-seed";
import { postEntry, type PostedEntry } from "../../core/ledger";
import { uuidv7 } from "../../core/id";
import type { SavedState } from "../../core/storage";
import type { CalendarDate } from "@internationalized/date";
import type { CurrencyCode } from "../../core/money";
import type { Document } from "../../core/documents";
import type { BankLine } from "../../core/bank";
import { hasLockedBooks } from "../../core/at-rest";
import type { InventoryItem } from "../../core/inventory";

export function useDemoSeed(opts: {
  saved: SavedState | null;
  journalDate: CalendarDate;
  currency: CurrencyCode;
  setEntries: (v: PostedEntry[]) => void;
  setContacts: (v: string[]) => void;
  setContactDetails: (v: NonNullable<SavedState["contactDetails"]>) => void;
  setItems: (v: InventoryItem[]) => void;
  setBankLines: (v: BankLine[]) => void;
  setDocuments: (v: Document[]) => void;
  setAnnounce: (m: string) => void;
}) {
  const { saved, journalDate, currency, setEntries, setContacts, setContactDetails, setItems, setBankLines, setDocuments, setAnnounce } = opts;
  const demoSeedStarted = useRef(false);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const isDemo = location.hostname.endsWith(".pages.dev") || params.get("demo") === "1";
    if (!isDemo || demoSeedStarted.current || hasLockedBooks()) return;
    if (saved && (saved.entries.length || saved.documents.length)) return;
    demoSeedStarted.current = true;
    void (async () => {
      let current: PostedEntry[] = [];
      for (const demo of DEMO_ENTRIES) {
        const { entry } = await postEntry(current, {
          id: uuidv7(), idempotencyKey: `demo-${demo.description}`,
          date: journalDate.toString(), lockDate: null, currency,
          lines: demo.lines.map(([account, amountMinor, taxCode, isTaxLine]) => ({
            id: uuidv7(), account, description: demo.description, amountMinor, taxCode, isTaxLine,
          })),
        });
        current = [...current, entry];
      }
      setEntries(current);
      setContacts(DEMO_CONTACTS); setContactDetails(DEMO_CONTACT_DETAILS);
      setItems(DEMO_ITEMS.map((i) => ({ id: uuidv7(), ...i })));
      setBankLines(demoBankLines(journalDate.toString(), uuidv7));
      setDocuments(demoDocuments(journalDate.toString(), journalDate.add({ days: 21 }).toString(), journalDate.add({ days: 14 }).toString(), uuidv7));
      setAnnounce("Demo data loaded");
    })().catch((err: Error) => setAnnounce(errorAnnouncement(err)));
  }, []);
}
