// SPDX-License-Identifier: Apache-2.0
import { ScreenPanels } from "./ScreenPanels";
import { AriaSelect } from "../../ui/AriaSelect";
import { Skeleton } from "../../ui/Skeleton";
import { formatDate } from "../../core/dates";
import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Button, Calendar, CalendarCell, CalendarGrid, DateInput, DatePicker, DateSegment, Dialog, Heading, Label, Popover } from "react-aria-components";
import { formatMoney, parseMoney, proofTotals, type CurrencyCode } from "../../core/money";
import { initialJournal, journalReducer, validateLines, type JournalLine } from "../../core/journal";
import { accountLabel, rankAccounts, SEED_ACCOUNTS, type Account } from "../../core/accounts";
import { uuidv7 } from "../../core/id";
import { backdateWarning, postEntry, postingProblems, reversalLines, type Attachment, type EntryStatus, type PostedEntry } from "../../core/ledger";
import { COUNTRY_PACKS, computeTaxLines, packFor } from "../../core/tax";
import { applyPaste, parsePaste, type PastePreview } from "../../core/paste";
import { deserializeState, newerSavedState, serializeState, type SavedState } from "../../core/storage";
import { idbLoad } from "../../core/idb";
import { getLocalTimeZone, parseDate, today, type CalendarDate } from "@internationalized/date";
import { panelsOrEmpty, usePanels } from "./use-panels";
import { useSaved } from "./use-saved";
import { useEditMode } from "./use-edit-mode";
import { useCrossTab } from "./use-cross-tab";
import { useFocusGlue } from "./use-focus-glue";
import { useAttach } from "./use-attach";
import { makeApplySyncCommands } from "./use-sync-apply";
import { effectiveLockDate, moduleLockRefusal, type ModuleLocks } from "../../core/module-locks";
import { ModuleLocksMenu } from "./module-locks-menu";
import { useBackupActions } from "./use-backup-actions";
import { useDemoSeed } from "./use-demo-seed";
import { useAutosave } from "./use-autosave";
import { readWorkflow, workflowKeyFor } from "../../core/workflow-storage";
import { matchBankLines, type BankLine } from "../../core/bank";
import { closingLines } from "../../core/reports";
import { cogsLines, type InventoryItem } from "../../core/inventory";
import { type FixedAsset } from "../../core/assets";
import type { Budget } from "../../core/budgets";
import { canManage, canPost, type Role } from "../../core/roles";
import type { BankRule } from "../../core/bank-rules";
import { type RecurringInvoice } from "../../core/recurring";
import { fxPaymentLines } from "../../core/fx";
import { idbKeyFor, legacyIdbKeyFor } from "../../core/companies";
import { docBalance, docPostingLines, nextDocNumber, paymentLines, type DocKind, type Document } from "../../core/documents";
import { blank, COLS, seed, twentyLines, type Col } from "./fixtures";
import { t, type Locale, type MessageKey } from "../../i18n/catalog";
export function JournalScreen({ locale, section = "journal" }: { locale: Locale; section?: string }) {
  const panelsModule = usePanels(section);
  const EmptyPanel = () => <Skeleton />;
  const { AssetsPanel, BankPanel, BudgetsPanel, ProjectsPanel, RolesPanel, WorkflowPanel, SetupToolsPanel, SyncPanel, AuditExportPanel, BankRulesPanel, FxRevaluationPanel, CashflowPanel, ImportJournalPanel, CompaniesPanel, RemindersPanel, TimesheetPanel, LoanPanel, ReportPackPanel, RecurringPanel, PaymentLinkPanel, StatementPanel, ChartImportPanel, DemoSeedPanel, ExpenseClaimsPanel, MileagePanel, ReceivingPanel, PriceListPanel, BarcodeSearchPanel, PayslipPanel, LeavePanel, SuperPanel, TaxWorksheetPanel, UblPanel, PeppolPanel, SaftPanel, ReceiptPanel, CategorisePanel, ContactsChart, Documents, InventoryPanel, OpeningBalances, PayrollPanel, WorkQueue, HelpDialog, PasteDialog, PostedEntries, ProofBar, Reports, TrialBalance } = panelsOrEmpty(panelsModule, EmptyPanel);
  const rtl = locale === "ur-PK";
  const { companyState, storageKey, saved } = useSaved();
  const [state, dispatch] = useReducer(journalReducer, undefined,
    () => initialJournal(saved?.lines.length ? saved.lines : seed));
  const [accounts, setAccounts] = useState<Account[]>(saved?.accounts.length ? saved.accounts : SEED_ACCOUNTS);
  const [recent, setRecent] = useState<string[]>(saved?.recent ?? []);
  const [savedAt, setSavedAt] = useState(saved?.savedAt ?? "");
  const revRef = useRef(saved?.rev ?? 0);
  const [lastExportAt, setLastExportAt] = useState(() => {
    try { return localStorage.getItem("ledgink.lastExport") ?? ""; } catch { return ""; }
  });
  const [storageKb, setStorageKb] = useState(0);
  const [idbStatus, setIdbStatus] = useState<"idle" | "saving" | "saved" | "fallback">("idle");
  const [currency, setCurrency] = useState<CurrencyCode>(
    (saved?.currency as CurrencyCode) || "PKR");
  const [journalDate, setJournalDate] = useState<CalendarDate>(() => {
    try { return saved?.date ? parseDate(saved.date) : today(getLocalTimeZone()); }
    catch { return today(getLocalTimeZone()); }
  });
  const [focus, setFocus] = useState<{ r: number; c: Col }>({ r: 0, c: 0 });
  const { mode, modeRef, setMode, editText, editTextRef, editStartedAt, setEditText } = useEditMode();
  const [highlight, setHighlight] = useState(-1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [help, setHelp] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [status, setStatus] = useState<EntryStatus>(saved?.status ?? "draft");
  const [entries, setEntries] = useState<PostedEntry[]>(saved?.entries ?? []);
  const [draftId, setDraftId] = useState(() => saved?.draftId || uuidv7());
  const [reversesSeq, setReversesSeq] = useState<number | null>(saved?.reversesSeq ?? null);
  const [chainResult, setChainResult] = useState("");
  const [country, setCountry] = useState(saved?.country ?? "PK");
  const [lockDate, setLockDate] = useState<string | null>(saved?.lockDate ?? null);
  const [moduleLocks, setModuleLocks] = useState<ModuleLocks>(saved?.moduleLocks ?? {});
  const [attachments, setAttachments] = useState<Attachment[]>(saved?.attachments ?? []);
  const [documents, setDocuments] = useState<Document[]>(saved?.documents ?? []);
  const [contacts, setContacts] = useState<string[]>(saved?.contacts ?? []);
  const [contactDetails, setContactDetails] = useState(saved?.contactDetails ?? {});
  const [bankLines, setBankLines] = useState<BankLine[]>(saved?.bankLines ?? []);
  const [templates, setTemplates] = useState(saved?.templates ?? []);
  const [activity, setActivity] = useState(saved?.activity ?? []);
  const [items, setItems] = useState<InventoryItem[]>(saved?.items ?? []);
  const [assets, setAssets] = useState<FixedAsset[]>(saved?.assets ?? []);
  const [budgets, setBudgets] = useState<Budget[]>(saved?.budgets ?? []);
  const [projects, setProjects] = useState<string[]>(saved?.projects ?? []);
  const [role, setRole] = useState<Role>(saved?.role ?? "owner");
  const [bankRules, setBankRules] = useState<BankRule[]>(saved?.bankRules ?? []);
  const [recurringInvoices, setRecurringInvoices] = useState<RecurringInvoice[]>(saved?.recurringInvoices ?? []);
  const record = (text: string) => setActivity((prev) => { const at = new Date().toISOString(); const prevHash = prev.at(-1)?.hash ?? "genesis"; let h = 5381; for (const ch of prevHash + at + text) h = ((h << 5) + h + ch.charCodeAt(0)) >>> 0; return [...prev.slice(-199), { at, text, hash: h.toString(16), prevHash }]; });
  const [pastePreview, setPastePreview] = useState<PastePreview | null>(null);
  const [pasteConfirmErrors, setPasteConfirmErrors] = useState(false);
  const pack = packFor(country);
  useEffect(() => { setAnnounce(""); }, [section]);
  const workflowKey = (name: string) => workflowKeyFor(companyState.active, name); const readWorkflowLocal = () => readWorkflow(companyState.active);
  const applyRestored = (restored: SavedState, message: string) => {
    setAccounts(restored.accounts.length ? restored.accounts : SEED_ACCOUNTS);
    setRecent(restored.recent); setCountry(restored.country);
    setLockDate(restored.lockDate); setModuleLocks(restored.moduleLocks ?? {}); setAttachments(restored.attachments);
    setDocuments(restored.documents); setContacts(restored.contacts); setContactDetails(restored.contactDetails ?? {});
    setBankLines(restored.bankLines); setTemplates(restored.templates);
    setActivity(restored.activity); setItems(restored.items);
    setAssets(restored.assets); setBudgets(restored.budgets);
    setProjects(restored.projects); setRole(restored.role);
    setBankRules(restored.bankRules); if (restored.rev) revRef.current = Math.max(revRef.current, restored.rev);
    setRecurringInvoices(restored.recurringInvoices);
    setCurrency((restored.currency as CurrencyCode) || "PKR");
    try { if (restored.date) setJournalDate(parseDate(restored.date)); } catch { /* keep */ }
    setEntries(restored.entries); setStatus(restored.status);
    setDraftId(restored.draftId || uuidv7());
    setReversesSeq(restored.reversesSeq);
    dispatch({ type: "replaceAll", lines: restored.lines.length ? restored.lines : [blank(), blank()] });
    try {
      localStorage.setItem(workflowKey("ledgink.approvals"),
        JSON.stringify((restored.approvals ?? []).map((a) => ({ ...a, amountMinor: a.amountMinor.toString() }))));
      localStorage.setItem(workflowKey("ledgink.inbox"), JSON.stringify(restored.inbox ?? []));
    } catch { /* workflow keys unavailable */ }
    setSavedAt(restored.savedAt);
    setAnnounce(message);
  };
  useDemoSeed({ saved, journalDate, currency, setEntries, setContacts, setContactDetails, setItems, setBankLines, setDocuments, setAnnounce });
  useEffect(() => {
    setBankLines((prev) => {
      const next = matchBankLines(prev, entries, "1010 Bank — Main");
      return next.some((l, i) => l.matchedEntrySeq !== prev[i]?.matchedEntrySeq) ? next : prev;
    });
  }, [entries]);
  useEffect(() => {
    let cancelled = false;
    void idbLoad(idbKeyFor(companyState.active)).then(async (json) => json ?? idbLoad(legacyIdbKeyFor(companyState.active))).then((json) => {
      if (cancelled || !json) return;
      const restored = deserializeState(json);
      if (!restored) return;
      if (newerSavedState(saved, restored) !== restored) return;
      if (saved && restored.savedAt === saved.savedAt) return;
      applyRestored(restored, "Restored from local database");
    }).catch(() => { /* IndexedDB unavailable: localStorage stands */ });
    return () => { cancelled = true; };
  }, []);
  const { tabIdRef, externalFingerprintRef } = useCrossTab({ savedAt, savedSavedAt: saved?.savedAt ?? "", storageKey, company: companyState.active, applyRestored });
  const currentJson = () => serializeState({
    company: companyState.active, rev: ++revRef.current, writer: tabIdRef.current,
    lines: state.lines, entries, accounts, recent, country, currency,
    date: journalDate.toString(), lockDate, moduleLocks, attachments, documents, contacts, contactDetails, bankLines, templates, activity, items, assets, budgets, projects, role, bankRules, recurringInvoices, status, draftId, reversesSeq, ...readWorkflowLocal(),
  });
  useAutosave({ currentJson, deps: [state.lines, entries, accounts, recent, country, currency, journalDate, lockDate, moduleLocks, attachments, documents, contacts, contactDetails, bankLines, templates, activity, items, assets, budgets, projects, role, bankRules, recurringInvoices, status, draftId, reversesSeq], storageKey, company: companyState.active, tabIdRef, externalFingerprintRef, setAnnounce, setIdbStatus, setStorageKb, setSavedAt });
  const { exportBackup, importBackup, restoreSnapshot, exportEncryptedBooks, importEncryptedBooks, pushEncryptedRelay, pullEncryptedRelay } =
    useBackupActions({ currentJson, entriesLength: entries.length, role, storageKey, company: companyState.active, applyRestored, setAnnounce, setLastExportAt });
  const readOnly = status !== "draft" || !canPost(role);
  const problems = useMemo(() => postingProblems(state.lines), [state.lines]);
  const currentEntry = entries.find((e) => e.idempotencyKey === draftId);
  const addTaxLines = () => {
    const { drafts, unknownCodes } = computeTaxLines(lines, pack);
    if (unknownCodes.length) { setAnnounce(`Unknown tax codes: ${unknownCodes.join(", ")}`); return; }
    if (!drafts.length) { setAnnounce("No tax to add. Set a tax code on a line first."); return; }
    // Replace, never stack: existing tax lines are regenerated.
    const kept = lines.filter((l) => !l.isTaxLine && (l.account.trim() || l.amountMinor !== 0n));
    dispatch({ type: "replaceAll", lines: [...kept, ...drafts.map((d) => ({
      id: uuidv7(), account: d.account, description: d.description,
      amountMinor: d.amountMinor, taxCode: d.taxCode, isTaxLine: true,
    })), blank()] });
    setAnnounce(`Tax lines set from ${country} pack ${pack.version}`);
  };
  const attachFile = useAttach(setAttachments, setAnnounce);
  const createDocument = (kind: DocKind, contact: string,
    rawLines: { description: string; amount: string; taxCode: string; account?: string | undefined; itemId?: string | undefined; qtyMilli?: number | undefined; amountMinor?: bigint | undefined }[],
    docCurrency: string, rate: string, docDate?: string) => {
    if (!canPost(role)) { setAnnounce("Viewer role is read-only. Switch role to create documents."); return; }
    if (!contact.trim()) { setAnnounce("Contact is required"); return; }
    const parsedLines = rawLines
      .filter((l) => l.amount.trim())
      .map((l) => ({ ...l, parsed: parseMoney(l.amount, (docCurrency.trim().toUpperCase() || currency) as CurrencyCode) }));
    if (!parsedLines.length || parsedLines.some((l) => l.amountMinor === undefined && (!l.parsed.ok || l.parsed.amountMinor <= 0n))) {
      setAnnounce("Enter a positive net amount on every line");
      return;
    }
    let start = journalDate;
    try { if (docDate) start = parseDate(docDate); } catch { /* keep journal date */ }
    const due = start.add({ days: 30 }).toString();
    const doc: Document = {
      id: uuidv7(), number: nextDocNumber(documents, kind), kind,
      contact: contact.trim(), date: start.toString(), dueDate: due,
      lines: parsedLines.map((l) => ({
        description: l.description.trim() || (kind === "invoice" ? "Services" : "Expense"),
        account: l.account || (kind === "invoice" || kind === "quote" ? "4000 Sales" : "5000 Rent"),
        amountMinor: l.amountMinor ?? (l.parsed.ok ? l.parsed.amountMinor : 0n),
        taxCode: l.taxCode || undefined, itemId: l.itemId, qtyMilli: l.qtyMilli,
      })),
      status: "draft", paidMinor: 0n, entrySeq: null,
      currency: docCurrency.trim() || undefined,
      rate: rate.trim() || undefined,
    };
    setDocuments((prev) => [...prev, doc]);
    setContacts((prev) => prev.includes(doc.contact) ? prev : [...prev, doc.contact]);
    setAnnounce(rtl ? `${doc.number} مسودہ بن گیا` : `${doc.number} created as draft`);
  };
  const postDocument = (doc: Document) => {
    if (!canPost(role)) { setAnnounce("Viewer role is read-only. Switch role to post."); return; }
    const refusal = moduleLockRefusal("documents", doc.date, lockDate, moduleLocks, locale);
    if (refusal) { setAnnounce(refusal); return; }
    let lines = docPostingLines(doc, pack, uuidv7);
    if (doc.kind === "invoice") {
      try {
        for (const l of doc.lines) if (l.itemId) {
          const item = items.find((i) => i.id === l.itemId);
          if (!item) throw new Error("Invoice item no longer exists");
          lines = [...lines, ...cogsLines(item, (l.qtyMilli ?? 1000) / 1000, uuidv7)];
        }
      } catch (err) { setAnnounce(err instanceof Error ? err.message : "Stock refused"); return; }
    }
    void postEntry(entries, {
      id: uuidv7(), idempotencyKey: `doc-${doc.id}`, date: doc.date, lockDate: effectiveLockDate("documents", lockDate, moduleLocks),
      currency, lines,
    }).then(({ entry, duplicate }) => {
      if (duplicate) { setAnnounce(`${doc.number} already posted as entry #${entry.seq}`); return; }
      if (doc.kind === "invoice") setItems((prev) => prev.map((i) => { const sold = doc.lines.filter((l) => l.itemId === i.id).reduce((n, l) => n + (l.qtyMilli ?? 1000) / 1000, 0); return sold ? { ...i, quantity: i.quantity - sold } : i; }));
      setEntries((prev) => prev.some((e) => e.seq === entry.seq) ? prev : [...prev, entry]);
      setDocuments((prev) => prev.map((d) => d.id === doc.id
        ? { ...d, status: "posted" as const, entrySeq: entry.seq } : d));
      setAnnounce(rtl ? `${doc.number} اندراج #${entry.seq} کے طور پر پوسٹ ہوا` : `${doc.number} posted as entry #${entry.seq}`); record(`${doc.number} posted as entry #${entry.seq}`);
    }).catch((err: Error) => setAnnounce(err.message));
  };
  const payDocument = (doc: Document, amountText: string, payRate = "") => {
    if (!canPost(role)) { setAnnounce("Viewer role is read-only. Switch role to pay."); return; }
    const refusal = moduleLockRefusal("documents", journalDate.toString(), lockDate, moduleLocks, locale);
    if (refusal) { setAnnounce(refusal); return; }
    if (doc.currency && doc.currency !== currency && !payRate.trim()) {
      setAnnounce(rtl ? `${doc.number} غیر ملکی کرنسی میں ہے۔ ادائیگی کی شرح درج کریں، ورنہ رقم غلط کھاتے میں جائے گی۔` : `${doc.number} is in ${doc.currency}. Enter the payment exchange rate first, otherwise the receipt would post at the wrong amount.`);
      return;
    }
    const balance = docBalance(doc, pack);
    let amount = balance;
    if (amountText.trim()) {
      const parsed = parseMoney(amountText, currency);
      if (!parsed.ok || parsed.amountMinor <= 0n || parsed.amountMinor > balance) {
        setAnnounce("Payment must be positive and no more than the balance");
        return;
      }
      amount = parsed.amountMinor;
    }
    void postEntry(entries, {
      id: uuidv7(), idempotencyKey: `pay-${doc.id}-${doc.paidMinor.toString()}`,
      date: journalDate.toString(), lockDate: effectiveLockDate("documents", lockDate, moduleLocks), currency,
      lines: doc.currency && doc.rate && payRate.trim()
        ? fxPaymentLines(doc.kind, doc.number, amount, doc.carryingRate ?? doc.rate, payRate.trim(), uuidv7)
        : paymentLines(doc, amount, "1010 Bank — Main", uuidv7),
    }).then(({ entry, duplicate }) => {
      if (duplicate) { setAnnounce(`${doc.number} payment already recorded as entry #${entry.seq}`); return; }
      setEntries((prev) => prev.some((e) => e.seq === entry.seq) ? prev : [...prev, entry]);
      setDocuments((prev) => prev.map((d) => d.id === doc.id
        ? { ...d, paidMinor: d.paidMinor + amount,
            status: d.paidMinor + amount >= docBalance(d, pack) + d.paidMinor ? "paid" as const : "part-paid" as const } : d));
      setAnnounce(amount === balance ? (rtl ? `${doc.number} مکمل ادا، اندراج #${entry.seq}` : `${doc.number} paid in full, entry #${entry.seq}`) : (rtl ? `${doc.number} جزوی ادائیگی درج، اندراج #${entry.seq}` : `${doc.number} part payment recorded, entry #${entry.seq}`));
    }).catch((err: Error) => setAnnounce(err.message));
  };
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
        setAnnounce(`Posted as entry ${entry.seq}. Hash ${entry.hash.slice(0, 12)}. Saving to this device…`);
    }).catch((err: Error) => {
      setStatus("draft");
      setAnnounce(`Posting failed: ${err.message}`);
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
  const gridRef = useRef<HTMLDivElement>(null);
  const lines = state.lines;
  const totals = useMemo(() => proofTotals(lines), [lines]);
  const issues = useMemo(() => validateLines(lines), [lines]);
  const valid = issues.length === 0 && Object.keys(errors).length === 0;
  useFocusGlue({ gridRef, focus, mode, modeRef, linesLength: lines.length });
  useEffect(() => {
    if (mode !== "edit") return;
    const input = gridRef.current?.querySelector<HTMLInputElement>("[data-edit-input]");
    if (input && document.activeElement !== input) {
      input.focus();
      input.value = editTextRef.current;
      const n = input.value.length;
      input.setSelectionRange(n, n);
    }
  }, [mode, focus]);

  useEffect(() => {
    if (!help && !pastePreview) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") { setHelp(false); setPastePreview(null); focusCell(focus.r, focus.c); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [help, pastePreview]);

  const suggestions = useMemo(
    () => (mode === "edit" && focus.c === 0 ? rankAccounts(accounts, editText, recent) : []),
    [mode, focus.c, accounts, editText, recent],
  );

  const focusCell = (r: number, c: Col, allowNewRow = false) => {
    const row = Math.max(0, Math.min(r, lines.length - 1 + (allowNewRow ? 1 : 0)));
    setFocus({ r: row, c });
    setMode("nav");
    setHighlight(-1);
    // Focus synchronously when the cell exists (rapid key repeat must not
    // outrun focus), then again after render for a newly added row.
    gridRef.current?.querySelector<HTMLElement>(`[data-cell="${row}-${c}"]`)?.focus();
    requestAnimationFrame(() => {
      gridRef.current?.querySelector<HTMLElement>(`[data-cell="${row}-${c}"]`)?.focus();
    });
  };

  const cellText = (line: JournalLine, c: Col): string => {
    if (c === 0) return line.account;
    if (c === 1) return line.description;
    if (c === 2) return line.taxCode ?? "";
    const abs = line.amountMinor < 0n ? -line.amountMinor : line.amountMinor;
    const show = c === 3 ? line.amountMinor > 0n : line.amountMinor < 0n;
    return show ? formatMoney(abs, currency, locale) : "";
  };

  const startEdit = (initial?: string) => {
    if (readOnly) { setAnnounce(!canPost(role) ? "Viewer role is read-only. Switch role in Settings to edit." : "Posted entries are read-only. Reverse to correct."); return; }
    const line = lines[focus.r];
    if (!line) return;
    editStartedAt.current = performance.now();
    setEditText(initial ?? cellText(line, focus.c));
    setHighlight(-1);
    setMode("edit");
  };

  const commit = (): boolean => {
    const line = lines[focus.r];
    if (!line) return true;
    if (focus.c === 0) {
      const chosen = highlight >= 0 && suggestions[highlight]
        ? accountLabel(suggestions[highlight]!) : editTextRef.current.trim();
      dispatch({ type: "setAccount", id: line.id, account: chosen });
      if (chosen) setRecent((r) => [chosen, ...r.filter((x) => x !== chosen)].slice(0, 10));
      return true;
    }
    if (focus.c === 1) {
      dispatch({ type: "setDescription", id: line.id, description: editTextRef.current });
      return true;
    }
    if (focus.c === 2) {
      const code = editTextRef.current.trim().toUpperCase();
      if (code && !pack.codes.some((t) => t.code === code)) {
        setErrors((e) => ({ ...e, [line.id]: `Unknown ${country} tax code: ${code}` }));
        setAnnounce(`Unknown ${country} tax code ${code}. Codes: ${pack.codes.map((t) => t.code).join(", ")}`);
        return false;
      }
      setErrors((e) => { const n = { ...e }; delete n[line.id]; return n; });
      dispatch({ type: "setTax", id: line.id, taxCode: code });
      return true;
    }
    const side = focus.c === 3 ? 1n : -1n;
    if (!editTextRef.current.trim()) {
      dispatch({ type: "setAmount", id: line.id, amountMinor: 0n });
      setErrors((e) => { const n = { ...e }; delete n[line.id]; return n; });
      return true;
    }
    const parsed = parseMoney(editTextRef.current, currency);
    if (!parsed.ok) {
      setErrors((e) => ({ ...e, [line.id]: parsed.error }));
      setAnnounce(parsed.error);
      return false;
    }
    setErrors((e) => { const n = { ...e }; delete n[line.id]; return n; });
    // Negative entry flips side: -500 typed in Debit lands as credit 500.
    const magnitude = parsed.amountMinor < 0n ? -parsed.amountMinor : parsed.amountMinor;
    const signed = parsed.amountMinor < 0n ? -side * magnitude : side * magnitude;
    dispatch({ type: "setAmount", id: line.id, amountMinor: signed });
    return true;
  };

  const moveAfterCommit = (dr: number, dc: number) => {
    let r = focus.r + dr;
    let c = focus.c + dc;
    if (c > 4) { c = 0; r += 1; }
    if (c < 0) { c = 4; r -= 1; }
    if (r >= lines.length) {
      const line = blank();
      dispatch({ type: "addLine", line, afterId: lines[lines.length - 1]?.id });
      r = lines.length;
      setFocus({ r, c: c as Col });
      setMode("nav");
      requestAnimationFrame(() => gridRef.current?.querySelector<HTMLElement>(`[data-cell="${r}-${c}"]`)?.focus());
      return;
    }
    focusCell(Math.max(0, r), c as Col);
  };

  const createAccount = () => {
    const text = (mode === "edit" ? editText : lines[focus.r]?.account ?? "").trim();
    if (!text) { setAnnounce("Type an account first, then Alt+C creates it"); return; }
    const match = /^(\S+)\s+(.+)$/.exec(text);
    const account: Account = match
      ? { code: match[1]!, name: match[2]!, role: "expense" }
      : { code: String(9000 + accounts.length), name: text, role: "expense" };
    if (!accounts.some((a) => accountLabel(a) === accountLabel(account))) {
      setAccounts((a) => [...a, account]);
    }
    const line = lines[focus.r];
    if (line) dispatch({ type: "setAccount", id: line.id, account: accountLabel(account) });
    setAnnounce(`Account created: ${accountLabel(account)}`);
    focusCell(focus.r, 0);
  };

  const jumpToError = () => {
    const ids = [...Object.keys(errors), ...issues.map((i) => i.id)];
    if (!ids.length) { setAnnounce("No errors"); return; }
    const current = lines[focus.r]?.id;
    const idx = ids.indexOf(current ?? "");
    const nextId = ids[(idx + 1) % ids.length];
    const r = lines.findIndex((l) => l.id === nextId);
    if (r >= 0) {
      focusCell(r, errors[nextId!] ? 3 : 0);
      setAnnounce(errors[nextId!] ?? issues.find((i) => i.id === nextId)?.message ?? "Error");
    }
  };

  const onGridKeyDown = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return; // IME guard first
    const line = lines[focus.r];
    // Shortcuts bind on event.code, never event.key (Urdu/Arabic layouts).
    if (readOnly && !(e.code.startsWith("Arrow") || e.code === "Tab" || e.code === "F8" || (e.shiftKey && e.code === "Slash"))) {
      if (e.key.length === 1 || e.code === "Enter" || e.code === "Delete") setAnnounce(!canPost(role) ? "Viewer role is read-only. Switch role in Settings to edit." : "Posted entries are read-only. Reverse to correct.");
      return;
    }
    if (e.altKey && e.code === "KeyT") { e.preventDefault(); addTaxLines(); return; }
    if ((e.ctrlKey || e.metaKey) && e.code === "Enter") { e.preventDefault(); if (modeRef.current === "edit" && !commit()) return; post(); return; }
    if (e.code === "PageDown") { e.preventDefault(); focusCell(focus.r + 10, focus.c); return; }
    if (e.code === "PageUp") { e.preventDefault(); focusCell(focus.r - 10, focus.c); return; }
    if (e.altKey && e.code === "KeyB" && line) {
      e.preventDefault();
      if (mode === "edit" && !commit()) return;
      dispatch({ type: "fillDifference", id: line.id });
      setAnnounce("Balancing amount filled on this line");
      focusCell(focus.r, focus.c);
      return;
    }
    if (e.altKey && e.code === "KeyD" && line) {
      e.preventDefault();
      dispatch({ type: "duplicateLine", id: line.id, newId: uuidv7() });
      focusCell(focus.r + 1, focus.c, true);
      return;
    }
    if (e.altKey && e.code === "KeyC") { e.preventDefault(); createAccount(); return; }
    if (e.altKey && e.code === "Enter" && line) {
      e.preventDefault();
      if (modeRef.current === "edit" && !commit()) return;
      dispatch({ type: "addLine", line: blank(), afterId: line.id });
      focusCell(focus.r + 1, 0, true);
      return;
    }
    if (e.code === "F8") { e.preventDefault(); jumpToError(); return; }
    if ((e.ctrlKey || e.metaKey) && e.code === "KeyZ") {
      e.preventDefault();
      dispatch({ type: e.shiftKey ? "redo" : "undo" });
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.code === "KeyY") {
      e.preventDefault();
      dispatch({ type: "redo" });
      return;
    }

    if (modeRef.current === "edit") {
      if ((e.ctrlKey || e.metaKey) && e.code === "KeyA" && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        setEditText("");
        gridRef.current?.querySelector<HTMLInputElement>("[data-edit-input]")?.focus();
        return;
      }
      // Rapid typing can outrun the edit input mounting; never drop a key.
      if (!(e.target instanceof HTMLInputElement) && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setEditText(editTextRef.current + e.key);
        setHighlight(-1);
        return;
      }
      if (e.code === "Escape") { e.preventDefault(); focusCell(focus.r, focus.c); }
      else if (e.code === "Enter") { e.preventDefault(); if (commit()) moveAfterCommit(1, 0); }
      else if (e.code === "Tab") {
        const atEnd = focus.r === lines.length - 1 && focus.c === 4 && !e.shiftKey;
        const atStart = focus.r === 0 && focus.c === 0 && e.shiftKey;
        if (atEnd || atStart) { commit(); return; }
        e.preventDefault(); if (commit()) moveAfterCommit(0, e.shiftKey ? -1 : 1);
      }
      else if (focus.c === 0 && e.code === "ArrowDown") {
        e.preventDefault();
        setHighlight((h) => Math.min(h + 1, suggestions.length - 1));
      } else if (focus.c === 0 && e.code === "ArrowUp") {
        e.preventDefault();
        setHighlight((h) => Math.max(h - 1, -1));
      }
      return;
    }

    // NAV mode
    const nextCol = rtl ? -1 : 1;
    switch (e.code) {
      case "ArrowDown": e.preventDefault(); focusCell(focus.r + 1, focus.c); break;
      case "ArrowUp": e.preventDefault(); focusCell(focus.r - 1, focus.c); break;
      case "ArrowRight": e.preventDefault(); moveAfterCommit(0, nextCol); break;
      case "ArrowLeft": e.preventDefault(); moveAfterCommit(0, -nextCol); break;
      case "Home": e.preventDefault(); focusCell(focus.r, 0); break;
      case "End": e.preventDefault(); focusCell(focus.r, 4); break;
      case "Tab": {
        const atEnd = focus.r === lines.length - 1 && focus.c === 4 && !e.shiftKey;
        const atStart = focus.r === 0 && focus.c === 0 && e.shiftKey;
        if (!atEnd && !atStart) { e.preventDefault(); moveAfterCommit(0, e.shiftKey ? -1 : 1); }
        break;
      }
      case "Enter": case "F2": e.preventDefault(); startEdit(); break;
      case "Slash":
        if (e.shiftKey) { e.preventDefault(); setHelp(true); }
        break;
      case "Delete": case "Backspace":
        e.preventDefault();
        if (e.altKey && line && lines.length > 1) {
          dispatch({ type: "removeLine", id: line.id });
          focusCell(Math.min(focus.r, lines.length - 2), focus.c);
          setAnnounce(`Row ${focus.r + 1} deleted`);
          break;
        }
        if (line) {
          if (focus.c === 0) dispatch({ type: "setAccount", id: line.id, account: "" });
          else if (focus.c === 1) dispatch({ type: "setDescription", id: line.id, description: "" });
          else if (focus.c === 2) dispatch({ type: "setTax", id: line.id, taxCode: "" });
          else dispatch({ type: "setAmount", id: line.id, amountMinor: 0n });
        }
        break;
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          startEdit(e.key);
        }
    }
  };

  return (
    <section aria-label={section === "journal" ? t(locale, "journalEntry") : section} className={`app-screen screen-${section} mx-auto max-w-7xl p-3 sm:p-6`}>
      <div className="flex flex-wrap items-end gap-2 sm:gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{section === "journal" ? t(locale, "journalEntry") : ({ orders: "Quotes & orders", assets: "Assets & loans", tax: "Tax & e-invoice", settings: "Settings & tools" } as Record<string, string>)[section] ?? section.charAt(0).toUpperCase() + section.slice(1)}</h1>
          <p className="text-sm text-ink-muted">{section === "journal"
            ? rtl
              ? `${status === "draft" ? "مسودہ" : status === "queued" ? "مقامی قطار میں · ابھی پوسٹ نہیں" : `پوسٹ شدہ${currentEntry ? ` #${currentEntry.seq}` : ""} · صرف پڑھنے کے لیے`} · صرف مقامی · سرور سے تصدیق نہیں${reversesSeq ? ` · الٹ #${reversesSeq}` : ""} · ${mode === "edit" ? "ترمیم" : "نیویگیشن"} قطار ${focus.r + 1}`
              : `${status === "draft" ? "Draft" : status === "queued" ? "Queued in local outbox · not posted yet" : `Posted${currentEntry ? ` #${currentEntry.seq}` : ""} · read-only`} · Local only · not server-confirmed${reversesSeq ? ` · reverses #${reversesSeq}` : ""} · ${mode === "edit" ? "Editing" : "Navigating"} row ${focus.r + 1}, ${COLS[focus.c]}`
            : rtl ? "صرف مقامی · آپ کے کھاتے اسی براؤزر میں رہتے ہیں" : "Local only · your books stay in this browser"}</p>
        </div>
        {section === "journal" && (<>
        <DatePicker aria-label={rtl ? "جرنل تاریخ" : "Journal date"} className="ms-auto" value={journalDate} onChange={(d) => { if (d) setJournalDate(d); }} isReadOnly={readOnly}>
          <Label className="text-xs text-ink-muted">{rtl ? "تاریخ" : "Date"}</Label>
          <div className="flex items-center gap-1 rounded-md border border-hairline bg-paper-raised px-2 py-1">
            <DateInput>{(s) => <DateSegment segment={s} className="px-0.5 tabular-nums focus:bg-accent-soft" />}</DateInput>
            <Button className="px-1 text-ink-muted" aria-label={rtl ? "کیلنڈر کھولیں" : "Open calendar"}>▾</Button>
          </div>
          <Popover className="rounded-lg border border-hairline bg-paper-raised p-3 shadow-lg">
            <Dialog>
              <Calendar>
                <header className="flex items-center justify-between pb-2">
                  <Button slot="previous" aria-label={rtl ? "پچھلا مہینہ" : "Previous month"}>‹</Button>
                  <Heading className="text-sm font-medium" />
                  <Button slot="next" aria-label={rtl ? "اگلا مہینہ" : "Next month"}>›</Button>
                </header>
                <CalendarGrid>{(d) => <CalendarCell date={d} className="size-8 rounded text-center text-sm leading-8 hover:bg-accent-soft data-[selected]:bg-accent data-[selected]:text-on-accent" />}</CalendarGrid>
              </Calendar>
            </Dialog>
          </Popover>
        </DatePicker>
        <span className="rounded-full border border-hairline px-2 py-0.5 text-xs">{lockDate ? (rtl ? `مدت ${formatDate(lockDate, locale)} تک بند` : `Period locked to ${formatDate(lockDate, locale)}`) : rtl ? "مدت: کھلی" : "Period: open"}</span>
        <label className="text-xs text-ink-muted">
          <AriaSelect hideLabelMobile label={rtl ? "کرنسی" : "Currency"} value={currency} onChange={(value) => { if (entries.length > 0 && value !== currency) { setAnnounce(rtl ? "پہلے اندراج کے بعد بنیادی کرنسی تبدیل نہیں ہو سکتی، ورنہ سارے کھاتے دوبارہ لیبل ہو جائیں گے۔" : "Base currency is locked after the first posting, otherwise every balance would be relabelled and rescaled."); return; } setCurrency(value as CurrencyCode); }} options={(["PKR", "AUD", "USD", "EUR", "GBP", "INR", "JPY", "KWD"] as CurrencyCode[]).map((c) => ({ value: c, label: c }))} />
        </label>
        <label className="text-xs text-ink-muted">
          <AriaSelect hideLabelMobile label={rtl ? "ٹیکس پیک" : "Tax pack"} value={country} onChange={setCountry} options={COUNTRY_PACKS.map((p) => ({ value: p.country, label: `${p.country} ${p.version}` }))} />
        </label>
        </>)}
      </div>

      {section === "dashboard" && (<WorkQueue entries={entries} documents={documents} bankLines={bankLines}
        pack={pack} currency={currency} locale={locale} chart={accounts}
        today={journalDate.toString()} />)}

      <p aria-live="polite" className="sr-only">{announce}</p>
      {section === "journal" && (<>
      <div className="mt-2 flex flex-wrap gap-2 text-sm sm:mt-4">
        <button disabled={readOnly} className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft"
          onClick={() => { dispatch({ type: "addLine", line: blank(), afterId: lines[focus.r]?.id }); focusCell(focus.r + 1, 0, true); }}>
          {rtl ? "لائن شامل کریں" : "Add line"} <kbd className="hidden text-xs text-ink-muted sm:inline">Alt+Enter</kbd>
        </button>
        <button disabled={readOnly} className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft"
          onClick={addTaxLines}>
          {rtl ? "ٹیکس لائنیں شامل کریں" : "Add tax lines"} <kbd className="hidden text-xs text-ink-muted sm:inline">Alt+T</kbd>
        </button>
        <button className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft" onClick={() => setHelp(true)}>
          {rtl ? "شارٹ کٹ" : "Shortcuts"} <kbd className="text-xs text-ink-muted">?</kbd>
        </button>
        <button disabled={readOnly} className="rounded-md bg-accent px-4 py-1 font-medium text-on-accent"
          onClick={post} title={problems.length ? problems.join("; ") : rtl ? "یہ جرنل پوسٹ کریں" : "Post this journal"}>
          {status === "queued" ? (rtl ? "قطار میں…" : "Queued…") : rtl ? "اندراج پوسٹ کریں" : "Post entry"}
        </button>
        <button className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft" onClick={newEntry}>{rtl ? "نیا اندراج" : "New entry"}</button>
        {status === "posted" && currentEntry && (
          <button className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft" onClick={() => reverseEntry(currentEntry)}>
            {rtl ? "الٹ" : "Reverse"} #{currentEntry.seq}
          </button>
        )}
        <details className="relative">
          <summary className="cursor-pointer list-none rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft">{rtl ? "مزید" : "More"}</summary>
          <div className="absolute start-0 z-20 sm:end-0 sm:start-auto mt-1 flex w-52 flex-col gap-1 rounded-lg border border-hairline bg-paper-raised p-2 shadow-lg">
            <p className="px-2 pt-1 text-[10px] font-semibold uppercase tracking-widest text-ink-muted">{rtl ? "بیک اپ" : "Backup"}</p>
            <button className="rounded px-2 py-1 text-start hover:bg-accent-soft" onClick={exportBackup}>{rtl ? "بیک اپ برآمد کریں" : "Export backup"}</button>
            <button className="rounded px-2 py-1 text-start hover:bg-accent-soft" onClick={() => void restoreSnapshot()}>{rtl ? "فی گھنٹہ اسنیپ شاٹ بحال کریں" : "Restore hourly snapshot"}</button>
            <label className="cursor-pointer rounded px-2 py-1 hover:bg-accent-soft">
              {rtl ? "بیک اپ درآمد کریں" : "Import backup"}
              <input type="file" accept="application/json" className="sr-only" aria-label={rtl ? "بیک اپ درآمد کریں" : "Import backup"}
                onChange={(e) => { const f = e.target.files?.[0]; if (f) importBackup(f); e.target.value = ""; }} />
            </label>
            <button className="rounded px-2 py-1 text-start hover:bg-accent-soft"
              onClick={() => {
                const closeLines = closingLines(entries, accounts, uuidv7);
                if (!closeLines.length) { setAnnounce("Nothing to close: no income or expense balances"); return; }
                void postEntry(entries, {
                  id: uuidv7(), idempotencyKey: `close-${Date.now()}`,
                  date: journalDate.toString(), lockDate, currency, lines: closeLines,
                }).then(({ entry }) => {
                  setEntries((prev) => [...prev, entry]);
                  setAnnounce(`Year-end close posted as entry #${entry.seq}. Lock the period to protect it.`); record(`Year-end close posted as entry #${entry.seq}`);
                }).catch((err: Error) => setAnnounce(err.message));
              }}>
              {rtl ? "سالانہ بندش" : "Year-end close"}
            </button>
            <button disabled={readOnly} className="rounded px-2 py-1 text-start hover:bg-accent-soft"
              onClick={() => {
                const name = lines.find((l) => l.description.trim())?.description.trim() || "Recurring journal";
                setTemplates((prev) => [...prev, {
                  id: uuidv7(), name,
                  lines: lines.filter((l) => l.account.trim() || l.amountMinor !== 0n)
                    .map((l) => ({ ...l, id: uuidv7() })),
                }]);
                setAnnounce(`Template saved: ${name}`);
              }}>
              {rtl ? "دہرایا جانے والا ٹیمپلیٹ محفوظ کریں" : "Save as recurring template"}
            </button>
            <label className="cursor-pointer rounded px-2 py-1 hover:bg-accent-soft">
              {rtl ? "فائل منسلک کریں" : "Attach file"}
              <input type="file" className="sr-only" aria-label={rtl ? "فائل منسلک کریں" : "Attach file"} disabled={readOnly}
                onChange={(e) => { const f = e.target.files?.[0]; if (f) attachFile(f); e.target.value = ""; }} />
            </label>
            <p className="px-2 pt-1 text-[10px] font-semibold uppercase tracking-widest text-ink-muted">{rtl ? "مدت" : "Period"}</p>
            <button disabled={!canManage(role)} className="rounded px-2 py-1 text-start hover:bg-accent-soft"
              onClick={() => { setLockDate(journalDate.toString()); setAnnounce(rtl ? `مدت ${formatDate(journalDate.toString(), locale)} تک بند` : `Period locked to ${formatDate(journalDate.toString(), locale)}`); }}>
              {rtl ? "مدت جرنل تاریخ تک بند کریں" : "Lock period to journal date"}
            </button>
            {lockDate && (
              <button disabled={!canManage(role)} className="rounded px-2 py-1 text-start hover:bg-accent-soft"
                onClick={() => { setLockDate(null); setAnnounce("Period unlocked"); }}>
                {rtl ? "مدت کھولیں" : "Unlock period"}
              </button>
            )}
            <ModuleLocksMenu canManageLocks={canManage(role)} rtl={rtl} locale={locale} journalDate={journalDate.toString()} moduleLocks={moduleLocks} setModuleLocks={setModuleLocks} setAnnounce={setAnnounce} />
            <button disabled={readOnly} className="rounded px-2 py-1 text-start hover:bg-accent-soft"
              onClick={() => { setErrors({}); dispatch({ type: "replaceAll", lines: twentyLines() }); focusCell(0, 0); }}>
              {rtl ? "20 لائن مثال جرنل لوڈ کریں" : "Load 20-line example journal"}
            </button>
          </div>
        </details>
        <span className="self-center text-xs text-ink-muted" aria-live="polite">
          {savedAt ? (rtl ? `مقامی محفوظ ${new Date(savedAt).toLocaleTimeString(locale)}` : `Saved locally ${new Date(savedAt).toLocaleTimeString(locale)}`) : rtl ? "مقامی خودکار محفوظ آن" : "Local autosave on"}
          {idbStatus === "saving" ? (rtl ? " · ڈیٹا بیس محفوظ ہو رہا ہے…" : " · database saving…") : idbStatus === "saved" ? (rtl ? " · ڈیٹا بیس محفوظ" : " · database saved") : idbStatus === "fallback" ? (rtl ? " · ڈیٹا بیس دستیاب نہیں، براؤزر نقل موجود" : " · database unavailable, browser copy stands") : ""}
        </span>
        <span className="ms-auto hidden self-center text-xs text-ink-muted lg:block">{rtl ? "تیر حرکت · لکھ کر ترمیم · Alt+B توازن · Alt+D نقل · Alt+C کھاتہ بنائیں · Alt+T ٹیکس لائنیں · قطاریں چسپاں کریں · F8 اگلی غلطی" : "Arrows move · type to edit · Alt+B balance · Alt+D duplicate · Alt+C create account · Alt+T tax lines · paste rows · F8 next error"}</span>
      </div>

      {entries.length > 0 && (!lastExportAt || Date.now() - Date.parse(lastExportAt) > 7 * 86400000) && (
        <p className="mt-3 rounded-md border border-warning px-3 py-1 text-sm text-warning">
          {rtl ? (lastExportAt ? "آخری بیک اپ برآمد ایک ہفتے سے زیادہ پہلے تھی۔" : "ابھی کوئی بیک اپ برآمد نہیں ہوا۔") : lastExportAt ? "Last backup export was over a week ago." : "No backup exported yet."}{" "}
          {rtl ? `کھاتے صرف اس براؤزر میں ہیں (${storageKb} KB)۔ مزید سے بیک اپ برآمد کریں۔` : `Books live only in this browser (${storageKb} KB). Export a backup from More.`}
        </p>
      )}

      {templates.length > 0 && (
        <div aria-label={rtl ? "دہرائے جانے والے ٹیمپلیٹ" : "Recurring templates"} className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-xs text-ink-muted">{rtl ? "ٹیمپلیٹ" : "Templates"}</span>
          {templates.map((t) => (
            <span key={t.id} className="flex items-center gap-1 rounded-md border border-hairline px-2 py-0.5">
              <button className="underline" disabled={readOnly} onClick={() => {
                dispatch({ type: "replaceAll", lines: [...t.lines.map((l) => ({ ...l, id: uuidv7() })), blank()] });
                setAnnounce(`Template loaded: ${t.name}`);
                focusCell(0, 0);
              }}>{t.name}</button>
              <button aria-label={`Delete template ${t.name}`} className="text-ink-muted hover:text-proof-bad"
                onClick={() => setTemplates((prev) => prev.filter((x) => x.id !== t.id))}>{rtl ? "ہٹائیں" : "Remove"}</button>
            </span>
          ))}
        </div>
      )}

      {attachments.length > 0 && (
        <ul aria-label={rtl ? "منسلکات" : "Attachments"} className="mt-3 flex flex-wrap gap-2 text-sm">
          {attachments.map((a) => (
            <li key={a.id} className="flex items-center gap-2 rounded-md border border-hairline px-2 py-1">
              <a href={a.dataUrl} download={a.name} className="underline">{a.name}</a>
              <span className="text-xs text-ink-muted">{Math.max(1, Math.round(a.size / 1024))} KB</span>
              {!readOnly && (
                <button aria-label={rtl ? `ہٹائیں ${a.name}` : `Remove ${a.name}`} className="text-ink-muted hover:text-proof-bad"
                  onClick={() => setAttachments((prev) => prev.filter((x) => x.id !== a.id))}>{rtl ? "ہٹائیں" : "Remove"}</button>
              )}
            </li>
          ))}
        </ul>
      )}

      {status === "draft" && backdateWarning(entries, journalDate.toString()) && (
        <p className="mt-3 rounded-md border border-warning px-3 py-1 text-sm text-warning">
          {backdateWarning(entries, journalDate.toString())}. Posting is allowed; the entry will sit before later journals.
        </p>
      )}
      {status === "draft" && lockDate && journalDate.toString() <= lockDate && (
        <p className="mt-3 rounded-md border border-proof-bad px-3 py-1 text-sm text-proof-bad">
          {rtl ? `مدت ${formatDate(lockDate, locale)} تک بند ہے۔ یہ جرنل ${formatDate(journalDate.toString(), locale)} پر پوسٹ نہیں ہو سکتا۔` : `Period locked to ${formatDate(lockDate, locale)}. This journal cannot post on ${formatDate(journalDate.toString(), locale)}.`}
        </p>
      )}

      {(issues.length > 0 || Object.keys(errors).length > 0) && (
        <div role="alert" className="mt-3 rounded-lg border border-warning/50 bg-paper-raised px-4 py-2 text-sm">
          {[...Object.values(errors), ...issues.map((i) => i.message)].slice(0, 4).map((msg, i) => (
            <p key={i} className="text-proof-bad">{msg}</p>
          ))}
          <button className="mt-1 text-xs underline" onClick={jumpToError}>Jump to error (F8)</button>
        </div>
      )}

      <div ref={gridRef} role="grid" aria-label={t(locale, "journalLines")} aria-rowcount={lines.length}
        className="journal-grid relative mt-4 overflow-x-auto rounded-lg border border-hairline bg-paper-raised"
        onKeyDown={onGridKeyDown}
        onPaste={(e) => {
          if (readOnly) return;
          const text = e.clipboardData.getData("text/plain");
          if (!text.includes("\t") && !text.includes("\n")) return;
          e.preventDefault();
          setPasteConfirmErrors(false); setPastePreview(parsePaste(text, currency));
        }}>
        <>
          {status === "posted" && currentEntry && (
            <div key={`stamp-${currentEntry.seq}`} aria-hidden
              className="stamp-anim pointer-events-none absolute end-64 top-8 z-10 rounded border-2 border-proof-ok px-3 py-1 font-mono text-sm font-bold uppercase tracking-widest text-proof-ok">
              Posted #{currentEntry.seq}
            </div>
          )}
          {status === "queued" && (
            <div key="queued" aria-hidden
              className="stamp-anim pointer-events-none absolute end-64 top-8 z-10 rounded border-2 border-warning px-3 py-1 font-mono text-sm font-bold uppercase tracking-widest text-warning">
              Queued
            </div>
          )}
        </>
        <div role="row" className="journal-head grid min-w-[38rem] grid-cols-[1.4fr_1.6fr_0.7fr_1fr_1fr_4.5rem] items-center gap-2 bg-paper-sunken px-3 text-xs font-medium text-ink-muted" style={{ height: "var(--row-height)" }}>
          {COLS.map((c) => <span key={c} role="columnheader" className={c === "Debit" || c === "Credit" ? "text-end" : ""}>{t(locale, c.toLowerCase() as MessageKey)}</span>)}
          <span role="columnheader" aria-label={rtl ? "قطار اعمال" : "Row actions"} />
        </div>
        {lines.map((line, r) => (
          <div key={line.id} role="row" aria-rowindex={r + 1}
            className="journal-row grid min-w-[38rem] grid-cols-[1.4fr_1.6fr_0.7fr_1fr_1fr_4.5rem] items-center gap-2 border-t border-hairline px-3"
            style={{ minHeight: "var(--row-height)" }}>
            {([0, 1, 2, 3, 4] as Col[]).map((c) => {
              const isFocus = focus.r === r && focus.c === c;
              const editing = isFocus && mode === "edit";
              return (
                <div key={c} role="gridcell" data-cell={`${r}-${c}`} data-label={t(locale, COLS[c].toLowerCase() as MessageKey)}
                  aria-label={`${t(locale, "row")} ${r + 1} ${t(locale, COLS[c].toLowerCase() as MessageKey)}${cellText(line, c) ? `: ${cellText(line, c)}` : ""}`}
                  tabIndex={isFocus ? 0 : -1}
                  onFocus={() => { if (mode === "nav") setFocus({ r, c }); }}
                  onClick={() => {
                    focusCell(r, c);
                    if (!readOnly && matchMedia("(pointer: coarse)").matches) {
                      setEditText(cellText(line, c)); setMode("edit");
                    }
                  }}
                  onDoubleClick={() => { setFocus({ r, c }); setEditText(cellText(line, c)); setMode("edit"); }}
                  className={`relative min-w-0 rounded px-1 text-sm outline-none ${c >= 3 ? "money" : ""} ${isFocus && mode === "nav" ? "shadow-[inset_0_0_0_2px_var(--accent)]" : ""}`}>
                  {editing ? (
                    <>
                      <input data-edit-input aria-label={`${t(locale, "edit")} ${t(locale, COLS[c].toLowerCase() as MessageKey)}`} value={editText}
                        inputMode={c >= 3 ? "decimal" : c === 2 ? "text" : undefined}
                        autoCapitalize={c === 2 ? "characters" : undefined}
                        autoComplete="off" enterKeyHint="next"
                        onFocus={(e) => { const n = e.currentTarget.value.length; e.currentTarget.setSelectionRange(n, n); }}
                        onChange={(e) => { setEditText(e.target.value); setHighlight(-1); }}
                        onBlur={(e) => { if (gridRef.current?.contains(e.relatedTarget as Node)) return; if (commit()) setMode("nav"); }}
                        className={`w-full bg-paper px-1 outline-none shadow-[inset_0_0_0_2px_var(--accent)] ${c >= 3 ? "money" : ""}`} />
                      {c === 0 && suggestions.length > 0 && (
                        <ul role="listbox" aria-label="Account suggestions"
                          className="absolute start-0 top-full z-20 mt-1 w-[min(18rem,calc(100vw-3rem))] rounded-lg border border-hairline bg-paper-raised p-1 shadow-lg">
                          {suggestions.map((a, i) => (
                            <li key={accountLabel(a)} role="option" aria-selected={i === highlight}
                              className={`cursor-pointer rounded px-2 py-2 text-sm ${i === highlight ? "bg-accent-soft" : ""}`}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                dispatch({ type: "setAccount", id: line.id, account: accountLabel(a) });
                                setRecent((rec) => [accountLabel(a), ...rec.filter((x) => x !== accountLabel(a))].slice(0, 10));
                                focusCell(r, 1);
                              }}>
                              <span dir="ltr" style={{ unicodeBidi: "isolate" }}>{a.code}</span> {a.name}
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  ) : c === 0 && line.account ? (
                    <span className="block truncate">
                      <span dir="ltr" style={{ unicodeBidi: "isolate" }}>{line.account.split(" ")[0]}</span>
                      {" "}{line.account.split(" ").slice(1).join(" ")}
                    </span>
                  ) : (
                    <span className="block truncate">{cellText(line, c) || " "}</span>
                  )}
                </div>
              );
            })}
            <span role="gridcell"><button aria-label={`${t(locale, "deleteRow")} ${r + 1}`} tabIndex={-1}
              className="text-ink-muted hover:text-proof-bad"
              onClick={() => { dispatch({ type: "removeLine", id: line.id }); focusCell(Math.min(r, lines.length - 2), focus.c); }}>
              {rtl ? "ہٹائیں" : "Remove"}
            </button></span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-ink-muted">{rtl ? <>اظہار جیسے <code className="font-mono">120*1.1</code> بالکل درست پڑھے جاتے ہیں۔ اضافی درستگی نشان زد ہوتی ہے، کبھی گول نہیں۔ Enter کبھی خاموشی سے پہلی کھاتہ تجویز نہیں چنتا۔</> : <>Expressions like <code className="font-mono">120*1.1</code> parse exactly. Excess precision is flagged, never rounded. Enter never silently picks the first account suggestion.</>}</p>

      <ProofBar totals={totals} currency={currency} locale={locale} valid={valid}
        statusLabel={t(locale, status === "draft" ? "draftLocal" : status === "queued" ? "queued" : "postedLocal")} />
      </>)}
      {section === "journal" && (
      <PostedEntries entries={entries} currency={currency} locale={locale}
        chainResult={chainResult} setChainResult={setChainResult} onReverse={reverseEntry} />
      )}
      {pastePreview && (
        <PasteDialog preview={pastePreview} startRow={focus.r} currency={currency} locale={locale}
          confirmErrors={pasteConfirmErrors}
          onCancel={() => setPastePreview(null)}
          onApply={() => {
            if (pastePreview.errorCount > 0 && !pasteConfirmErrors) { setPasteConfirmErrors(true); return; }
            dispatch({ type: "replaceAll", lines: applyPaste(lines, focus.r, pastePreview, uuidv7) });
            setAnnounce(`Pasted ${pastePreview.rows.length} rows`);
            setPastePreview(null);
            focusCell(focus.r, 0);
          }} />
      )}
      <ScreenPanels ctx={{ section, entries, accounts, draftLines: state.lines, currency, locale, documents, pack, journalDate, bankLines, bankRules, items, activity, assets, budgets, projects, role, companyState, contacts, contactDetails, setContactDetails, recurringInvoices, dispatch, focusCell, setAnnounce, record, setEntries, setDocuments, setContacts, setAccounts, setBankLines, setBankRules, setItems, setAssets, setBudgets, setProjects, setRecurringInvoices, setRole, setStatus, setDraftId, setReversesSeq, setJournalDate, lockDate, setLockDate, moduleLocks, createDocument, postDocument, payDocument, exportEncryptedBooks, importEncryptedBooks, pushEncryptedRelay, pullEncryptedRelay, applySyncCommands: makeApplySyncCommands(entries, setEntries, lockDate, record), AssetsPanel, BankPanel, BudgetsPanel, ProjectsPanel, RolesPanel, WorkflowPanel, SetupToolsPanel, SyncPanel, AuditExportPanel, BankRulesPanel, FxRevaluationPanel, CashflowPanel, ImportJournalPanel, CompaniesPanel, RemindersPanel, TimesheetPanel, LoanPanel, ReportPackPanel, RecurringPanel, PaymentLinkPanel, StatementPanel, ChartImportPanel, DemoSeedPanel, ExpenseClaimsPanel, MileagePanel, ReceivingPanel, PriceListPanel, BarcodeSearchPanel, PayslipPanel, LeavePanel, SuperPanel, TaxWorksheetPanel, UblPanel, PeppolPanel, SaftPanel, ReceiptPanel, CategorisePanel, ContactsChart, Documents, InventoryPanel, OpeningBalances, PayrollPanel, Reports, TrialBalance }} />
      {help && <HelpDialog onClose={() => setHelp(false)} />}
    </section>
  );
}
