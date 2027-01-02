// SPDX-License-Identifier: Apache-2.0
import { ScreenPanels } from "./ScreenPanels";
import { JournalToolbar } from "./panel-journal-toolbar";
import { JournalHeader } from "./panel-journal-header";
import { JournalNotices } from "./panel-journal-notices";
import { Skeleton } from "../../ui/Skeleton";
import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { formatMoney, parseMoney, proofTotals, type CurrencyCode } from "../../core/money";
import { initialJournal, journalReducer, validateLines, type JournalLine } from "../../core/journal";
import { accountLabel, bankAccountLabel, rankAccounts, SEED_ACCOUNTS, type Account } from "../../core/accounts";
import { chartForCountry } from "../../core/country-chart";
import { uuidv7 } from "../../core/id";
import { postingProblems, type Attachment, type EntryStatus, type PostedEntry } from "../../core/ledger";
import { computeTaxLines, packFor } from "../../core/tax";
import { applyPaste, parsePaste, type PastePreview } from "../../core/paste";
import { deserializeState, newerSavedState, serializeState, type SavedState } from "../../core/storage";
import { idbLoad } from "../../core/idb";
import { hasLockedBooks } from "../../core/at-rest";
import { getLocalTimeZone, parseDate, today, type CalendarDate } from "@internationalized/date";
import { panelsOrEmpty, usePanels } from "./use-panels";
import { useSaved } from "./use-saved"; import { useEditMode } from "./use-edit-mode";
import { useCrossTab } from "./use-cross-tab"; import { useFocusGlue } from "./use-focus-glue";
import { useAttach } from "./use-attach";
import { makeApplySyncCommands } from "./use-sync-apply";
import { useDocumentActions } from "./use-document-actions";
import { usePostActions } from "./use-post-actions";
import { type ModuleLocks } from "../../core/module-locks";
import { useBackupActions } from "./use-backup-actions";
import { useDemoSeed } from "./use-demo-seed";
import { useAutosave } from "./use-autosave";
import { readWorkflow, workflowKeyFor } from "../../core/workflow-storage";
import { matchBankLines, type BankLine } from "../../core/bank";
import { type InventoryItem } from "../../core/inventory";
import { type FixedAsset } from "../../core/assets";
import type { Budget } from "../../core/budgets";
import { canPost, type Role } from "../../core/roles";
import type { BankRule } from "../../core/bank-rules";
import { type RecurringInvoice } from "../../core/recurring";
import { idbKeyFor, legacyIdbKeyFor } from "../../core/companies";
import { type Document } from "../../core/documents";
import { sanitizeProfile, type CompanyProfile } from "../../core/company-profile";
import { blank, COLS, seed, type Col } from "./fixtures";
import { fill, localiseCountryName, localiseMessage, makeL, t, type Locale, type MessageKey } from "../../i18n/catalog";
import { pluralText } from "../../i18n/plurals";
import { formatList, formatNumber } from "../../core/dates"; import { windowList } from "../../core/list-cap";
import { countryMeta } from "../../core/company-profile";
import { isRtlLocale } from "../../i18n/locales";
export function JournalScreen({ locale, section = "journal" }: { locale: Locale; section?: string }) {
  const { module: panelsModule, failed: panelsFailed } = usePanels(section);
  const L = makeL(locale);
  const EmptyPanel = () => <Skeleton label={panelsFailed
    ? L("This panel could not load. Reload to try again.") : L("Loading…")} />;
  const { AssetsPanel, BankPanel, BudgetsPanel, ProjectsPanel, RolesPanel, WorkflowPanel, SetupToolsPanel, SyncPanel, AuditExportPanel, BankRulesPanel, FxRevaluationPanel, CashflowPanel, ImportJournalPanel, CompaniesPanel, RemindersPanel, TimesheetPanel, LoanPanel, ReportPackPanel, RecurringPanel, PaymentLinkPanel, StatementPanel, ChartImportPanel, DemoSeedPanel, ExpenseClaimsPanel, MileagePanel, ReceivingPanel, PriceListPanel, BarcodeSearchPanel, PayslipPanel, LeavePanel, SuperPanel, TaxWorksheetPanel, UblPanel, PeppolPanel, SaftPanel, ReceiptPanel, CategorisePanel, ContactsChart, Documents, InventoryPanel, OpeningBalances, PayrollPanel, WorkQueue, HelpDialog, PasteDialog, PostedEntries, ProofBar, Reports, TrialBalance } = panelsOrEmpty(panelsModule, EmptyPanel);
  const rtl = isRtlLocale(locale);
  const { companyState, storageKey, saved } = useSaved();
  const [state, dispatch] = useReducer(journalReducer, undefined,
    () => initialJournal(saved?.lines.length ? saved.lines : seed));
  const [accounts, setAccounts] = useState<Account[]>((saved?.accounts.length ? saved.accounts : chartForCountry(saved?.country ?? "PK")).map((a) => a.code === "5400" && a.name === "نقدی اکاؤنٹ" ? { ...a, name: "Cash on hand" } : a));
  const [recent, setRecent] = useState<string[]>(saved?.recent ?? []);
  const [savedAt, setSavedAt] = useState(saved?.savedAt ?? "");
  const revRef = useRef(saved?.rev ?? 0);
  const [lastExportAt, setLastExportAt] = useState(() => {
    try { return localStorage.getItem("ledgink.lastExport") ?? ""; } catch { return ""; }
  });
  const [storageKb, setStorageKb] = useState(0);
  const [pendingSavedSeq, setPendingSavedSeq] = useState<number | null>(null);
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
  const [profile, setProfile] = useState<CompanyProfile>(() => sanitizeProfile(saved?.profile, companyState.active));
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
    setAccounts((restored.accounts.length ? restored.accounts : SEED_ACCOUNTS).map((a) => a.code === "5400" && a.name === "نقدی اکاؤنٹ" ? { ...a, name: "Cash on hand" } : a));
    setProfile(sanitizeProfile(restored.profile, companyState.active));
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
      const next = matchBankLines(prev, entries, bankAccountLabel(accounts));
      return next.some((l, i) => l.matchedEntrySeq !== prev[i]?.matchedEntrySeq) ? next : prev;
    });
  }, [entries, accounts]);
  useEffect(() => {
    let cancelled = false;
    if (hasLockedBooks()) return;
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
    lines: state.lines, entries, accounts, recent, country, currency, profile,
    date: journalDate.toString(), lockDate, moduleLocks, attachments, documents, contacts, contactDetails, bankLines, templates, activity, items, assets, budgets, projects, role, bankRules, recurringInvoices, status, draftId, reversesSeq, ...readWorkflowLocal(),
  });
  useEffect(() => {
    if (pendingSavedSeq !== null && idbStatus === "saved") {
      setAnnounce(`Entry ${pendingSavedSeq} saved on this device.`);
      setPendingSavedSeq(null);
    }
  }, [idbStatus, pendingSavedSeq]);
  useAutosave({ currentJson, deps: [state.lines, entries, accounts, recent, country, currency, profile, journalDate, lockDate, moduleLocks, attachments, documents, contacts, contactDetails, bankLines, templates, activity, items, assets, budgets, projects, role, bankRules, recurringInvoices, status, draftId, reversesSeq], storageKey, company: companyState.active, tabIdRef, externalFingerprintRef, setAnnounce, setIdbStatus, setStorageKb, setSavedAt });
  const { exportBackup, importBackup, restoreSnapshot, exportEncryptedBooks, importEncryptedBooks, pushEncryptedRelay, pullEncryptedRelay } =
    useBackupActions({ currentJson, entriesLength: entries.length, role, storageKey, company: companyState.active, locale, applyRestored, setAnnounce, setLastExportAt });
  const readOnly = status !== "draft" || !canPost(role);
  const problems = useMemo(() => postingProblems(state.lines), [state.lines]);
  const currentEntry = entries.find((e) => e.idempotencyKey === draftId);
  const addTaxLines = () => {
    const { drafts, unknownCodes } = computeTaxLines(lines, pack, accounts);
    if (unknownCodes.length) { setAnnounce(fill(L("Unknown tax codes: {value}"), { value: formatList(unknownCodes, locale, "unit") })); return; }
    if (!drafts.length) { setAnnounce("No tax to add. Set a tax code on a line first."); return; }
    // Replace, never stack: existing tax lines are regenerated.
    const kept = lines.filter((l) => !l.isTaxLine && (l.account.trim() || l.amountMinor !== 0n));
    dispatch({ type: "replaceAll", lines: [...kept, ...drafts.map((d) => ({
      id: uuidv7(), account: d.account, description: d.description,
      amountMinor: d.amountMinor, taxCode: d.taxCode, isTaxLine: true,
    })), blank()] });
    setAnnounce(`Tax lines set from ${localiseCountryName(locale, country, countryMeta(country).name)} pack ${pack.version}`);
  };
  const attachFile = useAttach(attachments.length, setAttachments, setAnnounce);
  const { createDocument, postDocument, payDocument } = useDocumentActions({ role, rtl, locale, currency, documents, entries, items, accounts, pack, journalDate, lockDate, moduleLocks, setDocuments, setContacts, setEntries, setItems, setAnnounce, record });
  const gridRef = useRef<HTMLDivElement>(null);
  const lines = state.lines;
  const gridWindow = windowList(lines, focus.r);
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

  const { post, newEntry, reverseEntry } = usePostActions({ role, readOnly, problems, locale, journalDate, lockDate, moduleLocks, entries, draftId, attachments, currency, lines, reversesSeq, setEntries, setDocuments, setStatus, setPendingSavedSeq, setAnnounce, setErrors, setReversesSeq, setDraftId, setAttachments, dispatch, focusCell });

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
        setErrors((e) => ({ ...e, [line.id]: `Unknown tax code: ${code}` }));
        setAnnounce(fill(L("Unknown {country} tax code {code}. Codes: {codes}"), { country: localiseCountryName(locale, country, countryMeta(country).name), code, codes: formatList(pack.codes.map((t) => t.code), locale, "unit") }));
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
    const parsed = parseMoney(editTextRef.current, currency, locale);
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
    <section aria-label={section === "journal" ? t(locale, "journalEntry") : section} className={`app-screen screen-${section} mx-auto max-w-7xl p-2 sm:p-6`}>
      <JournalHeader section={section} locale={locale} rtl={rtl} status={status} currentEntry={currentEntry ?? null} reversesSeq={reversesSeq} mode={mode} focus={focus} journalDate={journalDate} setJournalDate={setJournalDate} readOnly={readOnly} lockDate={lockDate} currency={currency} entriesLength={entries.length} country={country} />

      {section === "dashboard" && (<WorkQueue entries={entries} documents={documents} bankLines={bankLines}
        pack={pack} currency={currency} locale={locale} chart={accounts}
        today={journalDate.toString()} />)}

      <p aria-live="polite" className="sr-only">{localiseMessage(locale, announce)}</p>
      {section === "journal" && (<>
      <JournalToolbar readOnly={readOnly} locale={locale} status={status} problems={problems} currentEntry={currentEntry ?? null} entries={entries} accounts={accounts} lines={lines} focus={focus} journalDate={journalDate} lockDate={lockDate} currency={currency} role={role} moduleLocks={moduleLocks} savedAt={savedAt} idbStatus={idbStatus} dispatch={dispatch} focusCell={focusCell} addTaxLines={addTaxLines} setHelp={setHelp} post={post} newEntry={newEntry} reverseEntry={reverseEntry} exportBackup={exportBackup} restoreSnapshot={restoreSnapshot} importBackup={importBackup} setEntries={setEntries} setAnnounce={setAnnounce} record={record} setTemplates={setTemplates} attachFile={attachFile} setLockDate={setLockDate} setModuleLocks={setModuleLocks} setErrors={setErrors} />

      <JournalNotices rtl={rtl} locale={locale} entries={entries} lastExportAt={lastExportAt} storageKb={storageKb} templates={templates} attachments={attachments} readOnly={readOnly} status={status} journalDate={journalDate.toString()} lockDate={lockDate} issues={issues} errors={errors} dispatch={dispatch} setAnnounce={setAnnounce} setTemplates={setTemplates} setAttachments={setAttachments} focusCell={focusCell} jumpToError={jumpToError} />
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
              {fill(L("Posted #{seq}"), { seq: currentEntry.seq })}
            </div>
          )}
          {status === "queued" && (
            <div key="queued" aria-hidden
              className="stamp-anim pointer-events-none absolute end-64 top-8 z-10 rounded border-2 border-warning px-3 py-1 font-mono text-sm font-bold uppercase tracking-widest text-warning">
              {L("Queued")}
            </div>
          )}
        </>
        <div role="row" className="journal-head grid min-w-[38rem] grid-cols-[1.4fr_1.6fr_0.7fr_1fr_1fr_4.5rem] items-center gap-2 bg-paper-sunken px-3 text-xs font-medium text-ink-muted" style={{ height: "var(--row-height)" }}>
          {COLS.map((c) => <span key={c} role="columnheader" className={c === "Debit" || c === "Credit" ? "text-end" : ""}>{t(locale, c.toLowerCase() as MessageKey)}</span>)}
          <span role="columnheader" aria-label={L("Row actions")} />
        </div>
        {gridWindow.visible.map((line, i) => { const r = gridWindow.start + i; return (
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
                      <input maxLength={c >= 3 ? 64 : c === 1 ? 1000 : 200} data-edit-input aria-label={`${t(locale, "edit")} ${t(locale, COLS[c].toLowerCase() as MessageKey)}`} value={editText}
                        inputMode={c >= 3 ? "decimal" : c === 2 ? "text" : undefined}
                        autoCapitalize={c === 2 ? "characters" : undefined}
                        autoComplete="off" enterKeyHint="next"
                        onFocus={(e) => { const n = e.currentTarget.value.length; e.currentTarget.setSelectionRange(n, n); }}
                        onChange={(e) => { setEditText(e.target.value); setHighlight(-1); }}
                        onBlur={(e) => { if (gridRef.current?.contains(e.relatedTarget as Node)) return; if (commit()) setMode("nav"); }}
                        className={`w-full bg-paper px-1 outline-none shadow-[inset_0_0_0_2px_var(--accent)] ${c >= 3 ? "money" : ""}`} />
                      {c === 0 && suggestions.length > 0 && (
                        <ul role="listbox" aria-label={L("Account suggestions")}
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
              {L("Remove")}
            </button></span>
          </div>
        ); })}
      </div>
      {gridWindow.hidden > 0 && <p className="mt-2 text-xs text-ink-muted" role="note">{fill(L("Rows {from} to {to} of {total}. Move with arrow keys or Page Up and Page Down to reach every row."), { from: formatNumber(gridWindow.start + 1, locale), to: formatNumber(gridWindow.start + gridWindow.shown, locale), total: formatNumber(gridWindow.total, locale) })}</p>}
      <p className="mt-2 text-xs text-ink-muted"><>{L("Expressions like")} <code className="font-mono">120*1.1</code> {L("parse exactly. Excess precision is flagged, never rounded. Enter never silently picks the first account suggestion.")}</></p>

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
            setAnnounce(pluralText(locale, pastePreview.rows.length, "pastedRows"));
            setPastePreview(null);
            focusCell(focus.r, 0);
          }} />
      )}
      <ScreenPanels ctx={{ section, entries, accounts, draftLines: state.lines, currency, locale, documents, pack, profile, setProfile, country, setCountry, setCurrency, journalDate, bankLines, bankRules, items, activity, assets, budgets, projects, role, companyState, contacts, contactDetails, setContactDetails, recurringInvoices, dispatch, focusCell, setAnnounce, record, setEntries, setDocuments, setContacts, setAccounts, setBankLines, setBankRules, setItems, setAssets, setBudgets, setProjects, setRecurringInvoices, setRole, setStatus, setDraftId, setReversesSeq, setJournalDate, lockDate, setLockDate, moduleLocks, createDocument, postDocument, payDocument, exportEncryptedBooks, importEncryptedBooks, pushEncryptedRelay, pullEncryptedRelay, applySyncCommands: makeApplySyncCommands(entries, setEntries, lockDate, record, currency), AssetsPanel, BankPanel, BudgetsPanel, ProjectsPanel, RolesPanel, WorkflowPanel, SetupToolsPanel, SyncPanel, AuditExportPanel, BankRulesPanel, FxRevaluationPanel, CashflowPanel, ImportJournalPanel, CompaniesPanel, RemindersPanel, TimesheetPanel, LoanPanel, ReportPackPanel, RecurringPanel, PaymentLinkPanel, StatementPanel, ChartImportPanel, DemoSeedPanel, ExpenseClaimsPanel, MileagePanel, ReceivingPanel, PriceListPanel, BarcodeSearchPanel, PayslipPanel, LeavePanel, SuperPanel, TaxWorksheetPanel, UblPanel, PeppolPanel, SaftPanel, ReceiptPanel, CategorisePanel, ContactsChart, Documents, InventoryPanel, OpeningBalances, PayrollPanel, Reports, TrialBalance }} />
      {help && <HelpDialog locale={locale} onClose={() => setHelp(false)} />}
    </section>
  );
}
