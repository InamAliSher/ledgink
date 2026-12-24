// SPDX-License-Identifier: Apache-2.0
import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import {
  Button, Calendar, CalendarCell, CalendarGrid, DateInput, DatePicker,
  DateSegment, Dialog, Heading, Label, Popover,
} from "react-aria-components";
import { formatMoney, parseMoney, proofTotals, type CurrencyCode } from "../../core/money";
import { initialJournal, journalReducer, validateLines, type JournalLine } from "../../core/journal";
import { accountLabel, rankAccounts, SEED_ACCOUNTS, type Account } from "../../core/accounts";
import { uuidv7 } from "../../core/id";
import {
  backdateWarning, MAX_ATTACHMENT_BYTES, postEntry, postingProblems, reversalLines, type Attachment,
  type EntryStatus, type PostedEntry,
} from "../../core/ledger";
import { COUNTRY_PACKS, computeTaxLines, packFor } from "../../core/tax";
import { applyPaste, parsePaste, type PastePreview } from "../../core/paste";
import { deserializeState, serializeState } from "../../core/storage";
import { idbLoad, idbSave } from "../../core/idb";
import { getLocalTimeZone, parseDate, today, type CalendarDate } from "@internationalized/date";
type PanelsModule = typeof import("./panels");
import { matchBankLines, parseBankCsv, type BankLine } from "../../core/bank";
import { parseBankStatement } from "../../core/bank-formats";
import { closingLines } from "../../core/reports";
import { stockAdjustmentLines, stockCountDelta, type InventoryItem } from "../../core/inventory";
import { parsePayrollCsv, payrollLines } from "../../core/payroll";
import { depreciationLines, type FixedAsset } from "../../core/assets";
import type { Budget } from "../../core/budgets";
import { canPost, type Role } from "../../core/roles";
import type { BankRule } from "../../core/bank-rules";
import { revaluationLines } from "../../core/fx-revaluation";
import { parseJournalCsv } from "../../core/import-journal";
import { parseTimesheet, timesheetAmountMinor } from "../../core/timesheet";
import { loanPaymentLines } from "../../core/loan";
import { advance, dueRecurring, type RecurringInvoice } from "../../core/recurring";
import { parseChartCsv } from "../../core/chart-import";
import { DEMO_CONTACTS, DEMO_ENTRIES, DEMO_ITEMS } from "../../core/demo-seed";
import { expenseClaimLines, reimbursementLines } from "../../core/expenses";
import { mileageAmountMinor, mileageLines } from "../../core/mileage";
import { receivingLines } from "../../core/receiving";
import { makePayslip } from "../../core/payslip";
import { superGuarantee, superLines } from "../../core/super";
import { fxPaymentLines } from "../../core/fx";
import { acquisitionLines } from "../../core/assets";
import { idbKeyFor, loadCompanies, storageKeyFor } from "../../core/companies";
import {
  convertDocument, docBalance, docPostingLines, nextDocNumber, paymentLines,
  type DocKind, type Document,
} from "../../core/documents";
import { blank, COLS, seed, twentyLines, type Col } from "./fixtures";
import { t, type Locale, type MessageKey } from "../../i18n/catalog";

export function JournalScreen({ locale, section = "journal" }: { locale: Locale; section?: string }) {
  const [panelsModule, setPanelsModule] = useState<PanelsModule | null>(null);
  useEffect(() => {
    let live = true;
    void import("./panels").then((mod) => { if (live) setPanelsModule(mod); });
    return () => { live = false; };
  }, []);
  const EmptyPanel = () => null;
  const AssetsPanel = panelsModule?.AssetsPanel ?? EmptyPanel;
  const BankPanel = panelsModule?.BankPanel ?? EmptyPanel;
  const BudgetsPanel = panelsModule?.BudgetsPanel ?? EmptyPanel;
  const ProjectsPanel = panelsModule?.ProjectsPanel ?? EmptyPanel;
  const RolesPanel = panelsModule?.RolesPanel ?? EmptyPanel;
  const WorkflowPanel = panelsModule?.WorkflowPanel ?? EmptyPanel;
  const AuditExportPanel = panelsModule?.AuditExportPanel ?? EmptyPanel;
  const BankRulesPanel = panelsModule?.BankRulesPanel ?? EmptyPanel;
  const FxRevaluationPanel = panelsModule?.FxRevaluationPanel ?? EmptyPanel;
  const CashflowPanel = panelsModule?.CashflowPanel ?? EmptyPanel;
  const ImportJournalPanel = panelsModule?.ImportJournalPanel ?? EmptyPanel;
  const CompaniesPanel = panelsModule?.CompaniesPanel ?? EmptyPanel;
  const RemindersPanel = panelsModule?.RemindersPanel ?? EmptyPanel;
  const TimesheetPanel = panelsModule?.TimesheetPanel ?? EmptyPanel;
  const LoanPanel = panelsModule?.LoanPanel ?? EmptyPanel;
  const ReportPackPanel = panelsModule?.ReportPackPanel ?? EmptyPanel;
  const RecurringPanel = panelsModule?.RecurringPanel ?? EmptyPanel;
  const PaymentLinkPanel = panelsModule?.PaymentLinkPanel ?? EmptyPanel;
  const StatementPanel = panelsModule?.StatementPanel ?? EmptyPanel;
  const ChartImportPanel = panelsModule?.ChartImportPanel ?? EmptyPanel;
  const DemoSeedPanel = panelsModule?.DemoSeedPanel ?? EmptyPanel;
  const ExpenseClaimsPanel = panelsModule?.ExpenseClaimsPanel ?? EmptyPanel;
  const MileagePanel = panelsModule?.MileagePanel ?? EmptyPanel;
  const ReceivingPanel = panelsModule?.ReceivingPanel ?? EmptyPanel;
  const PriceListPanel = panelsModule?.PriceListPanel ?? EmptyPanel;
  const BarcodeSearchPanel = panelsModule?.BarcodeSearchPanel ?? EmptyPanel;
  const PayslipPanel = panelsModule?.PayslipPanel ?? EmptyPanel;
  const LeavePanel = panelsModule?.LeavePanel ?? EmptyPanel;
  const SuperPanel = panelsModule?.SuperPanel ?? EmptyPanel;
  const TaxWorksheetPanel = panelsModule?.TaxWorksheetPanel ?? EmptyPanel;
  const UblPanel = panelsModule?.UblPanel ?? EmptyPanel;
  const PeppolPanel = panelsModule?.PeppolPanel ?? EmptyPanel;
  const SaftPanel = panelsModule?.SaftPanel ?? EmptyPanel;
  const ReceiptPanel = panelsModule?.ReceiptPanel ?? EmptyPanel;
  const CategorisePanel = panelsModule?.CategorisePanel ?? EmptyPanel;
  const ContactsChart = panelsModule?.ContactsChart ?? EmptyPanel;
  const Documents = panelsModule?.Documents ?? EmptyPanel;
  const InventoryPanel = panelsModule?.InventoryPanel ?? EmptyPanel;
  const OpeningBalances = panelsModule?.OpeningBalances ?? EmptyPanel;
  const PayrollPanel = panelsModule?.PayrollPanel ?? EmptyPanel;
  const WorkQueue = panelsModule?.WorkQueue ?? EmptyPanel;
  const HelpDialog = panelsModule?.HelpDialog ?? EmptyPanel;
  const PasteDialog = panelsModule?.PasteDialog ?? EmptyPanel;
  const PostedEntries = panelsModule?.PostedEntries ?? EmptyPanel;
  const ProofBar = panelsModule?.ProofBar ?? EmptyPanel;
  const Reports = panelsModule?.Reports ?? EmptyPanel;
  const TrialBalance = panelsModule?.TrialBalance ?? EmptyPanel;
  const rtl = locale === "ur-PK";
  const [companyState] = useState(loadCompanies);
  const storageKey = storageKeyFor(companyState.active);
  const [saved] = useState(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? deserializeState(raw) : null;
    } catch { return null; }
  });
  const [state, dispatch] = useReducer(journalReducer, undefined,
    () => initialJournal(saved?.lines.length ? saved.lines : seed));
  const [accounts, setAccounts] = useState<Account[]>(saved?.accounts.length ? saved.accounts : SEED_ACCOUNTS);
  const [recent, setRecent] = useState<string[]>(saved?.recent ?? []);
  const [savedAt, setSavedAt] = useState(saved?.savedAt ?? "");
  const [lastExportAt, setLastExportAt] = useState(() => {
    try { return localStorage.getItem("ledgink.lastExport") ?? ""; } catch { return ""; }
  });
  const [storageKb, setStorageKb] = useState(0);
  const [currency, setCurrency] = useState<CurrencyCode>(
    (saved?.currency as CurrencyCode) || "PKR");
  const [journalDate, setJournalDate] = useState<CalendarDate>(() => {
    try { return saved?.date ? parseDate(saved.date) : today(getLocalTimeZone()); }
    catch { return today(getLocalTimeZone()); }
  });
  const [focus, setFocus] = useState<{ r: number; c: Col }>({ r: 0, c: 0 });
  const [mode, setModeState] = useState<"nav" | "edit">("nav");
  // Synchronous mirror: a second keystroke can arrive before React renders
  // EDIT mode, and it must append, never restart the edit and drop char one.
  const modeRef = useRef<"nav" | "edit">("nav");
  const setMode = (m: "nav" | "edit") => { modeRef.current = m; setModeState(m); };
  const [editText, setEditTextState] = useState("");
  const editTextRef = useRef("");
  const editStartedAt = useRef(0);
  const setEditText = (t: string) => { editTextRef.current = t; setEditTextState(t); };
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
  const [attachments, setAttachments] = useState<Attachment[]>(saved?.attachments ?? []);
  const [documents, setDocuments] = useState<Document[]>(saved?.documents ?? []);
  const [contacts, setContacts] = useState<string[]>(saved?.contacts ?? []);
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
  const record = (text: string) =>
    setActivity((prev) => [...prev.slice(-199), { at: new Date().toISOString(), text }]);
  const [pastePreview, setPastePreview] = useState<PastePreview | null>(null);
  const [pasteConfirmErrors, setPasteConfirmErrors] = useState(false);
  const pack = packFor(country);

  useEffect(() => {
    setBankLines((prev) => {
      const next = matchBankLines(prev, entries, "1010 Bank — Main");
      return next.some((l, i) => l.matchedEntrySeq !== prev[i]?.matchedEntrySeq) ? next : prev;
    });
  }, [entries]);

  useEffect(() => {
    let cancelled = false;
    void idbLoad(idbKeyFor(companyState.active)).then((json) => {
      if (cancelled || !json) return;
      const restored = deserializeState(json);
      if (!restored) return;
      const localAt = saved?.savedAt ?? "";
      if (restored.savedAt <= localAt) return;
      setAccounts(restored.accounts.length ? restored.accounts : SEED_ACCOUNTS);
      setRecent(restored.recent);
      setCountry(restored.country);
      setLockDate(restored.lockDate);
      setAttachments(restored.attachments);
      setDocuments(restored.documents);
      setContacts(restored.contacts);
      setBankLines(restored.bankLines);
      setTemplates(restored.templates);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setTemplates(restored.templates);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setBankLines(restored.bankLines);
      setTemplates(restored.templates);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setTemplates(restored.templates);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setDocuments(restored.documents);
      setContacts(restored.contacts);
      setBankLines(restored.bankLines);
      setTemplates(restored.templates);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setTemplates(restored.templates);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setBankLines(restored.bankLines);
      setTemplates(restored.templates);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setTemplates(restored.templates);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setCurrency((restored.currency as CurrencyCode) || "PKR");
      try { if (restored.date) setJournalDate(parseDate(restored.date)); } catch { /* keep */ }
      setEntries(restored.entries);
      setStatus(restored.status);
      setDraftId(restored.draftId || uuidv7());
      setReversesSeq(restored.reversesSeq);
      dispatch({ type: "replaceAll", lines: restored.lines.length ? restored.lines : [blank(), blank()] });
      setAnnounce("Restored from local database");
    }).catch(() => { /* IndexedDB unavailable: localStorage stands */ });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Autosave: every change lands in local storage, debounced. Queued
  // restores as draft, never as posted.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const json = serializeState({
          lines: state.lines, entries, accounts, recent, country, currency,
          date: journalDate.toString(), lockDate, attachments, documents, contacts, bankLines, templates, activity, items, assets, budgets, projects, role, bankRules, recurringInvoices, status, draftId, reversesSeq,
        });
        localStorage.setItem(storageKey, json);
        void idbSave(json, idbKeyFor(companyState.active)).catch(() => { /* localStorage copy stands */ });
        setStorageKb(Math.round(json.length / 1024));
        setSavedAt(new Date().toISOString());
      } catch { /* storage full or blocked: draft stays in memory */ }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [state.lines, entries, accounts, recent, country, currency, journalDate, lockDate, attachments, documents, contacts, bankLines, templates, activity, items, assets, budgets, projects, role, bankRules, recurringInvoices, status, draftId, reversesSeq]);

  const exportBackup = () => {
    const json = serializeState({
      lines: state.lines, entries, accounts, recent, country, currency,
      date: journalDate.toString(), lockDate, attachments, documents, contacts, bankLines, templates, activity, items, assets, budgets, projects, role, bankRules, recurringInvoices, status, draftId, reversesSeq,
    });
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `ledgink-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    try {
      const now = new Date().toISOString();
      localStorage.setItem("ledgink.lastExport", now);
      setLastExportAt(now);
    } catch { /* ignore */ }
    setAnnounce("Backup exported");
  };

  const importBackup = (file: File) => {
    void file.text().then((text) => {
      const restored = deserializeState(text);
      if (!restored) { setAnnounce("That file is not a Ledgink backup"); return; }
      setAccounts(restored.accounts.length ? restored.accounts : SEED_ACCOUNTS);
      setRecent(restored.recent);
      setCountry(restored.country);
      setLockDate(restored.lockDate);
      setAttachments(restored.attachments);
      setDocuments(restored.documents);
      setContacts(restored.contacts);
      setBankLines(restored.bankLines);
      setTemplates(restored.templates);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setTemplates(restored.templates);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setBankLines(restored.bankLines);
      setTemplates(restored.templates);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setTemplates(restored.templates);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setDocuments(restored.documents);
      setContacts(restored.contacts);
      setBankLines(restored.bankLines);
      setTemplates(restored.templates);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setTemplates(restored.templates);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setBankLines(restored.bankLines);
      setTemplates(restored.templates);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setTemplates(restored.templates);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setActivity(restored.activity);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setItems(restored.items);
      setAssets(restored.assets);
      setAssets(restored.assets);
      setCurrency((restored.currency as CurrencyCode) || "PKR");
      try { if (restored.date) setJournalDate(parseDate(restored.date)); } catch { /* keep */ }
      setEntries(restored.entries);
      setStatus(restored.status);
      setDraftId(restored.draftId || uuidv7());
      setReversesSeq(restored.reversesSeq);
      dispatch({ type: "replaceAll", lines: restored.lines.length ? restored.lines : [blank(), blank()] });
      setAnnounce(`Backup imported: ${restored.entries.length} posted entries`);
    });
  };
  const readOnly = status !== "draft";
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

  const attachFile = (file: File) => {
    if (file.size > MAX_ATTACHMENT_BYTES) {
      setAnnounce(`Attachment too large: ${file.name} is over 1.5 MB local limit`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAttachments((prev) => [...prev, {
        id: uuidv7(), name: file.name, mime: file.type, size: file.size,
        dataUrl: String(reader.result),
      }]);
      setAnnounce(`Attached ${file.name}`);
    };
    reader.readAsDataURL(file);
  };

  const createDocument = (kind: DocKind, contact: string,
    rawLines: { description: string; amount: string; taxCode: string }[],
    docCurrency: string, rate: string) => {
    if (!contact.trim()) { setAnnounce("Contact is required"); return; }
    const parsedLines = rawLines
      .filter((l) => l.amount.trim())
      .map((l) => ({ ...l, parsed: parseMoney(l.amount, currency) }));
    if (!parsedLines.length || parsedLines.some((l) => !l.parsed.ok || l.parsed.amountMinor <= 0n)) {
      setAnnounce("Enter a positive net amount on every line");
      return;
    }
    const due = journalDate.add({ days: 30 }).toString();
    const doc: Document = {
      id: uuidv7(), number: nextDocNumber(documents, kind), kind,
      contact: contact.trim(), date: journalDate.toString(), dueDate: due,
      lines: parsedLines.map((l) => ({
        description: l.description.trim() || (kind === "invoice" ? "Services" : "Expense"),
        account: kind === "invoice" || kind === "quote" ? "4000 Sales" : "5000 Rent",
        amountMinor: l.parsed.ok ? l.parsed.amountMinor : 0n,
        taxCode: l.taxCode || undefined,
      })),
      status: "draft", paidMinor: 0n, entrySeq: null,
      currency: docCurrency.trim() || undefined,
      rate: rate.trim() || undefined,
    };
    setDocuments((prev) => [...prev, doc]);
    setContacts((prev) => prev.includes(doc.contact) ? prev : [...prev, doc.contact]);
    setAnnounce(`${doc.number} created as draft`);
  };

  const postDocument = (doc: Document) => {
    void postEntry(entries, {
      id: uuidv7(), idempotencyKey: `doc-${doc.id}`, date: doc.date, lockDate,
      currency, lines: docPostingLines(doc, pack, uuidv7),
    }).then(({ entry }) => {
      setEntries((prev) => prev.some((e) => e.seq === entry.seq) ? prev : [...prev, entry]);
      setDocuments((prev) => prev.map((d) => d.id === doc.id
        ? { ...d, status: "posted" as const, entrySeq: entry.seq } : d));
      setAnnounce(`${doc.number} posted as entry #${entry.seq}`); record(`${doc.number} posted as entry #${entry.seq}`);
    }).catch((err: Error) => setAnnounce(err.message));
  };

  const payDocument = (doc: Document, amountText: string, payRate = "") => {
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
      date: journalDate.toString(), lockDate, currency,
      lines: doc.currency && doc.rate && payRate.trim()
        ? fxPaymentLines(doc.kind, doc.number, amount, doc.rate, payRate.trim(), uuidv7)
        : paymentLines(doc, amount, "1010 Bank — Main", uuidv7),
    }).then(({ entry }) => {
      setEntries((prev) => prev.some((e) => e.seq === entry.seq) ? prev : [...prev, entry]);
      setDocuments((prev) => prev.map((d) => d.id === doc.id
        ? { ...d, paidMinor: d.paidMinor + amount,
            status: d.paidMinor + amount >= docBalance(d, pack) + d.paidMinor ? "paid" as const : "part-paid" as const } : d));
      setAnnounce(amount === balance ? `${doc.number} paid in full, entry #${entry.seq}` : `${doc.number} part payment recorded, entry #${entry.seq}`);
    }).catch((err: Error) => setAnnounce(err.message));
  };

  const post = () => {
    if (!canPost(role)) { setAnnounce("Viewer role is read-only. Switch role to post."); return; }
    if (readOnly) return;
    if (problems.length) { setAnnounce(`Cannot post: ${problems[0]}`); return; }
    setStatus("queued");
    setAnnounce("Queued in the local outbox. Not posted yet.");
    // Honest queued state: the entry sits in the outbox, then the local
    // ledger accepts it. No server exists yet and the UI says so.
    window.setTimeout(() => {
      void postEntry(entries, {
        id: draftId, idempotencyKey: draftId, date: journalDate.toString(), lockDate, attachments, currency, lines, reversesSeq,
      }).then(({ entry }) => {
        setEntries((prev) => (prev.some((e) => e.idempotencyKey === entry.idempotencyKey) ? prev : [...prev, entry]));
        setStatus("posted");
        setAnnounce(`Posted as entry ${entry.seq}. Hash ${entry.hash.slice(0, 12)}`);
      }).catch((err: Error) => {
        setStatus("draft");
        setAnnounce(`Posting failed: ${err.message}`);
      });
    }, 650);
  };

  const newEntry = () => {
    setErrors({});
    setReversesSeq(null);
    setDraftId(uuidv7());
    setStatus("draft");
    dispatch({ type: "replaceAll", lines: [blank(), blank()] });
    setAttachments([]);
    focusCell(0, 0);
  };

  const reverseEntry = (entry: PostedEntry) => {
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
  // Keep DOM focus glued to the logical focus after every render, so rapid
  // key repeat and newly added rows never lose the caret.
  useEffect(() => {
    if (modeRef.current === "nav") {
      const el = gridRef.current?.querySelector<HTMLElement>(`[data-cell="${focus.r}-${focus.c}"]`);
      if (el && document.activeElement !== el && gridRef.current?.contains(document.activeElement)) el.focus();
    }
  }, [focus, mode, lines.length]);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    if (readOnly) { setAnnounce("Posted entries are read-only. Reverse to correct."); return; }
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
      if (e.key.length === 1 || e.code === "Enter" || e.code === "Delete") setAnnounce("Posted entries are read-only. Reverse to correct.");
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
      else if (e.code === "Tab") { e.preventDefault(); if (commit()) moveAfterCommit(0, e.shiftKey ? -1 : 1); }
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
      case "Tab": e.preventDefault(); moveAfterCommit(0, e.shiftKey ? -1 : 1); break;
      case "Enter": case "F2": e.preventDefault(); startEdit(); break;
      case "Slash":
        if (e.shiftKey) { e.preventDefault(); setHelp(true); }
        break;
      case "Delete": case "Backspace":
        e.preventDefault();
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
    <section aria-label={t(locale, "journalEntry")} className={`app-screen screen-${section} mx-auto max-w-6xl p-3 sm:p-6`}>
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{section === "journal" ? t(locale, "journalEntry") : section.charAt(0).toUpperCase() + section.slice(1)}</h1>
          <p className="text-sm text-ink-muted">{section === "journal"
            ? `${status === "draft" ? "Draft" : status === "queued" ? "Queued in local outbox · not posted yet" : `Posted${currentEntry ? ` #${currentEntry.seq}` : ""} · read-only`} · Local only · not server-confirmed${reversesSeq ? ` · reverses #${reversesSeq}` : ""} · ${mode === "edit" ? "Editing" : "Navigating"} row ${focus.r + 1}, ${COLS[focus.c]}`
            : "Local only · your books stay in this browser"}</p>
        </div>
        <DatePicker aria-label="Journal date" className="ms-auto" value={journalDate} onChange={(d) => { if (d) setJournalDate(d); }} isReadOnly={readOnly}>
          <Label className="text-xs text-ink-muted">Date</Label>
          <div className="flex items-center gap-1 rounded-md border border-hairline bg-paper-raised px-2 py-1">
            <DateInput>{(s) => <DateSegment segment={s} className="px-0.5 tabular-nums outline-none focus:bg-accent-soft" />}</DateInput>
            <Button className="px-1 text-ink-muted" aria-label="Open calendar">▾</Button>
          </div>
          <Popover className="rounded-lg border border-hairline bg-paper-raised p-3 shadow-lg">
            <Dialog>
              <Calendar>
                <header className="flex items-center justify-between pb-2">
                  <Button slot="previous" aria-label="Previous month">‹</Button>
                  <Heading className="text-sm font-medium" />
                  <Button slot="next" aria-label="Next month">›</Button>
                </header>
                <CalendarGrid>{(d) => <CalendarCell date={d} className="size-8 rounded text-center text-sm leading-8 hover:bg-accent-soft data-[selected]:bg-accent data-[selected]:text-on-accent" />}</CalendarGrid>
              </Calendar>
            </Dialog>
          </Popover>
        </DatePicker>
        <span className="rounded-full border border-hairline px-2 py-0.5 text-xs">{lockDate ? `Period locked to ${lockDate}` : "Period: open"}</span>
        <label className="text-xs text-ink-muted">Currency
          <select aria-label="Currency" value={currency} disabled={readOnly}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            className="ms-1 rounded-md border border-hairline bg-paper-raised px-1 py-0.5 text-xs">
            {(["PKR", "AUD", "USD", "EUR", "GBP", "INR", "JPY", "KWD"] as CurrencyCode[]).map((c) =>
              <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="text-xs text-ink-muted">Tax pack
          <select aria-label="Country tax pack" value={country} onChange={(e) => setCountry(e.target.value)}
            className="ms-1 rounded-md border border-hairline bg-paper-raised px-1 py-0.5 text-xs">
            {COUNTRY_PACKS.map((p) => <option key={p.country} value={p.country}>{p.country} {p.version}</option>)}
          </select>
        </label>
      </div>

      {section === "dashboard" && (<WorkQueue entries={entries} documents={documents} bankLines={bankLines}
        pack={pack} currency={currency} locale={locale} chart={accounts}
        today={journalDate.toString()} />)}

      <p aria-live="polite" className="sr-only">{announce}</p>
      {section === "journal" && (<>
      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <button disabled={readOnly} className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft disabled:opacity-40"
          onClick={() => { dispatch({ type: "addLine", line: blank(), afterId: lines[focus.r]?.id }); focusCell(focus.r + 1, 0, true); }}>
          Add line <kbd className="text-xs text-ink-muted">Alt+Enter</kbd>
        </button>
        <button disabled={readOnly} className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft disabled:opacity-40"
          onClick={addTaxLines}>
          Add tax lines <kbd className="text-xs text-ink-muted">Alt+T</kbd>
        </button>
        <button className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft" onClick={() => setHelp(true)}>
          Shortcuts <kbd className="text-xs text-ink-muted">?</kbd>
        </button>
        <button disabled={readOnly} className="rounded-md bg-accent px-4 py-1 font-medium text-on-accent disabled:opacity-40"
          onClick={post} title={problems.length ? problems.join("; ") : "Post this journal"}>
          {status === "queued" ? "Queued…" : "Post entry"}
        </button>
        <button className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft" onClick={newEntry}>New entry</button>
        {status === "posted" && currentEntry && (
          <button className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft" onClick={() => reverseEntry(currentEntry)}>
            Reverse #{currentEntry.seq}
          </button>
        )}
        <details className="relative">
          <summary className="cursor-pointer list-none rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft">More</summary>
          <div className="absolute start-0 z-20 sm:end-0 sm:start-auto mt-1 flex w-52 flex-col gap-1 rounded-lg border border-hairline bg-paper-raised p-2 shadow-lg">
            <button className="rounded px-2 py-1 text-start hover:bg-accent-soft" onClick={exportBackup}>Export backup</button>
            <label className="cursor-pointer rounded px-2 py-1 hover:bg-accent-soft">
              Import backup
              <input type="file" accept="application/json" className="sr-only" aria-label="Import backup"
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
              Year-end close
            </button>
            <button disabled={readOnly} className="rounded px-2 py-1 text-start hover:bg-accent-soft disabled:opacity-40"
              onClick={() => {
                const name = lines.find((l) => l.description.trim())?.description.trim() || "Recurring journal";
                setTemplates((prev) => [...prev, {
                  id: uuidv7(), name,
                  lines: lines.filter((l) => l.account.trim() || l.amountMinor !== 0n)
                    .map((l) => ({ ...l, id: uuidv7() })),
                }]);
                setAnnounce(`Template saved: ${name}`);
              }}>
              Save as recurring template
            </button>
            <label className="cursor-pointer rounded px-2 py-1 hover:bg-accent-soft">
              Attach file
              <input type="file" className="sr-only" aria-label="Attach file" disabled={readOnly}
                onChange={(e) => { const f = e.target.files?.[0]; if (f) attachFile(f); e.target.value = ""; }} />
            </label>
            <button className="rounded px-2 py-1 text-start hover:bg-accent-soft"
              onClick={() => { setLockDate(journalDate.toString()); setAnnounce(`Period locked to ${journalDate.toString()}`); }}>
              Lock period to journal date
            </button>
            {lockDate && (
              <button className="rounded px-2 py-1 text-start hover:bg-accent-soft"
                onClick={() => { setLockDate(null); setAnnounce("Period unlocked"); }}>
                Unlock period
              </button>
            )}
            <button disabled={readOnly} className="rounded px-2 py-1 text-start hover:bg-accent-soft disabled:opacity-40"
              onClick={() => { setErrors({}); dispatch({ type: "replaceAll", lines: twentyLines() }); focusCell(0, 0); }}>
              Load 20-line fixture
            </button>
          </div>
        </details>
        <span className="self-center text-xs text-ink-muted" aria-live="polite">
          {savedAt ? `Saved locally ${new Date(savedAt).toLocaleTimeString(locale)}` : "Local autosave on"}
        </span>
        <span className="ms-auto hidden self-center text-xs text-ink-muted lg:block">Arrows move · type to edit · Alt+B balance · Alt+D duplicate · Alt+C create account · Alt+T tax lines · paste rows · F8 next error</span>
      </div>

      {entries.length > 0 && (!lastExportAt || Date.now() - Date.parse(lastExportAt) > 7 * 86400000) && (
        <p className="mt-3 rounded-md border border-warning px-3 py-1 text-sm text-warning">
          {lastExportAt ? "Last backup export was over a week ago." : "No backup exported yet."}{" "}
          Books live only in this browser ({storageKb} KB). Export a backup from More.
        </p>
      )}

      {templates.length > 0 && (
        <div aria-label="Recurring templates" className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-xs text-ink-muted">Templates</span>
          {templates.map((t) => (
            <span key={t.id} className="flex items-center gap-1 rounded-md border border-hairline px-2 py-0.5">
              <button className="underline" disabled={readOnly} onClick={() => {
                dispatch({ type: "replaceAll", lines: [...t.lines.map((l) => ({ ...l, id: uuidv7() })), blank()] });
                setAnnounce(`Template loaded: ${t.name}`);
                focusCell(0, 0);
              }}>{t.name}</button>
              <button aria-label={`Delete template ${t.name}`} className="text-ink-muted hover:text-proof-bad"
                onClick={() => setTemplates((prev) => prev.filter((x) => x.id !== t.id))}>×</button>
            </span>
          ))}
        </div>
      )}

      {attachments.length > 0 && (
        <ul aria-label="Attachments" className="mt-3 flex flex-wrap gap-2 text-sm">
          {attachments.map((a) => (
            <li key={a.id} className="flex items-center gap-2 rounded-md border border-hairline px-2 py-1">
              <a href={a.dataUrl} download={a.name} className="underline">{a.name}</a>
              <span className="text-xs text-ink-muted">{Math.max(1, Math.round(a.size / 1024))} KB</span>
              {!readOnly && (
                <button aria-label={`Remove ${a.name}`} className="text-ink-muted hover:text-proof-bad"
                  onClick={() => setAttachments((prev) => prev.filter((x) => x.id !== a.id))}>×</button>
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
          Period locked to {lockDate}. This journal cannot post on {journalDate.toString()}.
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
        <div role="row" className="journal-head grid min-w-[36rem] grid-cols-[1.4fr_1.6fr_0.7fr_1fr_1fr_2rem] items-center gap-2 bg-paper-sunken px-3 text-xs font-medium text-ink-muted" style={{ height: "var(--row-height)" }}>
          {COLS.map((c) => <span key={c} role="columnheader" className={c === "Debit" || c === "Credit" ? "text-end" : ""}>{t(locale, c.toLowerCase() as MessageKey)}</span>)}
          <span role="columnheader" aria-label="Row actions" />
        </div>
        {lines.map((line, r) => (
          <div key={line.id} role="row" aria-rowindex={r + 1}
            className="journal-row grid min-w-[36rem] grid-cols-[1.4fr_1.6fr_0.7fr_1fr_1fr_2rem] items-center gap-2 border-t border-hairline px-3"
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
              ×
            </button></span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-ink-muted">Expressions like <code className="font-mono">120*1.1</code> parse exactly. Excess precision is flagged, never rounded. Enter never silently picks the first account suggestion.</p>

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
      {(section === "reports") && (
      <TrialBalance entries={entries} currency={currency} locale={locale} />
      )}
      {(section === "reports") && (
      <Reports entries={entries} chart={accounts} currency={currency} locale={locale}
        documents={documents} pack={pack} today={journalDate.toString()} />
      )}
      {(section === "invoices" || section === "bills" || section === "orders") && (
      <Documents documents={documents} pack={pack} currency={currency} locale={locale}
        contacts={contacts} onCreate={createDocument} onPost={postDocument} onPay={payDocument}
        onConvert={(doc) => {
          const converted = convertDocument(doc, documents, uuidv7(),
            journalDate.toString(), journalDate.add({ days: 30 }).toString());
          setDocuments((prev) => [...prev, converted]);
          setAnnounce(`${doc.number} converted to ${converted.number}`);
          record(`${doc.number} converted to ${converted.number}`);
        }}
        onVoidDraft={(doc) => {
          setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
          setAnnounce(`${doc.number} draft voided`);
        }}
        onCreditNote={(doc) => {
          const cn: Document = {
            ...doc, id: uuidv7(),
            number: `CN-${String(documents.filter((d) => d.number.startsWith("CN-")).length + 1).padStart(4, "0")}`,
            date: journalDate.toString(), dueDate: journalDate.toString(),
            lines: doc.lines.map((l) => ({ ...l, amountMinor: -l.amountMinor })),
            status: "draft", paidMinor: 0n, entrySeq: null,
          };
          setDocuments((prev) => [...prev, cn]);
          setAnnounce(`${cn.number} credit note draft created for ${doc.number}`);
        }} />
      )}
      {(section === "bank") && (
      <BankPanel lines={bankLines} currency={currency} locale={locale}
        onImport={(text) => {
          const { lines, errors, format } = parseBankStatement(text, currency, uuidv7, parseBankCsv);
          setBankLines((prev) => matchBankLines([...prev, ...lines], entries, "1010 Bank — Main"));
          setAnnounce(errors.length
            ? `Imported ${lines.length} bank lines. ${errors.join("; ")}`
            : `Imported ${lines.length} bank lines`);
        }}
        onCreateDraft={(line) => {
          setStatus("draft");
          setReversesSeq(null);
          setDraftId(uuidv7());
          try { setJournalDate(parseDate(line.date)); } catch { /* keep */ }
          dispatch({ type: "replaceAll", lines: [
            { id: uuidv7(), account: "1010 Bank — Main", description: line.description, amountMinor: line.amountMinor },
            { id: uuidv7(), account: "", description: "", amountMinor: -line.amountMinor },
            blank(),
          ] });
          setAnnounce("Journal draft created from bank line. Choose the other account.");
          focusCell(1, 0, true);
        }} />
      )}
      {activity.length > 0 && (
        <section aria-label="Activity log" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
          <h2 className="text-sm font-semibold">Activity</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {[...activity].reverse().slice(0, 20).map((a, i) => (
              <li key={i} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
                <span className="text-xs text-ink-muted">{a.at.slice(0, 16).replace("T", " ")}</span>
                <span>{a.text}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {(section === "inventory") && (
      <InventoryPanel items={items} activity={activity} currency={currency} locale={locale}
        onAdd={(sku, name, quantity, unitCost) => {
          const cost = parseMoney(unitCost, currency);
          const qty = Number(quantity);
          if (!sku.trim() || !name.trim() || !Number.isFinite(qty) || qty < 0 || !cost.ok) {
            setAnnounce("Item needs SKU, name, quantity and unit cost");
            return;
          }
          setItems((prev) => [...prev, {
            id: uuidv7(), sku: sku.trim(), name: name.trim(),
            quantity: qty, unitCostMinor: cost.amountMinor,
          }]);
          setAnnounce(`Item ${sku.trim()} added`);
        }}
        onAdjust={(item, deltaText) => {
          const delta = Number(deltaText);
          try {
            const lines = stockAdjustmentLines(item, delta, uuidv7);
            void postEntry(entries, {
              id: uuidv7(), idempotencyKey: `stock-${item.id}-${Date.now()}`,
              date: journalDate.toString(), lockDate, currency, lines,
            }).then(({ entry }) => {
              setEntries((prev) => [...prev, entry]);
              setItems((prev) => prev.map((i) => i.id === item.id
                ? { ...i, quantity: i.quantity + delta } : i));
              setAnnounce(`Stock adjusted for ${item.sku}, entry #${entry.seq}`);
              record(`Stock ${delta > 0 ? "+" : ""}${delta} ${item.sku}, entry #${entry.seq}`);
            }).catch((err: Error) => setAnnounce(err.message));
          } catch (err) {
            setAnnounce(err instanceof Error ? err.message : "Stock adjustment refused");
          }
        }}
        onCount={(item, countedText) => {
          try {
            const delta = stockCountDelta(item, Number(countedText));
            if (delta === 0) { setAnnounce(`Stock count matches for ${item.sku}`); return; }
            const lines = stockAdjustmentLines(item, delta, uuidv7);
            void postEntry(entries, {
              id: uuidv7(), idempotencyKey: `stock-count-${item.id}-${Date.now()}`,
              date: journalDate.toString(), lockDate, currency, lines,
            }).then(({ entry }) => {
              setEntries((prev) => [...prev, entry]);
              setItems((prev) => prev.map((i) => i.id === item.id
                ? { ...i, quantity: i.quantity + delta } : i));
              setAnnounce(`Stock count adjusted for ${item.sku}, entry #${entry.seq}`);
              record(`Stock ${delta > 0 ? "+" : ""}${delta} ${item.sku} (count), entry #${entry.seq}`);
            }).catch((err: Error) => setAnnounce(err.message));
          } catch (err) {
            setAnnounce(err instanceof Error ? err.message : "Stock count refused");
          }
        }} />
      )}
      {(section === "assets") && (
      <AssetsPanel assets={assets} currency={currency} locale={locale}
        onAdd={(name, costText, lifeText) => {
          const cost = parseMoney(costText, currency);
          const life = Number(lifeText);
          if (!name.trim() || !cost.ok || cost.amountMinor <= 0n || !Number.isFinite(life) || life <= 0) {
            setAnnounce("Asset needs name, positive cost and life in years");
            return;
          }
          const assetId = uuidv7();
          void postEntry(entries, {
            id: uuidv7(), idempotencyKey: `asset-${assetId}`,
            date: journalDate.toString(), lockDate, currency,
            lines: acquisitionLines(name.trim(), cost.amountMinor, "1010 Bank — Main", uuidv7),
          }).then(({ entry }) => {
            setEntries((prev) => [...prev, entry]);
            setAssets((prev) => [...prev, {
              id: assetId, name: name.trim(), costMinor: cost.amountMinor,
              lifeYears: life, monthsDepreciated: 0,
            }]);
            setAnnounce(`Asset ${name.trim()} acquired from bank, entry #${entry.seq}`);
          }).catch((err: Error) => setAnnounce(err.message));
        }}
        onDepreciate={(asset) => {
          try {
            const lines = depreciationLines(asset, uuidv7);
            void postEntry(entries, {
              id: uuidv7(), idempotencyKey: `dep-${asset.id}-${asset.monthsDepreciated}`,
              date: journalDate.toString(), lockDate, currency, lines,
            }).then(({ entry }) => {
              setEntries((prev) => [...prev, entry]);
              setAssets((prev) => prev.map((a) => a.id === asset.id
                ? { ...a, monthsDepreciated: a.monthsDepreciated + 1 } : a));
              setAnnounce(`Depreciation posted for ${asset.name}, entry #${entry.seq}`);
            }).catch((err: Error) => setAnnounce(err.message));
          } catch (err) {
            setAnnounce(err instanceof Error ? err.message : "Depreciation refused");
          }
        }} />
      )}
      {(section === "reports") && (
      <BudgetsPanel budgets={budgets} entries={entries} chart={accounts} currency={currency} locale={locale}
        onAdd={(account, month, amountText) => {
          const amount = parseMoney(amountText, currency);
          if (!account || !/^\d{4}-\d{2}$/.test(month) || !amount.ok) {
            setAnnounce("Budget needs account, month YYYY-MM and a valid amount");
            return;
          }
          setBudgets((prev) => [...prev.filter((b) => !(b.account === account && b.month === month)),
            { id: uuidv7(), account, month, amountMinor: amount.amountMinor }]);
          setAnnounce(`Budget set for ${account} ${month}`);
        }}
        onRemove={(id) => setBudgets((prev) => prev.filter((b) => b.id !== id))} />
      )}
      {(section === "reports") && (
      <ProjectsPanel projects={projects} entries={entries} currency={currency} locale={locale}
        onAdd={(name) => {
          if (!name.trim()) { setAnnounce("Project needs a name"); return; }
          setProjects((prev) => prev.includes(name.trim()) ? prev : [...prev, name.trim()]);
          setAnnounce(`Project ${name.trim()} added`);
        }}
        onTagDraft={(name) => {
          dispatch({ type: "replaceAll", lines: state.lines.map((l) => ({ ...l, project: name })) });
          setAnnounce(`Draft tagged ${name}`);
        }} />
      )}
      {(section === "settings") && (
      <WorkflowPanel currency={currency} />
      )}
      {(section === "settings") && (
      <RolesPanel role={role} onChange={(r) => { setRole(r); setAnnounce(`Role: ${r}`); }} />
      )}
      {(section === "reports") && (
      <AuditExportPanel entries={entries} activity={activity} />
      )}
      {(section === "bank") && (
      <BankRulesPanel rules={bankRules} lines={bankLines} chart={accounts}
        onAdd={(contains, account) => {
          if (!contains.trim() || !account) { setAnnounce("Rule needs text and an account"); return; }
          setBankRules((prev) => [...prev, { id: uuidv7(), contains: contains.trim(), account }]);
          setAnnounce(`Bank rule added: ${contains.trim()}`);
        }}
        onRemove={(id) => setBankRules((prev) => prev.filter((r) => r.id !== id))}
        onCreateDraft={(line, account) => {
          dispatch({ type: "replaceAll", lines: [
            { id: uuidv7(), account: "1010 Bank — Main", description: line.description, amountMinor: line.amountMinor },
            { id: uuidv7(), account, description: line.description, amountMinor: -line.amountMinor },
          ] });
          setAnnounce(`Categorised draft created: ${account}`);
        }} />
      )}
      {(section === "tax") && (
      <FxRevaluationPanel documents={documents} pack={pack} currency={currency} locale={locale}
        onPost={(rows, rate) => {
          if (!rows.length) { setAnnounce("Nothing to revalue at that rate"); return; }
          void postEntry(entries, {
            id: uuidv7(), idempotencyKey: `fx-reval-${rate}-${Date.now()}`,
            date: journalDate.toString(), lockDate, currency,
            lines: revaluationLines(rows, rate, uuidv7),
          }).then(({ entry }) => {
            setEntries((prev) => [...prev, entry]);
            setAnnounce(`FX revaluation posted, entry #${entry.seq}`);
            record(`FX revaluation @ ${rate}, entry #${entry.seq}`);
          }).catch((err: Error) => setAnnounce(err.message));
        }} />
      )}
      {(section === "dashboard" || section === "reports") && (
      <CashflowPanel documents={documents} pack={pack} currency={currency} locale={locale} />
      )}
      {(section === "bank") && (
      <ImportJournalPanel onImport={(text) => {
          const result = parseJournalCsv(text, currency, uuidv7);
          if (!result.lines.length) {
            setAnnounce(result.errors.join("; ") || "No journal lines found");
            return;
          }
          dispatch({ type: "replaceAll", lines: result.lines });
          setAnnounce(`${result.source} journal loaded as draft: ${result.lines.length} lines${result.date ? `, ${result.date}` : ""}${result.errors.length ? `. Skipped: ${result.errors.join("; ")}` : ""}`);
        }} />
      )}
      {(section === "settings") && (
      <CompaniesPanel companies={companyState.companies} active={companyState.active}
        onSwitch={(name) => {
          localStorage.setItem("ledgink.activeCompany", name);
          window.location.reload();
        }}
        onAdd={(name) => {
          if (!name.trim() || companyState.companies.includes(name.trim())) {
            setAnnounce("Company needs a new name");
            return;
          }
          localStorage.setItem("ledgink.companies",
            JSON.stringify([...companyState.companies, name.trim()]));
          localStorage.setItem("ledgink.activeCompany", name.trim());
          window.location.reload();
        }} />
      )}
      {(section === "dashboard" || section === "invoices") && (
      <RemindersPanel documents={documents} pack={pack} currency={currency} locale={locale} />
      )}
      {(section === "invoices") && (
      <TimesheetPanel onCreate={(contact, text) => {
          const { rows, errors } = parseTimesheet(text);
          if (!contact.trim() || !rows.length) {
            setAnnounce(errors.join("; ") || "Timesheet needs contact and rows");
            return;
          }
          const lines = rows.map((r) => {
            const rate = parseMoney(r.rate, currency);
            const amount = rate.ok ? timesheetAmountMinor(r.hours, rate.amountMinor) : 0n;
            return { description: `${r.description} (${r.hours}h @ ${r.rate})`,
              amount: (Number(amount) / 100).toFixed(2), taxCode: "" };
          });
          createDocument("invoice", contact, lines, "", "");
          if (errors.length) setAnnounce(`Skipped: ${errors.join("; ")}`);
        }} />
      )}
      {(section === "assets") && (
      <LoanPanel currency={currency} locale={locale}
        onPostPayment={(row) => {
          void postEntry(entries, {
            id: uuidv7(), idempotencyKey: `loan-${row.month}-${Date.now()}`,
            date: journalDate.toString(), lockDate, currency,
            lines: loanPaymentLines(row, uuidv7),
          }).then(({ entry }) => {
            setEntries((prev) => [...prev, entry]);
            setAnnounce(`Loan payment month ${row.month} posted, entry #${entry.seq}`);
          }).catch((err: Error) => setAnnounce(err.message));
        }} />
      )}
      {(section === "reports") && (
      <ReportPackPanel entries={entries} chart={accounts} documents={documents} pack={pack} currency={currency} locale={locale} />
      )}
      {(section === "invoices") && (
      <RecurringPanel list={recurringInvoices} currency={currency} locale={locale}
        onAdd={(contact, description, amount, intervalDays) => {
          const parsed = parseMoney(amount, currency);
          const days = Number(intervalDays);
          if (!contact.trim() || !parsed.ok || parsed.amountMinor <= 0n || !(days > 0)) {
            setAnnounce("Recurring needs contact, positive amount and interval");
            return;
          }
          setRecurringInvoices((prev) => [...prev, {
            id: uuidv7(), contact: contact.trim(), description: description.trim() || "Recurring services",
            amountMinor: parsed.amountMinor, intervalDays: days,
            nextDate: journalDate.toString(),
          }]);
          setAnnounce(`Recurring invoice added for ${contact.trim()}`);
        }}
        onGenerate={() => {
          const today = journalDate.toString();
          const due = dueRecurring(recurringInvoices, today);
          if (!due.length) { setAnnounce("No recurring invoices due"); return; }
          setDocuments((prev) => {
            let docs = prev;
            for (const r of due) {
              docs = [...docs, {
                id: uuidv7(), number: nextDocNumber(docs, "invoice"), kind: "invoice" as const,
                contact: r.contact, date: today,
                dueDate: journalDate.add({ days: 30 }).toString(),
                lines: [{ description: r.description, account: "4000 Sales",
                  amountMinor: r.amountMinor, taxCode: r.taxCode }],
                status: "draft" as const, paidMinor: 0n, entrySeq: null,
              }];
            }
            return docs;
          });
          setRecurringInvoices((prev) => prev.map((r) => due.some((d) => d.id === r.id) ? advance(r) : r));
          setAnnounce(`${due.length} recurring invoice draft${due.length > 1 ? "s" : ""} created`);
        }}
        onRemove={(id) => setRecurringInvoices((prev) => prev.filter((r) => r.id !== id))} />
      )}
      {(section === "invoices") && (
      <PaymentLinkPanel documents={documents} pack={pack} currency={currency} locale={locale} />
      )}
      {(section === "invoices") && (
      <StatementPanel documents={documents} pack={pack} currency={currency} locale={locale} kind="invoice" title="Customer statements" />
      )}
      {(section === "bills") && (
      <StatementPanel documents={documents} pack={pack} currency={currency} locale={locale} kind="bill" title="Supplier statements" />
      )}
      {(section === "contacts") && (
      <ChartImportPanel onImport={(text) => {
          const { accounts: added, errors } = parseChartCsv(text, accounts);
          if (added.length) setAccounts((prev) => [...prev, ...added]);
          setAnnounce(`${added.length} account${added.length === 1 ? "" : "s"} imported${errors.length ? `. ${errors.join("; ")}` : ""}`);
        }} />
      )}
      {(section === "settings") && (
      <DemoSeedPanel hasEntries={entries.length > 0} onSeed={() => {
          void (async () => {
            let current = entries;
            for (const demo of DEMO_ENTRIES) {
              const { entry } = await postEntry(current, {
                id: uuidv7(), idempotencyKey: `demo-${demo.description}`,
                date: journalDate.toString(), lockDate: null, currency,
                lines: demo.lines.map(([account, amountMinor]) => ({
                  id: uuidv7(), account, description: demo.description, amountMinor,
                })),
              });
              current = [...current, entry];
            }
            setEntries(current);
            setContacts((prev) => [...new Set([...prev, ...DEMO_CONTACTS])]);
            setItems((prev) => [...prev, ...DEMO_ITEMS.map((i) => ({ id: uuidv7(), ...i }))]);
            setDocuments((prev) => [...prev,
              { id: uuidv7(), number: nextDocNumber(prev, "invoice"), kind: "invoice" as const,
                contact: "Acme Design Co", date: journalDate.toString(),
                dueDate: journalDate.add({ days: 14 }).toString(),
                lines: [{ description: "Bookkeeping services", account: "4000 Sales", amountMinor: 15000000n }],
                status: "draft" as const, paidMinor: 0n, entrySeq: null },
              { id: uuidv7(), number: nextDocNumber(prev, "bill"), kind: "bill" as const,
                contact: "City Supplies", date: journalDate.toString(),
                dueDate: journalDate.add({ days: 30 }).toString(),
                lines: [{ description: "Office supplies", account: "5000 Rent", amountMinor: 2500000n }],
                status: "draft" as const, paidMinor: 0n, entrySeq: null },
            ]);
            setAnnounce("Demo data loaded: 4 entries, invoice and bill drafts, contacts and items");
            record("Demo data loaded");
          })().catch((err: Error) => setAnnounce(err.message));
        }} />
      )}
      {(section === "payroll") && (
      <ExpenseClaimsPanel chart={accounts}
        onClaim={(employee, description, amount, account) => {
          const parsed = parseMoney(amount, currency);
          try {
            if (!parsed.ok) throw new Error("Claim amount invalid");
            const lines = expenseClaimLines(employee, description, parsed.amountMinor, account, uuidv7);
            void postEntry(entries, { id: uuidv7(), idempotencyKey: `claim-${Date.now()}`,
              date: journalDate.toString(), lockDate, currency, lines })
              .then(({ entry }) => { setEntries((prev) => [...prev, entry]);
                setAnnounce(`Expense claim posted for ${employee}, entry #${entry.seq}`); })
              .catch((err: Error) => setAnnounce(err.message));
          } catch (err) { setAnnounce(err instanceof Error ? err.message : "Claim refused"); }
        }}
        onReimburse={(employee, amount) => {
          const parsed = parseMoney(amount, currency);
          if (!parsed.ok || parsed.amountMinor <= 0n || !employee.trim()) {
            setAnnounce("Reimbursement needs employee and positive amount"); return;
          }
          void postEntry(entries, { id: uuidv7(), idempotencyKey: `reimburse-${Date.now()}`,
            date: journalDate.toString(), lockDate, currency,
            lines: reimbursementLines(employee, parsed.amountMinor, uuidv7) })
            .then(({ entry }) => { setEntries((prev) => [...prev, entry]);
              setAnnounce(`Reimbursed ${employee}, entry #${entry.seq}`); })
            .catch((err: Error) => setAnnounce(err.message));
        }} />
      )}
      {(section === "payroll") && (
      <MileagePanel onPost={(employee, trip, km, rate) => {
          const parsedRate = parseMoney(rate, currency);
          try {
            if (!parsedRate.ok || !employee.trim()) throw new Error("Mileage needs employee, km and rate");
            const amount = mileageAmountMinor(km, parsedRate.amountMinor);
            void postEntry(entries, { id: uuidv7(), idempotencyKey: `mileage-${Date.now()}`,
              date: journalDate.toString(), lockDate, currency,
              lines: mileageLines(employee, trip, km, amount, uuidv7) })
              .then(({ entry }) => { setEntries((prev) => [...prev, entry]);
                setAnnounce(`Mileage posted for ${employee}, entry #${entry.seq}`); })
              .catch((err: Error) => setAnnounce(err.message));
          } catch (err) { setAnnounce(err instanceof Error ? err.message : "Mileage refused"); }
        }} />
      )}
      {(section === "orders") && (
      <ReceivingPanel documents={documents} pack={pack} currency={currency} locale={locale}
        onReceive={(doc) => {
          void postEntry(entries, { id: uuidv7(), idempotencyKey: `receive-${doc.id}`,
            date: journalDate.toString(), lockDate, currency,
            lines: receivingLines(doc, pack, uuidv7) })
            .then(({ entry }) => {
              setEntries((prev) => [...prev, entry]);
              setDocuments((prev) => {
                const bill = convertDocument(doc, prev, uuidv7(), journalDate.toString(), journalDate.add({ days: 30 }).toString());
                return [...prev.filter((d) => d.id !== doc.id), bill];
              });
              setAnnounce(`Goods received for ${doc.number}, entry #${entry.seq}, bill draft created`);
              record(`Received ${doc.number}, entry #${entry.seq}`);
            }).catch((err: Error) => setAnnounce(err.message));
        }} />
      )}
      {(section === "inventory") && (
      <PriceListPanel items={items} currency={currency} locale={locale}
        onSetPrice={(item, price) => {
          const parsed = parseMoney(price, currency);
          if (!parsed.ok || parsed.amountMinor <= 0n) { setAnnounce("Sale price must be positive"); return; }
          setItems((prev) => prev.map((i) => i.id === item.id ? { ...i, salePriceMinor: parsed.amountMinor } : i));
          setAnnounce(`Price set for ${item.sku}`);
        }}
        onInvoice={(item) => {
          if (!item.salePriceMinor) return;
          createDocument("invoice", "Walk-in customer",
            [{ description: `${item.sku} ${item.name}`,
               amount: (Number(item.salePriceMinor) / 100).toFixed(2), taxCode: "" }], "", "");
        }} />
      )}
      {(section === "inventory") && (
      <BarcodeSearchPanel items={items} currency={currency} locale={locale}
        onInvoice={(item) => {
          if (!item.salePriceMinor) return;
          createDocument("invoice", "Walk-in customer",
            [{ description: `${item.sku} ${item.name}`,
               amount: (Number(item.salePriceMinor) / 100).toFixed(2), taxCode: "" }], "", "");
        }} />
      )}
      {(section === "payroll") && (
      <PayslipPanel currency={currency} locale={locale}
        onPost={(employee, gross, tax, superAmt) => {
          const g = parseMoney(gross, currency); const t = parseMoney(tax || "0", currency);
          const sup = parseMoney(superAmt || "0", currency);
          try {
            if (!g.ok || !t.ok || !sup.ok) throw new Error("Payslip amounts invalid");
            const slip = makePayslip(employee, g.amountMinor, t.amountMinor, sup.amountMinor);
            void postEntry(entries, { id: uuidv7(), idempotencyKey: `payslip-${Date.now()}`,
              date: journalDate.toString(), lockDate, currency,
              lines: payrollLines([{ employee: slip.employee, grossMinor: slip.grossMinor,
                taxMinor: slip.taxMinor, superMinor: slip.superMinor, netMinor: slip.netMinor }], uuidv7) })
              .then(({ entry }) => { setEntries((prev) => [...prev, entry]);
                setAnnounce(`Payroll posted for ${slip.employee}, entry #${entry.seq}`); })
              .catch((err: Error) => setAnnounce(err.message));
          } catch (err) { setAnnounce(err instanceof Error ? err.message : "Payslip refused"); }
        }} />
      )}
      {(section === "payroll") && (
      <LeavePanel />
      )}
      {(section === "payroll") && (
      <SuperPanel currency={currency} locale={locale}
        onPost={(employee, earnings, rate) => {
          const parsed = parseMoney(earnings, currency);
          try {
            if (!parsed.ok || !employee.trim()) throw new Error("Super needs employee and earnings");
            const amount = superGuarantee(parsed.amountMinor, Number(rate));
            void postEntry(entries, { id: uuidv7(), idempotencyKey: `super-${Date.now()}`,
              date: journalDate.toString(), lockDate, currency,
              lines: superLines(employee, amount, uuidv7) })
              .then(({ entry }) => { setEntries((prev) => [...prev, entry]);
                setAnnounce(`Super payable posted for ${employee}, entry #${entry.seq}`); })
              .catch((err: Error) => setAnnounce(err.message));
          } catch (err) { setAnnounce(err instanceof Error ? err.message : "Super refused"); }
        }} />
      )}
      {(section === "tax") && (
      <TaxWorksheetPanel entries={entries} currency={currency} locale={locale}
        title="BAS worksheet (AU)" codes={["GST", "GST-INC", "FRE", "EXP"]}
        note="Starter worksheet from GST-coded posted lines. G1 is net sales here, add GST for the inclusive label. Not lodgement advice."
        labels={{ sales: "G1 Total sales (net)", purchases: "G11 Non-capital purchases (net)",
          output: "1A GST on sales", input: "1B GST on purchases", net: "Net GST payable / (refund)" }} />
      )}
      {(section === "tax") && (
      <TaxWorksheetPanel entries={entries} currency={currency} locale={locale}
        title="VAT return boxes (UK)" codes={["VAT20", "VAT5", "ZERO", "EXEMPT", "RC"]}
        note="Starter boxes from VAT-coded posted lines. Box 6 and 7 are net values here. Not filing advice."
        labels={{ sales: "Box 6 Total sales (net)", purchases: "Box 7 Total purchases (net)",
          output: "Box 1 VAT due on sales", input: "Box 4 VAT reclaimed", net: "Box 5 Net VAT payable / (reclaim)" }} />
      )}
      {(section === "tax") && (
      <TaxWorksheetPanel entries={entries} currency={currency} locale={locale}
        title="GST return summary (NZ)" codes={["GST15", "GST15-INC", "ZERO", "EXEMPT"]}
        note="Starter summary from GST15-coded posted lines, NZ pack added. Not filing advice."
        labels={{ sales: "Total sales (net)", purchases: "Total purchases (net)",
          output: "GST collected", input: "GST credits", net: "Net GST payable / (refund)" }} />
      )}
      {(section === "tax") && (
      <TaxWorksheetPanel entries={entries} currency={currency} locale={locale}
        title="FBR sales tax summary (PK)" codes={["GST18", "GST18-INC", "ZERO", "EXEMPT"]}
        note="Starter summary from sales-tax-coded posted lines for the FBR monthly return working papers. Annexure detail and filing stay with you or your tax adviser."
        labels={{ sales: "Taxable sales (net)", purchases: "Taxable purchases (net)",
          output: "Output sales tax", input: "Input sales tax", net: "Net sales tax payable / (adjustable)" }} />
      )}
      {(section === "tax") && (
      <UblPanel documents={documents} pack={pack} currency={currency} />
      )}
      {(section === "tax") && (
      <PeppolPanel documents={documents} />
      )}
      {(section === "tax") && (
      <SaftPanel accounts={accounts} entries={entries} currency={currency} />
      )}
      {(section === "bills") && (
      <ReceiptPanel onDraft={(vendor, total) => {
          createDocument("bill", vendor,
            [{ description: "Receipt", amount: total, taxCode: "" }], "", "");
        }} />
      )}
      {(section === "bank") && (
      <CategorisePanel entries={entries} />
      )}
      {(section === "payroll") && (
      <PayrollPanel onImport={(text) => {
        const { rows, errors } = parsePayrollCsv(text, currency);
        if (!rows.length) { setAnnounce(errors.join("; ") || "No payroll rows"); return; }
        void postEntry(entries, {
          id: uuidv7(), idempotencyKey: `payroll-${Date.now()}`,
          date: journalDate.toString(), lockDate, currency,
          lines: payrollLines(rows, uuidv7),
        }).then(({ entry }) => {
          setEntries((prev) => [...prev, entry]);
          setAnnounce(`Payroll posted for ${rows.length} employees, entry #${entry.seq}${errors.length ? `. Skipped: ${errors.join("; ")}` : ""}`);
          record(`Payroll posted ${rows.length} employees, entry #${entry.seq}`);
        }).catch((err: Error) => setAnnounce(err.message));
      }} />
      )}
      {(section === "settings") && (
      <OpeningBalances chart={accounts} onPost={(rows) => {
        const parsed = rows.filter((r) => r.account && r.amount.trim())
          .map((r) => ({ account: r.account, parsed: parseMoney(r.amount, currency) }));
        if (!parsed.length || parsed.some((r) => !r.parsed.ok)) {
          setAnnounce("Opening balances need an account and a valid amount on every row");
          return;
        }
        const lines = parsed.map((r) => ({
          id: uuidv7(), account: r.account, description: "Opening balance",
          amountMinor: r.parsed.ok ? r.parsed.amountMinor : 0n,
        }));
        const difference = -lines.reduce((n, l) => n + l.amountMinor, 0n);
        if (difference !== 0n) {
          lines.push({ id: uuidv7(), account: "3100 Retained earnings",
            description: "Opening balance difference", amountMinor: difference });
        }
        void postEntry(entries, {
          id: uuidv7(), idempotencyKey: `opening-${Date.now()}`,
          date: journalDate.toString(), lockDate, currency, lines,
        }).then(({ entry }) => {
          setEntries((prev) => [...prev, entry]);
          setAnnounce(`Opening balances posted as entry #${entry.seq}`); record(`Opening balances posted as entry #${entry.seq}`);
        }).catch((err: Error) => setAnnounce(err.message));
      }} />
      )}
      {(section === "contacts") && (
      <ContactsChart contacts={contacts} documents={documents} pack={pack}
        currency={currency} locale={locale} chart={accounts}
        onAddContact={(name) => {
          const trimmed = name.trim();
          if (!trimmed) { setAnnounce("Contact name required"); return; }
          setContacts((prev) => prev.includes(trimmed) ? prev : [...prev, trimmed]);
        }}
        onAddAccount={(code, name, role) => {
          if (!/^\d+$/.test(code.trim()) || !name.trim()) { setAnnounce("Account needs a numeric code and a name"); return; }
          if (accounts.some((a) => a.code === code.trim())) { setAnnounce(`Account ${code.trim()} already exists`); return; }
          setAccounts((prev) => [...prev, { code: code.trim(), name: name.trim(), role }]);
          setAnnounce(`Account ${code.trim()} ${name.trim()} added`);
        }}
        onToggleArchive={(code) => setAccounts((prev) => prev.map((a) =>
          a.code === code ? { ...a, archived: !a.archived } : a))} />

      )}
      {help && <HelpDialog onClose={() => setHelp(false)} />}
    </section>
  );
}
