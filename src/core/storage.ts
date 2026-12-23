// Local persistence shape: versioned JSON, bigint as string.
// The same bundle is the export/import backup format.
import type { JournalLine } from "./journal";
import type { PostedEntry, EntryStatus } from "./ledger";
import type { Account } from "./accounts";

export interface SavedState {
  v: 1;
  savedAt: string;
  lines: JournalLine[];
  entries: PostedEntry[];
  accounts: Account[];
  recent: string[];
  country: string;
  status: EntryStatus;
  draftId: string;
  reversesSeq: number | null;
}

const lineOut = (l: JournalLine) => ({
  id: l.id, account: l.account, description: l.description,
  amountMinor: l.amountMinor.toString(), taxCode: l.taxCode ?? null,
});
const lineIn = (raw: unknown): JournalLine => {
  const l = raw as Record<string, unknown>;
  return {
    id: String(l.id), account: String(l.account ?? ""),
    description: String(l.description ?? ""),
    amountMinor: BigInt(String(l.amountMinor ?? "0")),
    taxCode: l.taxCode ? String(l.taxCode) : undefined,
  };
};

export function serializeState(state: Omit<SavedState, "v" | "savedAt">): string {
  return JSON.stringify({
    v: 1,
    savedAt: new Date().toISOString(),
    lines: state.lines.map(lineOut),
    entries: state.entries.map((e) => ({ ...e, lines: e.lines.map(lineOut) })),
    accounts: state.accounts,
    recent: state.recent,
    country: state.country,
    status: state.status === "queued" ? "draft" : state.status,
    draftId: state.draftId,
    reversesSeq: state.reversesSeq,
  });
}

/** Returns null on anything corrupt or from a newer version. Never throws. */
export function deserializeState(json: string): SavedState | null {
  try {
    const raw = JSON.parse(json) as Record<string, unknown>;
    if (raw.v !== 1 || !Array.isArray(raw.lines) || !Array.isArray(raw.entries)) return null;
    return {
      v: 1,
      savedAt: String(raw.savedAt ?? ""),
      lines: (raw.lines as unknown[]).map(lineIn),
      entries: (raw.entries as Record<string, unknown>[]).map((e) => ({
        seq: Number(e.seq), id: String(e.id),
        idempotencyKey: String(e.idempotencyKey),
        postedAt: String(e.postedAt), currency: String(e.currency),
        lines: (e.lines as unknown[]).map(lineIn),
        reversesSeq: e.reversesSeq === null ? null : Number(e.reversesSeq),
        prevHash: String(e.prevHash), hash: String(e.hash),
      })),
      accounts: (raw.accounts as Account[]) ?? [],
      recent: (raw.recent as string[]) ?? [],
      country: String(raw.country ?? "PK"),
      status: raw.status === "posted" ? "posted" : "draft",
      draftId: String(raw.draftId ?? ""),
      reversesSeq: raw.reversesSeq === null || raw.reversesSeq === undefined
        ? null : Number(raw.reversesSeq),
    };
  } catch {
    return null;
  }
}

export const STORAGE_KEY = "ledgink.v1";
