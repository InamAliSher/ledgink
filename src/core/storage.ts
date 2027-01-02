// SPDX-License-Identifier: Apache-2.0
// Local persistence shape: versioned JSON, bigint as string.
// The same bundle is the export/import backup format.
import type { JournalLine } from "./journal";
import { MAX_ATTACHMENT_BYTES, MAX_ATTACHMENT_NAME_CHARS, MAX_ATTACHMENTS_PER_LIST, type Attachment, type PostedEntry, type EntryStatus } from "./ledger";
export { MAX_ATTACHMENTS_PER_LIST } from "./ledger";
import { truncateText } from "./share-feedback";
import type { Document } from "./documents";
import type { BankLine } from "./bank";
import type { InventoryItem } from "./inventory";
import type { FixedAsset } from "./assets";
import type { Budget } from "./budgets";
import type { Role } from "./roles";
import type { BankRule } from "./bank-rules";
import { MAX_INTERVAL_DAYS, type RecurringInvoice } from "./recurring";
import type { Account } from "./accounts";
import type { ApprovalItem, InboxItem } from "./workflow";
import { sanitizeModuleLocks, type ModuleLocks } from "./module-locks";
import { sanitizeProfile, type CompanyProfile } from "./company-profile";
import { calendarIso } from "./dates";
import { idbKeyFor } from "./companies";

export interface SavedState {
  v: 1;
  savedAt: string;
  company?: string | undefined;
  rev?: number | undefined;
  writer?: string | undefined;
  lines: JournalLine[];
  entries: PostedEntry[];
  accounts: Account[];
  recent: string[];
  country: string;
  currency: string;
  date: string;
  lockDate: string | null;
  moduleLocks?: ModuleLocks;
  attachments: Attachment[];
  documents: Document[];
  contacts: string[];
  bankLines: BankLine[];
  templates: { id: string; name: string; lines: JournalLine[] }[];
  activity: { at: string; text: string; hash?: string | undefined; prevHash?: string | undefined }[];
  items: InventoryItem[];
  assets: FixedAsset[];
  budgets: Budget[];
  projects: string[];
  role: Role;
  bankRules: BankRule[];
  recurringInvoices: RecurringInvoice[];
  status: EntryStatus;
  draftId: string;
  reversesSeq: number | null;
  approvals?: ApprovalItem[];
  inbox?: InboxItem[];
  profile?: CompanyProfile;
  contactDetails?: Record<string, { email?: string | undefined; phone?: string | undefined; kind?: string | undefined }>;
}

type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec | null =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? v as Rec : null;
export const MAX_BACKUP_RECORDS = 100_000;
/** Recurring template bounds: names stay chip-sized and one template
 *  cannot carry more lines than a posted entry may restore with.
 *  Template count itself is not capped on restore, so stored
 *  templates are never dropped; rendering is bounded separately. */
export const MAX_TEMPLATE_NAME_CHARS = 200;
export const MAX_TEMPLATE_LINES = 10_000;
const records = (v: unknown): Rec[] =>
  Array.isArray(v) ? v.slice(0, MAX_BACKUP_RECORDS).map(rec).filter((r): r is Rec => r !== null) : [];
const str = (v: unknown, fallback = ""): string => typeof v === "string" ? v : fallback;
const optStr = (v: unknown): string | undefined =>
  typeof v === "string" && v ? v : undefined;
const big = (v: unknown): bigint | null => {
  if (typeof v === "bigint") return v;
  if (typeof v === "number" && Number.isSafeInteger(v)) return BigInt(v);
  return typeof v === "string" && /^-?\d{1,30}$/.test(v.trim()) ? BigInt(v.trim()) : null;
};
const int = (v: unknown, min = 0): number | null =>
  typeof v === "number" && Number.isInteger(v) && v >= min ? v : null;
const finite = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;
const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.slice(0, MAX_BACKUP_RECORDS).filter((x): x is string => typeof x === "string") : [];

/** Milliseconds for a stored ISO timestamp, or null when it is not a
 *  real calendar date/time. Lenient parsing alone rolls 2027-02-31 into
 *  March, which would let a corrupt timestamp look recent. */
export function storedTimestampMs(value: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:?\d{2})$/.exec(value);
  if (!m) return null;
  const [year, month, day, hour, minute, second] = m.slice(1, 7).map(Number);
  const d = new Date(Date.UTC(2000, month! - 1, day!, hour!, minute!, second || 0));
  d.setUTCFullYear(year!);
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month! - 1 || d.getUTCDate() !== day
    || d.getUTCHours() !== hour || d.getUTCMinutes() !== minute || d.getUTCSeconds() !== (second || 0)) return null;
  const fraction = m[7] ? Number(m[7].padEnd(3, "0")) : 0;
  let ms = d.getTime() + fraction;
  if (m[8] !== "Z") {
    const offset = /^([+-])(\d{2}):?(\d{2})$/.exec(m[8]!);
    if (!offset || Number(offset[2]) > 23 || Number(offset[3]) > 59) return null;
    const sign = offset[1] === "+" ? 1 : -1;
    ms -= sign * (Number(offset[2]) * 60 + Number(offset[3])) * 60_000;
  }
  return Number.isFinite(ms) ? ms : null;
}

export type ExportReminderState = "never" | "stale" | "fresh";
/** A corrupt or far-future export timestamp must not suppress the
 *  backup reminder forever; a small clock skew still counts fresh. */
export function exportReminderState(lastExportAt: string, now = Date.now()): ExportReminderState {
  if (!lastExportAt) return "never";
  const at = storedTimestampMs(lastExportAt);
  if (at === null || !Number.isFinite(now)) return "never";
  if (at - now > 3_600_000) return "never";
  return now - at > 7 * 86_400_000 ? "stale" : "fresh";
}

/** Attachment restore border: the dataUrl is the record, so mime and
 *  size are derived from it, never trusted from stored fields. The
 *  base64 payload must be canonical, non-empty and within the same
 *  byte cap the attach path enforces; a stored hash, when present,
 *  must be a real SHA-256 hex digest or the record drops instead of
 *  silently losing its integrity check. Count is capped per list. */
const attachmentIn = (raw: unknown): Attachment | null => {
  const a = rec(raw);
  if (!a || typeof a.name !== "string" || !a.name.trim() || typeof a.dataUrl !== "string") return null;
  const m = /^data:(image\/(?:png|jpeg|webp|gif)|application\/pdf);base64,([A-Za-z0-9+/]+={0,2})$/
    .exec(a.dataUrl);
  if (!m) return null;
  const payload = m[2]!;
  if (payload.length % 4 !== 0) return null;
  const padding = payload.endsWith("==") ? 2 : payload.endsWith("=") ? 1 : 0;
  const size = (payload.length / 4) * 3 - padding;
  if (size <= 0 || size > MAX_ATTACHMENT_BYTES) return null;
  const hash = optStr(a.hash);
  if (hash !== undefined && !/^[0-9a-f]{64}$/.test(hash)) return null;
  const name = truncateText(a.name.trim(), MAX_ATTACHMENT_NAME_CHARS);
  return {
    id: truncateText(str(a.id, name), MAX_ATTACHMENT_NAME_CHARS), name, mime: m[1]!,
    size, dataUrl: a.dataUrl, hash,
  };
};
const attachmentsIn = (v: unknown): Attachment[] =>
  Array.isArray(v)
    ? v.slice(0, MAX_ATTACHMENTS_PER_LIST).map(attachmentIn)
      .filter((a): a is Attachment => a !== null)
    : [];

const lineOut = (l: JournalLine) => ({
  id: l.id, account: l.account, description: l.description,
  amountMinor: l.amountMinor.toString(), taxCode: l.taxCode ?? null,
  isTaxLine: l.isTaxLine ?? false, project: l.project ?? null,
  accountId: l.accountId ?? null,
  foreignMinor: l.foreignMinor === undefined ? null : l.foreignMinor.toString(),
  fxRate: l.fxRate ?? null,
});
const lineIn = (raw: unknown): JournalLine | null => {
  const l = rec(raw);
  if (!l) return null;
  const amountMinor = big(l.amountMinor);
  const foreignMinor = l.foreignMinor === null || l.foreignMinor === undefined
    ? undefined : big(l.foreignMinor);
  if (amountMinor === null || foreignMinor === null) return null;
  return {
    id: str(l.id), account: str(l.account),
    description: str(l.description), amountMinor,
    taxCode: optStr(l.taxCode),
    isTaxLine: l.isTaxLine === true ? true : undefined,
    project: optStr(l.project), accountId: optStr(l.accountId),
    foreignMinor, fxRate: optStr(l.fxRate),
  };
};
const linesIn = (v: unknown): JournalLine[] | null => {
  if (!Array.isArray(v) || v.length > 10_000) return null;
  const lines = v.map(lineIn);
  return lines.every((l): l is JournalLine => l !== null) ? lines : null;
};

export function serializeState(state: Omit<SavedState, "v" | "savedAt">): string {
  return JSON.stringify({
    v: 1,
    savedAt: new Date().toISOString(),
    company: state.company ?? null,
    rev: state.rev ?? 0,
    writer: state.writer ?? null,
    lines: state.lines.map(lineOut),
    entries: state.entries.map((e) => ({ ...e, lines: e.lines.map(lineOut) })),
    accounts: state.accounts,
    recent: state.recent,
    country: state.country,
    currency: state.currency,
    date: state.date,
    lockDate: state.lockDate,
    moduleLocks: state.moduleLocks ?? {},
    attachments: state.attachments,
    documents: state.documents.map((d) => ({
      ...d, paidMinor: d.paidMinor.toString(),
      lines: d.lines.map((l) => ({ ...l, amountMinor: l.amountMinor.toString(), taxCode: l.taxCode ?? null })),
    })),
    contacts: state.contacts,
    bankLines: state.bankLines.map((l) => ({ ...l, amountMinor: l.amountMinor.toString() })),
    templates: state.templates.map((t) => ({ ...t, lines: t.lines.map(lineOut) })),
    activity: state.activity.slice(-200),
    items: state.items.map((i) => ({ ...i, unitCostMinor: i.unitCostMinor.toString(), salePriceMinor: i.salePriceMinor?.toString() })),
    assets: state.assets.map((a) => ({ ...a, costMinor: a.costMinor.toString(), salvageMinor: a.salvageMinor?.toString() })),
    budgets: state.budgets.map((b) => ({ ...b, amountMinor: b.amountMinor.toString() })),
    projects: state.projects,
    role: state.role,
    bankRules: state.bankRules,
    recurringInvoices: state.recurringInvoices.map((r) => ({ ...r, amountMinor: r.amountMinor.toString() })),
    status: state.status === "queued" ? "draft" : state.status,
    draftId: state.draftId,
    reversesSeq: state.reversesSeq,
    approvals: (state.approvals ?? []).map((a) => ({ ...a, amountMinor: a.amountMinor.toString() })),
    inbox: state.inbox ?? [],
    contactDetails: state.contactDetails ?? {},
    profile: state.profile ?? null,
  });
}

/** Corrupt individual records are dropped or sanitised so one bad
 *  row cannot make the whole bundle unreadable; a bundle that is not
 *  a v1 saved state at all still returns null. Never throws. */
/** Refuse absurd backup files before reading them into memory. The
 *  cap is far above a normal books export, attachments included. */
export const MAX_BACKUP_FILE_BYTES = 50_000_000;
export const backupFileTooLarge = (size: number): boolean =>
  !Number.isFinite(size) || size < 0 || size > MAX_BACKUP_FILE_BYTES;
export function deserializeState(json: string): SavedState | null {
  if (typeof json !== "string" || json.length > MAX_BACKUP_FILE_BYTES) return null;
  try {
    const raw = rec(JSON.parse(json));
    if (!raw || raw.v !== 1 || !Array.isArray(raw.lines) || !Array.isArray(raw.entries)) return null;
    const entries: PostedEntry[] = [];
    for (const e of records(raw.entries)) {
      const seq = int(e.seq, 1);
      const lines = linesIn(e.lines);
      if (seq === null || !lines) continue;
      entries.push({
        seq, id: str(e.id), idempotencyKey: str(e.idempotencyKey),
        postedAt: str(e.postedAt), date: str(e.date), currency: str(e.currency),
        lines, attachments: attachmentsIn(e.attachments),
        reversesSeq: int(e.reversesSeq, 1),
        prevHash: str(e.prevHash), hash: str(e.hash),
        hashVersion: e.hashVersion === 1 || e.hashVersion === 2 ? e.hashVersion : undefined,
      });
    }
    const documents: Document[] = [];
    for (const d of records(raw.documents)) {
      const paidMinor = big(d.paidMinor);
      if (paidMinor === null || !Array.isArray(d.lines)) continue;
      const lines: Document["lines"] = [];
      let valid = true;
      for (const l of records(d.lines)) {
        const amountMinor = big(l.amountMinor);
        if (amountMinor === null) { valid = false; break; }
        lines.push({
          description: str(l.description), account: str(l.account), amountMinor,
          taxCode: optStr(l.taxCode),
        });
      }
      if (!valid || lines.length !== d.lines.length) continue;
      documents.push({
        id: str(d.id), number: str(d.number),
        kind: (["invoice", "bill", "quote", "po", "so"].includes(str(d.kind)) ? str(d.kind) : "invoice") as Document["kind"],
        contact: str(d.contact), date: str(d.date), dueDate: str(d.dueDate), lines,
        status: (["draft", "posted", "part-paid", "paid"].includes(str(d.status))
          ? str(d.status) : "draft") as Document["status"],
        paidMinor, entrySeq: int(d.entrySeq, 1),
        currency: optStr(d.currency), rate: optStr(d.rate), carryingRate: optStr(d.carryingRate),
        received: d.received === true ? true : undefined,
      });
    }
    const items: InventoryItem[] = [];
    for (const i of records(raw.items)) {
      const quantity = finite(i.quantity);
      const unitCostMinor = big(i.unitCostMinor);
      const salePriceMinor = i.salePriceMinor === null || i.salePriceMinor === undefined
        ? undefined : big(i.salePriceMinor);
      // Quantities carry at most three decimals; anything else would
      // throw in valuation and take the inventory panel down.
      if (quantity === null || Math.abs(quantity) > 9e12
        || Math.abs(quantity * 1000 - Math.round(quantity * 1000)) > 1e-6
        || unitCostMinor === null || salePriceMinor === null) continue;
      items.push({
        id: str(i.id), sku: str(i.sku), name: str(i.name), quantity, unitCostMinor,
        salePriceMinor, unit: optStr(i.unit), category: optStr(i.category),
        location: optStr(i.location),
      });
    }
    const assets: FixedAsset[] = [];
    for (const a of records(raw.assets)) {
      const costMinor = big(a.costMinor);
      const salvageMinor = a.salvageMinor === null || a.salvageMinor === undefined
        ? undefined : big(a.salvageMinor);
      const lifeYears = finite(a.lifeYears);
      const monthsDepreciated = int(a.monthsDepreciated);
      if (costMinor === null || salvageMinor === null || lifeYears === null
        || lifeYears <= 0 || monthsDepreciated === null) continue;
      assets.push({
        id: str(a.id), name: str(a.name), costMinor, lifeYears, monthsDepreciated,
        salvageMinor, acquiredOn: optStr(a.acquiredOn),
      });
    }
    const savedAt = str(raw.savedAt);
    return {
      v: 1,
      savedAt: storedTimestampMs(savedAt) === null ? "" : savedAt,
      company: optStr(raw.company),
      rev: int(raw.rev) ?? undefined,
      writer: optStr(raw.writer),
      lines: (raw.lines as unknown[]).map(lineIn)
        .filter((l): l is JournalLine => l !== null),
      entries,
      accounts: records(raw.accounts)
        .filter((a) => typeof a.code === "string" && a.code && typeof a.name === "string" && a.name)
        .map((a) => ({ code: str(a.code), name: str(a.name), role: str(a.role, "expense") || "expense", archived: a.archived === true ? true : undefined })),
      recent: strings(raw.recent),
      country: /^[A-Z]{2}$/.test(str(raw.country)) ? str(raw.country) : "PK",
      currency: /^[A-Z]{3}$/.test(str(raw.currency)) ? str(raw.currency) : "PKR",
      date: str(raw.date),
      lockDate: optStr(raw.lockDate) ?? null,
      moduleLocks: sanitizeModuleLocks(raw.moduleLocks),
      attachments: attachmentsIn(raw.attachments),
      documents,
      contacts: strings(raw.contacts),
      bankLines: records(raw.bankLines).flatMap((l) => {
        const amountMinor = big(l.amountMinor);
        return amountMinor === null ? [] : [{
          id: str(l.id), date: str(l.date), description: str(l.description),
          amountMinor, matchedEntrySeq: int(l.matchedEntrySeq, 1),
          suggestedEntrySeq: int(l.suggestedEntrySeq, 1),
        }];
      }),
      templates: records(raw.templates).map((t) => ({
        id: truncateText(str(t.id), MAX_TEMPLATE_NAME_CHARS),
        name: truncateText(str(t.name, "Template").trim() || "Template", MAX_TEMPLATE_NAME_CHARS),
        lines: Array.isArray(t.lines)
          ? t.lines.slice(0, MAX_TEMPLATE_LINES).map(lineIn)
            .filter((l): l is JournalLine => l !== null) : [],
      })),
      activity: records(raw.activity)
        .map((a) => ({ at: str(a.at), text: str(a.text), hash: optStr(a.hash), prevHash: optStr(a.prevHash) }))
        .filter((a) => a.text),
      items, assets,
      budgets: records(raw.budgets).flatMap((b) => {
        const amountMinor = big(b.amountMinor);
        return amountMinor === null ? [] : [{
          id: str(b.id), account: str(b.account), month: str(b.month), amountMinor,
        }];
      }),
      projects: strings(raw.projects),
      role: raw.role === "bookkeeper" || raw.role === "viewer" ? raw.role : "owner",
      bankRules: records(raw.bankRules).map((r) => ({
        id: str(r.id), contains: str(r.contains), account: str(r.account),
      })),
      recurringInvoices: records(raw.recurringInvoices).flatMap((r) => {
        const amountMinor = big(r.amountMinor);
        const intervalDays = int(r.intervalDays, 1);
        return amountMinor === null || intervalDays === null
          || intervalDays > MAX_INTERVAL_DAYS ? [] : [{
          id: str(r.id), contact: str(r.contact), description: str(r.description),
          amountMinor, taxCode: optStr(r.taxCode), intervalDays, nextDate: str(r.nextDate),
        }];
      }),
      status: raw.status === "posted" ? "posted" : "draft",
      draftId: str(raw.draftId),
      reversesSeq: int(raw.reversesSeq, 1),
      approvals: records(raw.approvals).flatMap((a) => {
        const amountMinor = big(a.amountMinor);
        return amountMinor === null ? [] : [{
          id: str(a.id), kind: a.kind === "invoice" ? "invoice" as const : "bill" as const,
          label: str(a.label), amountMinor,
          state: (["pending", "approved", "rejected"].includes(str(a.state)) ? str(a.state) : "pending") as ApprovalItem["state"],
          decidedBy: str(a.decidedBy), decidedAt: str(a.decidedAt),
        }];
      }),
      inbox: records(raw.inbox).map((i) => ({
        id: str(i.id), name: str(i.name),
        kind: (["receipt", "invoice", "bill", "other"].includes(str(i.kind)) ? str(i.kind) : "other") as InboxItem["kind"],
        receivedAt: str(i.receivedAt), done: i.done === true,
      })),
      profile: sanitizeProfile(raw.profile, str(raw.company)),
      contactDetails: rec(raw.contactDetails)
        ? Object.fromEntries(Object.entries(raw.contactDetails as Rec).map(([name, v]) => {
            const d = rec(v) ?? {};
            return [name, {
              email: optStr(d.email), phone: optStr(d.phone), kind: optStr(d.kind),
            }];
          }))
        : {},
    };
  } catch {
    return null;
  }
}

export const STORAGE_KEY = "ledgink.v1";

/** Content identity ignoring savedAt, for cross-tab echo suppression. */
export function stateFingerprint(json: string): string {
  if (json.length > MAX_BACKUP_FILE_BYTES) return json;
  try {
    const raw = JSON.parse(json) as Record<string, unknown>;
    delete raw.savedAt;
    return JSON.stringify(raw);
  } catch { return json; }
}

export interface BackupSummary {
  savedAt: string; entries: number; documents: number; bankLines: number;
  contacts: number; items: number; accounts: number; approvals: number; inbox: number;
}
export function backupSummary(state: SavedState): BackupSummary {
  return {
    savedAt: state.savedAt, entries: state.entries.length,
    documents: state.documents.length, bankLines: state.bankLines.length,
    contacts: state.contacts.length, items: state.items.length,
    accounts: state.accounts.length,
    approvals: state.approvals?.length ?? 0, inbox: state.inbox?.length ?? 0,
  };
}
export const backupSummaryText = (summary: BackupSummary) =>
  `${summary.entries} posted entries, ${summary.documents} documents, ` +
  `${summary.bankLines} bank lines, ${summary.contacts} contacts, ` +
  `${summary.items} items, ${summary.accounts} accounts, ` +
  `${summary.approvals} approvals, ${summary.inbox} inbox` +
  (summary.savedAt ? `, saved ${summary.savedAt.slice(0, 16).replace("T", " ")}` : "");

/** Newer saved bundle wins; IndexedDB is primary, localStorage fallback. */
export function newerSavedState(
  local: SavedState | null, indexedDb: SavedState | null,
): SavedState | null {
  if (!local) return indexedDb;
  if (!indexedDb) return local;
  const rank = (state: SavedState) => {
    const at = storedTimestampMs(state.savedAt);
    // A corrupt or far-future stamp must not win over real books.
    return at === null || at - Date.now() > 3_600_000 ? -Infinity : at;
  };
  return rank(indexedDb) >= rank(local) ? indexedDb : local;
}

/** Restore check: every attachment with a stored hash must match its bytes. */
export async function verifyAttachmentHashes(
  attachments: readonly { name: string; dataUrl: string; hash?: string | undefined }[],
): Promise<string[]> {
  const bad: string[] = [];
  for (const a of attachments.slice(0, 1_000)) {
    if (!a.hash) continue;
    const bytes = new TextEncoder().encode(a.dataUrl);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
    if (hex !== a.hash) bad.push(a.name);
  }
  return bad;
}
export interface BalanceAssertion { account: string; date: string; expectedMinor: bigint }
export const MAX_ASSERTIONS = 500;
/** Pre-parse cap: 500 bounded records, JSON-escaped worst case. */
export const MAX_ASSERTIONS_RAW_CHARS = 1_000_000;
/** Assertions belong to one company's books, never shared across
 *  companies on the same device. */
export const assertionsKeyFor = (company: string) => `ledgink.assertions.${idbKeyFor(company)}`;
export const LEGACY_ASSERTIONS_KEY = "ledgink.assertions";
const validAssertionDate = (v: unknown): v is string => {
  if (typeof v !== "string") return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  return !!m && calendarIso(Number(m[1]), Number(m[2]), Number(m[3])) === v;
};
const validAssertionAccount = (v: unknown): v is string =>
  typeof v === "string" && v.trim().length > 0 && v.length <= 200
  && ![...v].some((ch) => { const c = ch.codePointAt(0)!; return c < 0x20 || c === 0x7f; });
/** Parse stored assertions record by record: one corrupt record
 *  drops alone instead of emptying the list, and non-string
 *  accounts, impossible dates and non-integer amounts never reach
 *  the checker. Exact duplicates collapse. */
export function parseAssertions(raw: string | null): BalanceAssertion[] {
  let parsed: unknown;
  if (raw !== null && raw.length > MAX_ASSERTIONS_RAW_CHARS) return [];
  try { parsed = JSON.parse(raw ?? "[]"); } catch { return []; }
  const out: BalanceAssertion[] = [];
  const seen = new Set<string>();
  for (const row of records(parsed)) {
    const expectedMinor = big(row.expectedMinor);
    if (!validAssertionAccount(row.account) || !validAssertionDate(row.date)
      || expectedMinor === null) continue;
    const key = `${row.account}\u0000${row.date}\u0000${expectedMinor}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ account: row.account, date: row.date, expectedMinor });
    if (out.length >= MAX_ASSERTIONS) break;
  }
  return out;
}
export const serializeAssertions = (assertions: readonly BalanceAssertion[]): string =>
  JSON.stringify(assertions.slice(0, MAX_ASSERTIONS)
    .map((a) => ({ account: a.account, date: a.date, expectedMinor: a.expectedMinor.toString() })));
export function checkBalanceAssertions(
  entries: readonly { date: string; lines: readonly { account: string; amountMinor: bigint }[] }[],
  assertions: readonly BalanceAssertion[],
): { assertion: BalanceAssertion; actualMinor: bigint; ok: boolean }[] {
  return assertions
    .filter((a) => validAssertionAccount(a.account) && validAssertionDate(a.date)
      && typeof a.expectedMinor === "bigint")
    .map((assertion) => {
    const actualMinor = entries.filter((e) => e.date <= assertion.date)
      .flatMap((e) => e.lines).filter((l) => l.account === assertion.account)
      .reduce((n, l) => n + l.amountMinor, 0n);
    return { assertion, actualMinor, ok: actualMinor === assertion.expectedMinor };
  });
}
