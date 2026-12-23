import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import {
  Button, Calendar, CalendarCell, CalendarGrid, DateInput, DatePicker,
  DateSegment, Dialog, Heading, Label, Popover,
} from "react-aria-components";
import { formatMoney, parseMoney, proofTotals, type CurrencyCode } from "../../core/money";
import { initialJournal, journalReducer, validateLines, type JournalLine } from "../../core/journal";
import { accountLabel, rankAccounts, SEED_ACCOUNTS, type Account } from "../../core/accounts";
import { uuidv7 } from "../../core/id";
import {
  postEntry, postingProblems, reversalLines, verifyChain,
  type EntryStatus, type PostedEntry,
} from "../../core/ledger";
import { COUNTRY_PACKS, computeTaxLines, packFor } from "../../core/tax";
import { applyPaste, parsePaste, type PastePreview } from "../../core/paste";
import { deserializeState, serializeState, STORAGE_KEY } from "../../core/storage";
import { getLocalTimeZone, parseDate, today, type CalendarDate } from "@internationalized/date";
import { accountBalances } from "../../core/ledger";
import { spring } from "../../motion/tokens";

const COLS = ["Account", "Description", "Tax", "Debit", "Credit"] as const;
type Col = 0 | 1 | 2 | 3 | 4;
const blank = (): JournalLine => ({ id: uuidv7(), account: "", description: "", amountMinor: 0n });
const seed: JournalLine[] = [
  { id: uuidv7(), account: "5000 Rent", description: "Office rent — December", amountMinor: 8500000n },
  { id: uuidv7(), account: "1010 Bank — Main", description: "", amountMinor: -8500000n },
  blank(),
];

function twentyLines(): JournalLine[] {
  const lines: JournalLine[] = [];
  for (let i = 0; i < 10; i++) {
    const amount = BigInt((i + 1) * 125000);
    lines.push({ id: uuidv7(), account: SEED_ACCOUNTS[i % SEED_ACCOUNTS.length] ? accountLabel(SEED_ACCOUNTS[(i + 4) % SEED_ACCOUNTS.length]!) : "", description: `Line ${i * 2 + 1}`, amountMinor: amount });
    lines.push({ id: uuidv7(), account: "1010 Bank — Main", description: `Line ${i * 2 + 2}`, amountMinor: -amount });
  }
  return lines;
}

export function JournalScreen({ locale }: { locale: string }) {
  const rtl = locale === "ur-PK";
  const [saved] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? deserializeState(raw) : null;
    } catch { return null; }
  });
  const [state, dispatch] = useReducer(journalReducer, undefined,
    () => initialJournal(saved?.lines.length ? saved.lines : seed));
  const [accounts, setAccounts] = useState<Account[]>(saved?.accounts.length ? saved.accounts : SEED_ACCOUNTS);
  const [recent, setRecent] = useState<string[]>(saved?.recent ?? []);
  const [savedAt, setSavedAt] = useState(saved?.savedAt ?? "");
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
  const [pastePreview, setPastePreview] = useState<PastePreview | null>(null);
  const [pasteConfirmErrors, setPasteConfirmErrors] = useState(false);
  const pack = packFor(country);

  // Autosave: every change lands in local storage, debounced. Queued
  // restores as draft, never as posted.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const json = serializeState({
          lines: state.lines, entries, accounts, recent, country, currency,
          date: journalDate.toString(), status, draftId, reversesSeq,
        });
        localStorage.setItem(STORAGE_KEY, json);
        setSavedAt(new Date().toISOString());
      } catch { /* storage full or blocked: draft stays in memory */ }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [state.lines, entries, accounts, recent, country, currency, journalDate, status, draftId, reversesSeq]);

  const exportBackup = () => {
    const json = serializeState({
      lines: state.lines, entries, accounts, recent, country, currency,
      date: journalDate.toString(), status, draftId, reversesSeq,
    });
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `ledgink-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setAnnounce("Backup exported");
  };

  const importBackup = (file: File) => {
    void file.text().then((text) => {
      const restored = deserializeState(text);
      if (!restored) { setAnnounce("That file is not a Ledgink backup"); return; }
      setAccounts(restored.accounts.length ? restored.accounts : SEED_ACCOUNTS);
      setRecent(restored.recent);
      setCountry(restored.country);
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

  const post = () => {
    if (readOnly) return;
    if (problems.length) { setAnnounce(`Cannot post: ${problems[0]}`); return; }
    setStatus("queued");
    setAnnounce("Queued in the local outbox. Not posted yet.");
    // Honest queued state: the entry sits in the outbox, then the local
    // ledger accepts it. No server exists yet and the UI says so.
    window.setTimeout(() => {
      void postEntry(entries, {
        id: draftId, idempotencyKey: draftId, date: journalDate.toString(), currency, lines, reversesSeq,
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
    <section aria-label="Journal entry" className="mx-auto max-w-5xl p-3 sm:p-6">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <h1 className="text-xl font-semibold">Journal entry</h1>
          <p className="text-sm text-ink-muted">{status === "draft" ? "Draft" : status === "queued" ? "Queued in local outbox · not posted yet" : `Posted${currentEntry ? ` #${currentEntry.seq}` : ""} · read-only`} · Local only · not server-confirmed{reversesSeq ? ` · reverses #${reversesSeq}` : ""} · {mode === "edit" ? "Editing" : "Navigating"} row {focus.r + 1}, {COLS[focus.c]}</p>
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
        <span className="rounded-full border border-hairline px-2 py-0.5 text-xs">Period: open</span>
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
          <div className="absolute end-0 z-20 mt-1 flex w-52 flex-col gap-1 rounded-lg border border-hairline bg-paper-raised p-2 shadow-lg">
            <button className="rounded px-2 py-1 text-start hover:bg-accent-soft" onClick={exportBackup}>Export backup</button>
            <label className="cursor-pointer rounded px-2 py-1 hover:bg-accent-soft">
              Import backup
              <input type="file" accept="application/json" className="sr-only" aria-label="Import backup"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) importBackup(f); e.target.value = ""; }} />
            </label>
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

      {(issues.length > 0 || Object.keys(errors).length > 0) && (
        <div role="alert" className="mt-3 rounded-lg border border-warning/50 bg-paper-raised px-4 py-2 text-sm">
          {[...Object.values(errors), ...issues.map((i) => i.message)].slice(0, 4).map((msg, i) => (
            <p key={i} className="text-proof-bad">{msg}</p>
          ))}
          <button className="mt-1 text-xs underline" onClick={jumpToError}>Jump to error (F8)</button>
        </div>
      )}

      <div ref={gridRef} role="grid" aria-label="Journal lines" aria-rowcount={lines.length}
        className="relative mt-4 overflow-x-auto rounded-lg border border-hairline bg-paper-raised"
        onKeyDown={onGridKeyDown}
        onPaste={(e) => {
          if (readOnly) return;
          const text = e.clipboardData.getData("text/plain");
          if (!text.includes("\t") && !text.includes("\n")) return;
          e.preventDefault();
          setPasteConfirmErrors(false); setPastePreview(parsePaste(text, currency));
        }}>
        <AnimatePresence>
          {status === "posted" && currentEntry && (
            <m.div key={`stamp-${currentEntry.seq}`} aria-hidden
              className="pointer-events-none absolute end-64 top-8 z-10 -rotate-6 rounded border-2 border-proof-ok px-3 py-1 font-mono text-sm font-bold uppercase tracking-widest text-proof-ok"
              initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 0.9 }} exit={{ opacity: 0 }}
              transition={spring.stamp}>
              Posted #{currentEntry.seq}
            </m.div>
          )}
          {status === "queued" && (
            <m.div key="queued" aria-hidden
              className="pointer-events-none absolute end-64 top-8 z-10 -rotate-6 rounded border-2 border-warning px-3 py-1 font-mono text-sm font-bold uppercase tracking-widest text-warning"
              initial={{ opacity: 0 }} animate={{ opacity: 0.9 }} exit={{ opacity: 0 }}>
              Queued
            </m.div>
          )}
        </AnimatePresence>
        <div role="row" className="grid min-w-[36rem] grid-cols-[1.4fr_1.6fr_0.7fr_1fr_1fr_2rem] items-center gap-2 bg-paper-sunken px-3 text-xs font-medium text-ink-muted" style={{ height: "var(--row-height)" }}>
          {COLS.map((c) => <span key={c} role="columnheader" className={c === "Debit" || c === "Credit" ? "text-end" : ""}>{c}</span>)}
          <span role="columnheader" aria-label="Row actions" />
        </div>
        {lines.map((line, r) => (
          <div key={line.id} role="row" aria-rowindex={r + 1}
            className="grid min-w-[36rem] grid-cols-[1.4fr_1.6fr_0.7fr_1fr_1fr_2rem] items-center gap-2 border-t border-hairline px-3"
            style={{ minHeight: "var(--row-height)" }}>
            {([0, 1, 2, 3, 4] as Col[]).map((c) => {
              const isFocus = focus.r === r && focus.c === c;
              const editing = isFocus && mode === "edit";
              return (
                <div key={c} role="gridcell" data-cell={`${r}-${c}`}
                  aria-label={`Row ${r + 1} ${COLS[c]}${cellText(line, c) ? `: ${cellText(line, c)}` : ""}`}
                  tabIndex={isFocus ? 0 : -1}
                  onFocus={() => { if (mode === "nav") setFocus({ r, c }); }}
                  onClick={() => focusCell(r, c)}
                  onDoubleClick={() => { setFocus({ r, c }); setEditText(cellText(line, c)); setMode("edit"); }}
                  className={`relative min-w-0 rounded px-1 text-sm outline-none ${c >= 3 ? "money" : ""} ${isFocus && mode === "nav" ? "shadow-[inset_0_0_0_2px_var(--accent)]" : ""}`}>
                  {editing ? (
                    <>
                      <input data-edit-input aria-label={`Edit ${COLS[c]}`} value={editText}
                        onFocus={(e) => { const n = e.currentTarget.value.length; e.currentTarget.setSelectionRange(n, n); }}
                        onChange={(e) => { setEditText(e.target.value); setHighlight(-1); }}
                        onBlur={(e) => { if (gridRef.current?.contains(e.relatedTarget as Node)) return; if (commit()) setMode("nav"); }}
                        className={`w-full bg-paper px-1 outline-none shadow-[inset_0_0_0_2px_var(--accent)] ${c >= 3 ? "money" : ""}`} />
                      {c === 0 && suggestions.length > 0 && (
                        <ul role="listbox" aria-label="Account suggestions"
                          className="absolute start-0 top-full z-20 mt-1 w-72 rounded-lg border border-hairline bg-paper-raised p-1 shadow-lg">
                          {suggestions.map((a, i) => (
                            <li key={accountLabel(a)} role="option" aria-selected={i === highlight}
                              className={`cursor-pointer rounded px-2 py-1 text-sm ${i === highlight ? "bg-accent-soft" : ""}`}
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
            <span role="gridcell"><button aria-label={`Delete row ${r + 1}`} tabIndex={-1}
              className="text-ink-muted hover:text-proof-bad"
              onClick={() => { dispatch({ type: "removeLine", id: line.id }); focusCell(Math.min(r, lines.length - 2), focus.c); }}>
              ×
            </button></span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-ink-muted">Expressions like <code className="font-mono">120*1.1</code> parse exactly. Excess precision is flagged, never rounded. Enter never silently picks the first account suggestion.</p>
      <p aria-live="polite" className="sr-only">{announce}</p>

      <ProofBar totals={totals} currency={currency} locale={locale} valid={valid}
        statusLabel={status === "draft" ? "Draft · Local" : status === "queued" ? "Queued · Local outbox" : "Posted · Local ledger"} />

      {entries.length > 0 && (
        <section aria-label="Posted entries" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-semibold">Posted entries</h2>
            <button className="text-xs underline" onClick={() => {
              void verifyChain(entries).then((r) =>
                setChainResult(r.ok ? `Chain verified: ${entries.length} entries, hashes link` : `Chain broken at entry ${r.brokenAtSeq}`));
            }}>Verify hash chain</button>
            {chainResult && <span className="text-xs text-proof-ok">{chainResult}</span>}
          </div>
          <ul className="mt-2 space-y-1 text-sm">
            {entries.map((entry) => (
              <li key={entry.seq} className="flex flex-wrap items-center gap-x-3">
                <span className="font-mono">#{entry.seq}</span>
                <span className="text-ink-muted">{entry.date}</span>
                <span>{entry.lines[0]?.account} · {entry.lines.length} lines</span>
                {entry.reversesSeq && <span className="text-ink-muted">reverses #{entry.reversesSeq}</span>}
                <span className="money">{formatMoney(proofTotals(entry.lines).debit, currency, locale)}</span>
                <span className="font-mono text-xs text-ink-muted" title={entry.hash}>{entry.hash.slice(0, 12)}…</span>
                <button className="ms-auto text-xs underline" onClick={() => reverseEntry(entry)}>Reverse</button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-ink-muted">Posted entries never edit. Corrections post as reversals, and every hash links to the one before it.</p>
        </section>
      )}

      {pastePreview && (
        <div className="fixed inset-0 z-30 grid place-items-center bg-black/30" onClick={() => setPastePreview(null)}>
          <div role="dialog" aria-label="Paste preview" className="max-h-[80vh] w-[42rem] overflow-auto rounded-lg border border-hairline bg-paper-raised p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-semibold">Paste preview</h2>
            <p className="mt-1 text-sm text-ink-muted">
              {pastePreview.rows.length} rows from row {focus.r + 1}.
              {pastePreview.errorCount ? ` ${pastePreview.errorCount} cell errors, shown below. Nothing applies until you confirm.` : " No errors."}
            </p>
            <table className="mt-3 w-full text-sm">
              <thead><tr className="text-start text-xs text-ink-muted"><th>Account</th><th>Description</th><th>Tax</th><th className="text-end">Debit</th><th className="text-end">Credit</th></tr></thead>
              <tbody>
                {pastePreview.rows.map((row, i) => (
                  <tr key={i} className="border-t border-hairline">
                    <td>{row.account}</td><td>{row.description}</td><td>{row.taxCode}</td>
                    <td className="money">{row.debit ? formatMoney(row.debit, currency, locale) : ""}</td>
                    <td className="money">{row.credit ? formatMoney(row.credit, currency, locale) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {pastePreview.rows.flatMap((r) => r.errors).map((err, i) => (
              <p key={i} className="mt-1 text-sm text-proof-bad">{err}</p>
            ))}
            <div className="mt-4 flex gap-2">
              <button autoFocus className="rounded-md bg-accent px-4 py-1 font-medium text-on-accent"
                onClick={() => {
                  if (pastePreview.errorCount > 0 && !pasteConfirmErrors) {
                    setPasteConfirmErrors(true);
                    return;
                  }
                  dispatch({ type: "replaceAll", lines: applyPaste(lines, focus.r, pastePreview, uuidv7) });
                  setAnnounce(`Pasted ${pastePreview.rows.length} rows`);
                  setPastePreview(null);
                  focusCell(focus.r, 0);
                }}>{pastePreview.errorCount > 0 && !pasteConfirmErrors ? `Apply with ${pastePreview.errorCount} errors?` : "Apply paste"}</button>
              <button className="rounded-md border border-hairline px-3 py-1" onClick={() => setPastePreview(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {entries.length > 0 && (
        <section aria-label="Trial balance" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
          <h2 className="text-sm font-semibold">Trial balance <span className="font-normal text-ink-muted">from posted entries</span></h2>
          <ul className="mt-2 space-y-1 text-sm">
            {[...accountBalances(entries)].sort(([a], [b]) => a.localeCompare(b)).map(([account, balance]) => (
              <li key={account} className="flex items-center gap-3">
                <span>{account}</span>
                <span className="money ms-auto">{balance < 0n ? `(${formatMoney(-balance, currency, locale)})` : formatMoney(balance, currency, locale)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 border-t border-hairline pt-2 text-xs text-ink-muted">
            Debits equal credits across the ledger:{" "}
            {[...accountBalances(entries).values()].reduce((n, b) => n + b, 0n) === 0n ? "yes, net zero" : "NO, investigate"}
          </p>
        </section>
      )}

      {help && (
        <div className="fixed inset-0 z-30 grid place-items-center bg-black/30" onClick={() => setHelp(false)}>
          <div role="dialog" aria-label="Keyboard shortcuts" className="w-96 rounded-lg border border-hairline bg-paper-raised p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-semibold">Keyboard shortcuts</h2>
            <dl className="mt-3 space-y-1 text-sm">
              {[["Arrows / Tab", "Move between cells"], ["Type / Enter / F2", "Edit cell"], ["Enter (editing)", "Commit, move down"], ["Tab (editing)", "Commit, move next"], ["Esc", "Cancel edit"], ["Alt+B", "Fill balancing amount on this line"], ["Alt+D", "Duplicate line"], ["Alt+C", "Create account from typed text"], ["Alt+Enter", "Add line below"], ["Alt+T", "Add tax lines from pack"], ["Ctrl+V", "Paste rows with preview"], ["F8", "Jump to next error"], ["Ctrl+Z / Ctrl+Y", "Undo / redo"], ["Delete", "Clear cell"]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4"><dt className="font-mono text-xs">{k}</dt><dd className="text-ink-muted">{v}</dd></div>
              ))}
            </dl>
            <button autoFocus className="mt-4 rounded-md border border-hairline px-3 py-1 text-sm" onClick={() => setHelp(false)}>Close</button>
          </div>
        </div>
      )}
    </section>
  );
}

export function ProofBar({ totals, currency, locale, valid, statusLabel = "Draft · Local" }: {
  totals: ReturnType<typeof proofTotals>; currency: CurrencyCode; locale: string; valid: boolean; statusLabel?: string;
}) {
  return (
    <div aria-live="polite" className="sticky bottom-3 z-10 mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 overflow-hidden rounded-lg border border-hairline bg-paper-raised px-4 py-3 shadow-md">
      <AnimatePresence>
        {totals.balanced && (
          <m.span key="trace" aria-hidden className="absolute inset-x-0 top-0 h-0.5 origin-left bg-proof-ok rtl:origin-right"
            initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} exit={{ opacity: 0 }} transition={spring.settle} />
        )}
      </AnimatePresence>
      <span className="text-sm">Debit <strong className="money">{formatMoney(totals.debit, currency, locale)}</strong></span>
      <span className="text-sm">Credit <strong className="money">{formatMoney(totals.credit, currency, locale)}</strong></span>
      <span className="text-sm">Difference <strong className="money">{formatMoney(totals.difference, currency, locale)}</strong></span>
      <span className={`ms-auto inline-flex items-center gap-1.5 text-sm font-medium ${totals.balanced ? "text-proof-ok" : "text-proof-bad"}`}>
        {totals.balanced ? "✓ Balanced" : "✕ Unbalanced"}
      </span>
      <span className="text-xs text-ink-muted">{valid ? "Valid" : "Needs attention"} · {statusLabel}</span>
    </div>
  );
}
