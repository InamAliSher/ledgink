// SPDX-License-Identifier: Apache-2.0
import type { Dispatch, RefObject, SetStateAction } from "react";
import { accountLabel, type Account } from "../../core/accounts";
import type { JournalCommand, JournalLine } from "../../core/journal";
import type { EntryStatus, PostedEntry } from "../../core/ledger";
import type { WindowedList } from "../../core/list-cap";
import { fill, makeL, t, type Locale, type MessageKey } from "../../i18n/catalog";
import { COLS, type Col } from "./fixtures";

/** The journal entry grid: windowed rows, roving focus, inline
 *  editing and account suggestions. State and keyboard handling
 *  stay in JournalScreen; this renders the grid only. */
export function JournalGrid(props: {
  gridRef: RefObject<HTMLDivElement | null>;
  locale: Locale; status: EntryStatus; currentEntry: PostedEntry | null;
  gridWindow: WindowedList<JournalLine>; linesLength: number;
  focus: { r: number; c: Col }; mode: string; readOnly: boolean;
  editText: string; suggestions: Account[]; highlight: number;
  cellText: (line: JournalLine, c: Col) => string;
  onGridKeyDown: (e: React.KeyboardEvent) => void;
  onPasteText: (text: string) => void;
  dispatch: (action: JournalCommand) => void;
  setFocus: Dispatch<SetStateAction<{ r: number; c: Col }>>;
  setMode: (mode: "nav" | "edit") => void;
  setEditText: (text: string) => void;
  setHighlight: Dispatch<SetStateAction<number>>;
  setRecent: Dispatch<SetStateAction<string[]>>;
  focusCell: (r: number, c: Col, allowNewRow?: boolean) => void;
  commit: () => boolean;
}) {
  const { gridRef, locale, status, currentEntry, gridWindow, linesLength,
    focus, mode, readOnly, editText, suggestions, highlight, cellText,
    onGridKeyDown, onPasteText, dispatch, setFocus, setMode, setEditText,
    setHighlight, setRecent, focusCell, commit } = props;
  const L = makeL(locale);
  const lines = { length: linesLength };
  return (
  <div ref={gridRef} role="grid" aria-label={t(locale, "journalLines")} aria-rowcount={lines.length}
    className="journal-grid relative mt-4 overflow-x-auto rounded-lg border border-hairline bg-paper-raised"
    onKeyDown={onGridKeyDown}
    onPaste={(e) => {
      if (readOnly) return;
      const text = e.clipboardData.getData("text/plain");
      if (!text.includes("\t") && !text.includes("\n")) return;
      e.preventDefault();
      onPasteText(text);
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
                      {suggestions.slice(0, 8).map((a, i) => (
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
  );
}
