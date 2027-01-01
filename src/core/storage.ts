// SPDX-License-Identifier: Apache-2.0
// Local persistence shape: versioned JSON, bigint as string.
// The same bundle is the export/import backup format.
import type { JournalLine } from "./journal";
import type { Attachment, PostedEntry, EntryStatus } from "./ledger";
import type { Document } from "./documents";
import type { BankLine } from "./bank";
import type { InventoryItem } from "./inventory";
import type { FixedAsset } from "./assets";
import type { Budget } from "./budgets";
import type { Role } from "./roles";
import type { BankRule } from "./bank-rules";
import type { RecurringInvoice } from "./recurring";
import type { Account } from "./accounts";
import type { ApprovalItem, InboxItem } from "./workflow";
import { sanitizeModuleLocks, type ModuleLocks } from "./module-locks";
import { sanitizeProfile, type CompanyProfile } from "./company-profile";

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

const lineOut = (l: JournalLine) => ({
  id: l.id, account: l.account, description: l.description,
  amountMinor: l.amountMinor.toString(), taxCode: l.taxCode ?? null,
  isTaxLine: l.isTaxLine ?? false, project: l.project ?? null,
  accountId: l.accountId ?? null,
  foreignMinor: l.foreignMinor === undefined ? null : l.foreignMinor.toString(),
  fxRate: l.fxRate ?? null,
});
const lineIn = (raw: unknown): JournalLine => {
  const l = raw as Record<string, unknown>;
  return {
    id: String(l.id), account: String(l.account ?? ""),
    description: String(l.description ?? ""),
    amountMinor: BigInt(String(l.amountMinor ?? "0")),
    taxCode: l.taxCode ? String(l.taxCode) : undefined,
    isTaxLine: l.isTaxLine === true ? true : undefined,
    project: l.project ? String(l.project) : undefined,
    accountId: l.accountId ? String(l.accountId) : undefined,
    foreignMinor: l.foreignMinor === null || l.foreignMinor === undefined ? undefined : BigInt(String(l.foreignMinor)),
    fxRate: l.fxRate ? String(l.fxRate) : undefined,
  };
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

/** Returns null on anything corrupt or from a newer version. Never throws. */
export function deserializeState(json: string): SavedState | null {
  try {
    const raw = JSON.parse(json) as Record<string, unknown>;
    if (raw.v !== 1 || !Array.isArray(raw.lines) || !Array.isArray(raw.entries)) return null;
    return {
      v: 1,
      savedAt: String(raw.savedAt ?? ""),
      company: typeof raw.company === "string" ? raw.company : undefined,
      rev: typeof raw.rev === "number" ? raw.rev : undefined,
      writer: typeof raw.writer === "string" ? raw.writer : undefined,
      lines: (raw.lines as unknown[]).map(lineIn),
      entries: (raw.entries as Record<string, unknown>[]).map((e) => ({
        seq: Number(e.seq), id: String(e.id),
        idempotencyKey: String(e.idempotencyKey),
        postedAt: String(e.postedAt), date: String(e.date ?? ""),
        currency: String(e.currency),
        lines: (e.lines as unknown[]).map(lineIn),
        attachments: Array.isArray(e.attachments) ? (e.attachments as Attachment[]) : [],
        reversesSeq: e.reversesSeq === null ? null : Number(e.reversesSeq),
        prevHash: String(e.prevHash), hash: String(e.hash), hashVersion: typeof e.hashVersion === "number" ? e.hashVersion : undefined,
      })),
      accounts: Array.isArray(raw.accounts)
        ? (raw.accounts as Record<string, unknown>[])
            .filter((a) => typeof a.code === "string" && typeof a.name === "string")
            .map((a) => ({ code: String(a.code), name: String(a.name), role: String(a.role ?? "expense"), archived: a.archived === true ? true : undefined }))
        : [],
      recent: Array.isArray(raw.recent)
        ? (raw.recent as unknown[]).filter((r): r is string => typeof r === "string")
        : [],
      country: String(raw.country ?? "PK"),
      currency: String(raw.currency ?? "PKR"),
      date: String(raw.date ?? ""),
      lockDate: typeof raw.lockDate === "string" ? raw.lockDate : null,
      moduleLocks: sanitizeModuleLocks(raw.moduleLocks),
      attachments: Array.isArray(raw.attachments)
        ? (raw.attachments as Record<string, unknown>[])
            .filter((a) => typeof a.name === "string" && typeof a.dataUrl === "string"
              && /^data:(image\/(png|jpeg|webp|gif)|application\/pdf);base64,/.test(String(a.dataUrl)))
            .map((a) => ({ id: String(a.id), name: String(a.name), mime: String(a.mime ?? ""),
              size: Number(a.size ?? 0), dataUrl: String(a.dataUrl) }))
        : [],
      documents: Array.isArray(raw.documents)
        ? (raw.documents as Record<string, unknown>[]).map((d) => ({
            id: String(d.id), number: String(d.number),
            kind: (["invoice", "bill", "quote", "po", "so"].includes(String(d.kind)) ? String(d.kind) : "invoice") as Document["kind"],
            contact: String(d.contact ?? ""), date: String(d.date ?? ""),
            dueDate: String(d.dueDate ?? ""),
            lines: Array.isArray(d.lines) ? (d.lines as Record<string, unknown>[]).map((l) => ({
              description: String(l.description ?? ""), account: String(l.account ?? ""),
              amountMinor: BigInt(String(l.amountMinor ?? "0")),
              taxCode: l.taxCode ? String(l.taxCode) : undefined,
            })) : [],
            status: (["draft", "posted", "part-paid", "paid"].includes(String(d.status))
              ? String(d.status) : "draft") as Document["status"],
            paidMinor: BigInt(String(d.paidMinor ?? "0")),
            entrySeq: d.entrySeq === null || d.entrySeq === undefined ? null : Number(d.entrySeq),
            currency: d.currency ? String(d.currency) : undefined,
            rate: d.rate ? String(d.rate) : undefined,
            carryingRate: d.carryingRate ? String(d.carryingRate) : undefined,
          }))
        : [],
      contacts: Array.isArray(raw.contacts)
        ? (raw.contacts as unknown[]).filter((c): c is string => typeof c === "string")
        : [],
      bankLines: Array.isArray(raw.bankLines)
        ? (raw.bankLines as Record<string, unknown>[]).map((l) => ({
            id: String(l.id), date: String(l.date ?? ""),
            description: String(l.description ?? ""),
            amountMinor: BigInt(String(l.amountMinor ?? "0")),
            matchedEntrySeq: l.matchedEntrySeq === null || l.matchedEntrySeq === undefined
              ? null : Number(l.matchedEntrySeq),
          }))
        : [],
      templates: Array.isArray(raw.templates)
        ? (raw.templates as Record<string, unknown>[]).map((t) => ({
            id: String(t.id), name: String(t.name ?? "Template"),
            lines: Array.isArray(t.lines) ? (t.lines as unknown[]).map(lineIn) : [],
          }))
        : [],
      activity: Array.isArray(raw.activity)
        ? (raw.activity as Record<string, unknown>[])
            .map((a) => ({ at: String(a.at ?? ""), text: String(a.text ?? "") }))
            .filter((a) => a.text)
        : [],
      items: Array.isArray(raw.items)
        ? (raw.items as Record<string, unknown>[]).map((i) => ({
            id: String(i.id), sku: String(i.sku ?? ""), name: String(i.name ?? ""),
            quantity: Number(i.quantity ?? 0),
            unitCostMinor: BigInt(String(i.unitCostMinor ?? "0")),
            salePriceMinor: i.salePriceMinor ? BigInt(String(i.salePriceMinor)) : undefined,
            unit: typeof i.unit === "string" && i.unit ? i.unit : undefined,
            category: typeof i.category === "string" && i.category ? i.category : undefined,
            location: typeof i.location === "string" && i.location ? i.location : undefined,
          }))
        : [],
      assets: Array.isArray(raw.assets)
        ? (raw.assets as Record<string, unknown>[]).map((a) => ({
            id: String(a.id), name: String(a.name ?? ""),
            costMinor: BigInt(String(a.costMinor ?? "0")),
            lifeYears: Number(a.lifeYears ?? 1),
            monthsDepreciated: Number(a.monthsDepreciated ?? 0),
            salvageMinor: a.salvageMinor ? BigInt(String(a.salvageMinor)) : undefined,
            acquiredOn: typeof a.acquiredOn === "string" && a.acquiredOn ? a.acquiredOn : undefined,
          }))
        : [],
      budgets: Array.isArray(raw.budgets)
        ? (raw.budgets as Record<string, unknown>[]).map((b) => ({
            id: String(b.id), account: String(b.account ?? ""), month: String(b.month ?? ""),
            amountMinor: BigInt(String(b.amountMinor ?? "0")),
          }))
        : [],
      projects: Array.isArray(raw.projects) ? raw.projects.map(String) : [],
      role: raw.role === "bookkeeper" || raw.role === "viewer" ? raw.role : "owner",
      bankRules: Array.isArray(raw.bankRules)
        ? (raw.bankRules as Record<string, unknown>[]).map((r) => ({
            id: String(r.id), contains: String(r.contains ?? ""), account: String(r.account ?? ""),
          }))
        : [],
      recurringInvoices: Array.isArray(raw.recurringInvoices)
        ? (raw.recurringInvoices as Record<string, unknown>[]).map((r) => ({
            id: String(r.id), contact: String(r.contact ?? ""), description: String(r.description ?? ""),
            amountMinor: BigInt(String(r.amountMinor ?? "0")),
            taxCode: typeof r.taxCode === "string" ? r.taxCode : undefined,
            intervalDays: Number(r.intervalDays ?? 30), nextDate: String(r.nextDate ?? ""),
          }))
        : [],
      status: raw.status === "posted" ? "posted" : "draft",
      draftId: String(raw.draftId ?? ""),
      reversesSeq: raw.reversesSeq === null || raw.reversesSeq === undefined
        ? null : Number(raw.reversesSeq),
      approvals: Array.isArray(raw.approvals)
        ? (raw.approvals as Record<string, unknown>[]).map((a) => ({
            id: String(a.id), kind: a.kind === "invoice" ? "invoice" : "bill",
            label: String(a.label ?? ""), amountMinor: BigInt(String(a.amountMinor ?? "0")),
            state: (["pending", "approved", "rejected"].includes(String(a.state)) ? String(a.state) : "pending") as ApprovalItem["state"],
            decidedBy: String(a.decidedBy ?? ""), decidedAt: String(a.decidedAt ?? ""),
          }))
        : [],
      inbox: Array.isArray(raw.inbox)
        ? (raw.inbox as Record<string, unknown>[]).map((i) => ({
            id: String(i.id), name: String(i.name ?? ""),
            kind: (["receipt", "invoice", "bill", "other"].includes(String(i.kind)) ? String(i.kind) : "other") as InboxItem["kind"],
            receivedAt: String(i.receivedAt ?? ""), done: i.done === true,
          }))
        : [],
      profile: sanitizeProfile(raw.profile, typeof raw.company === "string" ? raw.company : ""),
      contactDetails: raw.contactDetails && typeof raw.contactDetails === "object"
        ? Object.fromEntries(Object.entries(raw.contactDetails as Record<string, unknown>).map(([name, v]) => {
            const d = (v ?? {}) as Record<string, unknown>;
            return [name, {
              email: typeof d.email === "string" ? d.email : undefined,
              phone: typeof d.phone === "string" ? d.phone : undefined,
              kind: typeof d.kind === "string" ? d.kind : undefined,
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
  return indexedDb.savedAt >= local.savedAt ? indexedDb : local;
}

/** Restore check: every attachment with a stored hash must match its bytes. */
export async function verifyAttachmentHashes(
  attachments: readonly { name: string; dataUrl: string; hash?: string | undefined }[],
): Promise<string[]> {
  const bad: string[] = [];
  for (const a of attachments) {
    if (!a.hash) continue;
    const bytes = new TextEncoder().encode(a.dataUrl);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
    if (hex !== a.hash) bad.push(a.name);
  }
  return bad;
}
export interface BalanceAssertion { account: string; date: string; expectedMinor: bigint }
export function checkBalanceAssertions(
  entries: readonly { date: string; lines: readonly { account: string; amountMinor: bigint }[] }[],
  assertions: readonly BalanceAssertion[],
): { assertion: BalanceAssertion; actualMinor: bigint; ok: boolean }[] {
  return assertions.map((assertion) => {
    const actualMinor = entries.filter((e) => e.date <= assertion.date)
      .flatMap((e) => e.lines).filter((l) => l.account === assertion.account)
      .reduce((n, l) => n + l.amountMinor, 0n);
    return { assertion, actualMinor, ok: actualMinor === assertion.expectedMinor };
  });
}
