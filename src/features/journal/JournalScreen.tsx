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
import { spring } from "../../motion/tokens";

const COLS = ["Account", "Description", "Debit", "Credit"] as const;
type Col = 0 | 1 | 2 | 3;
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
  const [state, dispatch] = useReducer(journalReducer, undefined, () => initialJournal(seed));
  const [accounts, setAccounts] = useState<Account[]>(SEED_ACCOUNTS);
  const [recent, setRecent] = useState<string[]>([]);
  const [currency] = useState<CurrencyCode>("PKR");
  const [focus, setFocus] = useState<{ r: number; c: Col }>({ r: 0, c: 0 });
  const [mode, setMode] = useState<"nav" | "edit">("nav");
  const [editText, setEditText] = useState("");
  const [highlight, setHighlight] = useState(-1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [help, setHelp] = useState(false);
  const [announce, setAnnounce] = useState("");
  const gridRef = useRef<HTMLDivElement>(null);
  const lines = state.lines;
  const totals = useMemo(() => proofTotals(lines), [lines]);
  const issues = useMemo(() => validateLines(lines), [lines]);
  const valid = issues.length === 0 && Object.keys(errors).length === 0;
  // Keep DOM focus glued to the logical focus after every render, so rapid
  // key repeat and newly added rows never lose the caret.
  useEffect(() => {
    if (mode === "nav") {
      const el = gridRef.current?.querySelector<HTMLElement>(`[data-cell="${focus.r}-${focus.c}"]`);
      if (el && document.activeElement !== el && gridRef.current?.contains(document.activeElement)) el.focus();
    }
  }, [focus, mode, lines.length]);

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
    const abs = line.amountMinor < 0n ? -line.amountMinor : line.amountMinor;
    const show = c === 2 ? line.amountMinor > 0n : line.amountMinor < 0n;
    return show ? formatMoney(abs, currency, locale) : "";
  };

  const startEdit = (initial?: string) => {
    const line = lines[focus.r];
    if (!line) return;
    setEditText(initial ?? cellText(line, focus.c));
    setHighlight(-1);
    setMode("edit");
  };

  const commit = (): boolean => {
    const line = lines[focus.r];
    if (!line) return true;
    if (focus.c === 0) {
      const chosen = highlight >= 0 && suggestions[highlight]
        ? accountLabel(suggestions[highlight]!) : editText.trim();
      dispatch({ type: "setAccount", id: line.id, account: chosen });
      if (chosen) setRecent((r) => [chosen, ...r.filter((x) => x !== chosen)].slice(0, 10));
      return true;
    }
    if (focus.c === 1) {
      dispatch({ type: "setDescription", id: line.id, description: editText });
      return true;
    }
    const side = focus.c === 2 ? 1n : -1n;
    if (!editText.trim()) {
      dispatch({ type: "setAmount", id: line.id, amountMinor: 0n });
      setErrors((e) => { const n = { ...e }; delete n[line.id]; return n; });
      return true;
    }
    const parsed = parseMoney(editText, currency);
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
    if (c > 3) { c = 0; r += 1; }
    if (c < 0) { c = 3; r -= 1; }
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
      focusCell(r, errors[nextId!] ? 2 : 0);
      setAnnounce(errors[nextId!] ?? issues.find((i) => i.id === nextId)?.message ?? "Error");
    }
  };

  const onGridKeyDown = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return; // IME guard first
    const line = lines[focus.r];
    // Shortcuts bind on event.code, never event.key (Urdu/Arabic layouts).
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

    if (mode === "edit") {
      // Rapid typing can outrun the edit input mounting; never drop a key.
      if (!(e.target instanceof HTMLInputElement) && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setEditText((t) => t + e.key);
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
      case "End": e.preventDefault(); focusCell(focus.r, 3); break;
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
    <section aria-label="Journal entry" className="mx-auto max-w-5xl p-6">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <h1 className="text-xl font-semibold">Journal entry</h1>
          <p className="text-sm text-ink-muted">Draft · Local only · not server-confirmed · {mode === "edit" ? "Editing" : "Navigating"} row {focus.r + 1}, {COLS[focus.c]}</p>
        </div>
        <DatePicker aria-label="Journal date" className="ms-auto">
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
                <CalendarGrid>{(d) => <CalendarCell date={d} className="size-8 rounded text-center text-sm leading-8 hover:bg-accent-soft data-[selected]:bg-accent data-[selected]:text-white" />}</CalendarGrid>
              </Calendar>
            </Dialog>
          </Popover>
        </DatePicker>
        <span className="rounded-full border border-hairline px-2 py-0.5 text-xs">Period: open</span>
        <span className="rounded-full border border-hairline px-2 py-0.5 text-xs">{currency}</span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <button className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft"
          onClick={() => { dispatch({ type: "addLine", line: blank(), afterId: lines[focus.r]?.id }); focusCell(focus.r + 1, 0, true); }}>
          Add line <kbd className="text-xs text-ink-muted">Alt+Enter</kbd>
        </button>
        <button className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft"
          onClick={() => { setErrors({}); dispatch({ type: "replaceAll", lines: twentyLines() }); focusCell(0, 0); }}>
          Load 20-line fixture
        </button>
        <button className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft" onClick={() => setHelp(true)}>
          Shortcuts <kbd className="text-xs text-ink-muted">?</kbd>
        </button>
        <span className="ms-auto self-center text-xs text-ink-muted">Arrows move · type to edit · Alt+B balance · Alt+D duplicate · Alt+C create account · F8 next error</span>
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
        className="relative mt-4 overflow-visible rounded-lg border border-hairline bg-paper-raised"
        onKeyDown={onGridKeyDown}>
        <div role="row" className="grid grid-cols-[1.4fr_1.6fr_1fr_1fr_2rem] items-center gap-2 bg-paper-sunken px-3 text-xs font-medium text-ink-muted" style={{ height: "var(--row-height)" }}>
          {COLS.map((c) => <span key={c} className={c === "Debit" || c === "Credit" ? "text-end" : ""}>{c}</span>)}
          <span aria-hidden />
        </div>
        {lines.map((line, r) => (
          <div key={line.id} role="row" aria-rowindex={r + 1}
            className="grid grid-cols-[1.4fr_1.6fr_1fr_1fr_2rem] items-center gap-2 border-t border-hairline px-3"
            style={{ minHeight: "var(--row-height)" }}>
            {([0, 1, 2, 3] as Col[]).map((c) => {
              const isFocus = focus.r === r && focus.c === c;
              const editing = isFocus && mode === "edit";
              return (
                <div key={c} role="gridcell" data-cell={`${r}-${c}`}
                  aria-label={`Row ${r + 1} ${COLS[c]}${cellText(line, c) ? `: ${cellText(line, c)}` : ""}`}
                  tabIndex={isFocus ? 0 : -1}
                  onFocus={() => { if (mode === "nav") setFocus({ r, c }); }}
                  onClick={() => focusCell(r, c)}
                  onDoubleClick={() => { setFocus({ r, c }); setEditText(cellText(line, c)); setMode("edit"); }}
                  className={`relative min-w-0 rounded px-1 text-sm outline-none ${c >= 2 ? "money" : ""} ${isFocus && mode === "nav" ? "shadow-[inset_0_0_0_2px_var(--accent)]" : ""}`}>
                  {editing ? (
                    <>
                      <input autoFocus aria-label={`Edit ${COLS[c]}`} value={editText}
                        onChange={(e) => { setEditText(e.target.value); setHighlight(-1); }}
                        onBlur={() => { if (commit()) setMode("nav"); }}
                        className={`w-full bg-paper px-1 outline-none shadow-[inset_0_0_0_2px_var(--accent)] ${c >= 2 ? "money" : ""}`} />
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
            <button aria-label={`Delete row ${r + 1}`} tabIndex={-1}
              className="text-ink-muted hover:text-proof-bad"
              onClick={() => { dispatch({ type: "removeLine", id: line.id }); focusCell(Math.min(r, lines.length - 2), focus.c); }}>
              ×
            </button>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-ink-muted">Expressions like <code className="font-mono">120*1.1</code> parse exactly. Excess precision is flagged, never rounded. Enter never silently picks the first account suggestion.</p>
      <p aria-live="polite" className="sr-only">{announce}</p>

      <ProofBar totals={totals} currency={currency} locale={locale} valid={valid} />

      {help && (
        <div className="fixed inset-0 z-30 grid place-items-center bg-black/30" onClick={() => setHelp(false)}>
          <div role="dialog" aria-label="Keyboard shortcuts" className="w-96 rounded-lg border border-hairline bg-paper-raised p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-semibold">Keyboard shortcuts</h2>
            <dl className="mt-3 space-y-1 text-sm">
              {[["Arrows / Tab", "Move between cells"], ["Type / Enter / F2", "Edit cell"], ["Enter (editing)", "Commit, move down"], ["Tab (editing)", "Commit, move next"], ["Esc", "Cancel edit"], ["Alt+B", "Fill balancing amount on this line"], ["Alt+D", "Duplicate line"], ["Alt+C", "Create account from typed text"], ["Alt+Enter", "Add line below"], ["F8", "Jump to next error"], ["Ctrl+Z / Ctrl+Y", "Undo / redo"], ["Delete", "Clear cell"]].map(([k, v]) => (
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

export function ProofBar({ totals, currency, locale, valid }: {
  totals: ReturnType<typeof proofTotals>; currency: CurrencyCode; locale: string; valid: boolean;
}) {
  return (
    <div aria-live="polite" className="relative mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 overflow-hidden rounded-lg border border-hairline bg-paper-raised px-4 py-3">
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
      <span className="text-xs text-ink-muted">{valid ? "Valid" : "Needs attention"} · Draft · Local</span>
    </div>
  );
}
