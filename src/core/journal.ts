// SPDX-License-Identifier: Apache-2.0
// Journal draft model + reducer. Pure TypeScript, zero React imports.
// Edits are commands, the same shape the future sync log will carry.
// Signed amountMinor: debit +, credit -. Two columns are presentation only.
import { proofTotals } from "./money";

export interface JournalLine {
  id: string;
  account: string;
  description: string;
  amountMinor: bigint;
  taxCode?: string | undefined;
  isTaxLine?: boolean | undefined;
  project?: string | undefined;
  accountId?: string | undefined;
  foreignMinor?: bigint | undefined;
  fxRate?: string | undefined;
}

export interface JournalState {
  lines: JournalLine[];
  past: JournalLine[][];
  future: JournalLine[][];
}

export type JournalCommand =
  | { type: "setAccount"; id: string; account: string }
  | { type: "setDescription"; id: string; description: string }
  | { type: "setAmount"; id: string; amountMinor: bigint }
  | { type: "setTax"; id: string; taxCode: string }
  | { type: "addLine"; line: JournalLine; afterId?: string | undefined }
  | { type: "removeLine"; id: string }
  | { type: "duplicateLine"; id: string; newId: string }
  | { type: "fillDifference"; id: string }
  | { type: "replaceAll"; lines: JournalLine[] }
  | { type: "undo" }
  | { type: "redo" };

const HISTORY_CAP = 100;

export function initialJournal(lines: JournalLine[]): JournalState {
  return { lines, past: [], future: [] };
}

function commit(state: JournalState, lines: JournalLine[]): JournalState {
  if (lines === state.lines) return state;
  return {
    lines,
    past: [...state.past.slice(-(HISTORY_CAP - 1)), state.lines],
    future: [],
  };
}

const mapLine = (lines: JournalLine[], id: string, fn: (l: JournalLine) => JournalLine) =>
  lines.map((l) => (l.id === id ? fn(l) : l));

export function journalReducer(state: JournalState, cmd: JournalCommand): JournalState {
  switch (cmd.type) {
    case "undo": {
      const prev = state.past[state.past.length - 1];
      if (!prev) return state;
      return { lines: prev, past: state.past.slice(0, -1), future: [state.lines, ...state.future] };
    }
    case "redo": {
      const [next, ...rest] = state.future;
      if (!next) return state;
      return { lines: next, past: [...state.past, state.lines], future: rest };
    }
    case "setAccount":
      return commit(state, mapLine(state.lines, cmd.id, (l) => ({ ...l, account: cmd.account })));
    case "setDescription":
      return commit(state, mapLine(state.lines, cmd.id, (l) => ({ ...l, description: cmd.description })));
    case "setAmount":
      return commit(state, mapLine(state.lines, cmd.id, (l) => ({ ...l, amountMinor: cmd.amountMinor })));
    case "setTax":
      return commit(state, mapLine(state.lines, cmd.id, (l) => ({ ...l, taxCode: cmd.taxCode || undefined })));
    case "addLine": {
      const idx = cmd.afterId ? state.lines.findIndex((l) => l.id === cmd.afterId) : -1;
      const lines = idx >= 0
        ? [...state.lines.slice(0, idx + 1), cmd.line, ...state.lines.slice(idx + 1)]
        : [...state.lines, cmd.line];
      return commit(state, lines);
    }
    case "removeLine":
      if (state.lines.length <= 1) return state;
      return commit(state, state.lines.filter((l) => l.id !== cmd.id));
    case "duplicateLine": {
      const idx = state.lines.findIndex((l) => l.id === cmd.id);
      const src = state.lines[idx];
      if (!src) return state;
      const copy = { ...src, id: cmd.newId };
      return commit(state, [...state.lines.slice(0, idx + 1), copy, ...state.lines.slice(idx + 1)]);
    }
    case "fillDifference": {
      // Alt+B, explicit only. Never silent auto-balance: the user asks,
      // this line takes whatever makes the journal balance.
      const others = state.lines.filter((l) => l.id !== cmd.id);
      const { difference } = proofTotals(others);
      return commit(state, mapLine(state.lines, cmd.id, (l) => ({ ...l, amountMinor: -difference })));
    }
    case "replaceAll":
      return commit(state, cmd.lines);
  }
}

export interface LineIssue { id: string; message: string }

export function validateLines(lines: readonly JournalLine[]): LineIssue[] {
  const issues: LineIssue[] = [];
  for (const line of lines) {
    if (!line.account.trim() && line.amountMinor !== 0n) {
      issues.push({ id: line.id, message: "Account is missing on a line with an amount" });
    }
    if (line.account.trim() && line.amountMinor === 0n) {
      issues.push({ id: line.id, message: "Amount is zero" });
    }
  }
  return issues;
}
