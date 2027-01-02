// SPDX-License-Identifier: Apache-2.0
import type { Dispatch, SetStateAction } from "react";
import type { CalendarDate } from "@internationalized/date";
import { postEntry, reversalLines, type Attachment, type EntryStatus, type PostedEntry } from "../../core/ledger";
import type { JournalCommand, JournalLine } from "../../core/journal";
import type { Document } from "../../core/documents";
import { effectiveLockDate, moduleLockRefusal, type ModuleLocks } from "../../core/module-locks";
import { canPost, type Role } from "../../core/roles";
import { uuidv7 } from "../../core/id";
import { blank, type Col } from "./fixtures";
import { errorAnnouncement, type Locale } from "../../i18n/catalog";

export function usePostActions(opts: {
  role: Role; readOnly: boolean; problems: string[]; locale: Locale;
  journalDate: CalendarDate; lockDate: string | null; moduleLocks: ModuleLocks;
  entries: PostedEntry[]; draftId: string; attachments: Attachment[];
  currency: string; lines: JournalLine[]; reversesSeq: number | null;
  setEntries: Dispatch<SetStateAction<PostedEntry[]>>;
  setDocuments: Dispatch<SetStateAction<Document[]>>;
  setStatus: Dispatch<SetStateAction<EntryStatus>>;
  setPendingSavedSeq: Dispatch<SetStateAction<number | null>>;
  setAnnounce: (text: string) => void;
  setErrors: Dispatch<SetStateAction<Record<string, string>>>;
  setReversesSeq: Dispatch<SetStateAction<number | null>>;
  setDraftId: Dispatch<SetStateAction<string>>;
  setAttachments: Dispatch<SetStateAction<Attachment[]>>;
  dispatch: Dispatch<JournalCommand>;
  focusCell: (r: number, c: Col, allowNewRow?: boolean) => void;
}) {
  const { role, readOnly, problems, locale, journalDate, lockDate, moduleLocks, entries, draftId, attachments, currency, lines, reversesSeq, setEntries, setDocuments, setStatus, setPendingSavedSeq, setAnnounce, setErrors, setReversesSeq, setDraftId, setAttachments, dispatch, focusCell } = opts;
  const post = () => {
    if (!canPost(role)) { setAnnounce("Viewer role is read-only. Switch role to post."); return; }
    if (readOnly) return;
    if (problems.length) { setAnnounce(`Cannot post: ${problems[0]}`); return; }
    const refusal = moduleLockRefusal("journal", journalDate.toString(), lockDate, moduleLocks, locale);
    if (refusal) { setAnnounce(refusal); return; }
    void postEntry(entries, {
        id: draftId, idempotencyKey: draftId, date: journalDate.toString(), lockDate: effectiveLockDate("journal", lockDate, moduleLocks), attachments, currency, lines, reversesSeq,
      }).then(({ entry }) => {
        setEntries((prev) => (prev.some((e) => e.idempotencyKey === entry.idempotencyKey) ? prev : [...prev, entry]));
        if (reversesSeq !== null) {
          const original = entries.find((e) => e.seq === reversesSeq);
          if (original?.idempotencyKey.startsWith("pay-")) {
            const docId = original.idempotencyKey.split("-").slice(1, -1).join("-");
            setDocuments((prev) => prev.map((d) => d.id === docId ? { ...d, paidMinor: 0n, status: "posted" as const } : d));
          } else if (original?.idempotencyKey.startsWith("doc-")) {
            const docId = original.idempotencyKey.slice(4);
            setDocuments((prev) => prev.map((d) => d.id === docId ? { ...d, status: "draft" as const, entrySeq: null, paidMinor: 0n } : d));
          }
        }
        setStatus("posted");
        void navigator.storage?.persist?.().catch(() => false);
        setPendingSavedSeq(entry.seq);
        setAnnounce(`Posted as entry ${entry.seq}. Hash ${entry.hash.slice(0, 12)}. Saving to this device…`);
    }).catch((err: Error) => {
      setStatus("draft");
      setAnnounce(`Posting failed: ${errorAnnouncement(err)}`);
    });
  };
  const newEntry = () => {
    setErrors({});
    setReversesSeq(null);
    setDraftId(uuidv7());
    setStatus("draft"); dispatch({ type: "replaceAll", lines: [blank(), blank()] }); setAttachments([]); focusCell(0, 0);
  };
  const reverseEntry = (entry: PostedEntry) => {
    if (entries.some((e) => e.reversesSeq === entry.seq)) { setAnnounce(`Entry #${entry.seq} has already been reversed. An entry can be reversed only once.`); return; }
    setErrors({});
    setReversesSeq(entry.seq);
    setDraftId(uuidv7());
    setStatus("draft");
    dispatch({ type: "replaceAll", lines: reversalLines(entry, uuidv7) });
    setAnnounce(`Reversal draft for entry ${entry.seq}. Review, then post.`);
    focusCell(0, 0);
  };
  return { post, newEntry, reverseEntry };
}
