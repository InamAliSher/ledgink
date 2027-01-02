// SPDX-License-Identifier: Apache-2.0
// Per-command sync outbox producer. Every posted entry becomes one
// command carrying its parent head hash, so a receiver can verify
// ancestry before review. Money commands are never auto-merged;
// review/apply rules live in sync.ts.
import { MAX_SYNC_COMMANDS, type SyncCommand } from "./sync";
export function commandHeadHash(command: Omit<SyncCommand, "headHash">): string {
  const text = `${command.parentHash ?? ""}|${command.id}|${command.clock}|${command.kind}|${command.payload}`;
  let h1 = 0x811c9dc5; let h2 = 0x01000193;
  for (let i = 0; i < text.length; i++) {
    h1 = Math.imul(h1 ^ text.charCodeAt(i), 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ text.charCodeAt(text.length - 1 - i), 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, "0")}${h2.toString(16).padStart(8, "0")}`;
}
export interface OutboxEntry {
  date: string; currency: string;
  lines: { account: string; description: string; amountMinor: bigint }[];
}
export function produceEntryCommand(
  entry: OutboxEntry, opts: { id: string; device: string; clock: number; company: string; parentHash?: string | undefined },
): SyncCommand {
  const total = entry.lines.reduce((n, l) => n + l.amountMinor, 0n);
  if (entry.lines.length < 2 || entry.lines.length > 500 || total !== 0n) throw new Error("Outbox entry must balance");
  const base: Omit<SyncCommand, "headHash"> = {
    id: opts.id, device: opts.device, clock: opts.clock, kind: "post", company: opts.company,
    parentHash: opts.parentHash,
    payload: JSON.stringify({
      date: entry.date, currency: entry.currency,
      lines: entry.lines.map((l) => ({ account: l.account, description: l.description, amountMinor: l.amountMinor.toString() })),
    }),
  };
  return { ...base, headHash: commandHeadHash(base) };
}
/** Append to the outbox, deduplicating by id; returns the new head. */
export function enqueueCommand(outbox: readonly SyncCommand[], command: SyncCommand): SyncCommand[] {
  if (outbox.some((c) => c.id === command.id)) return [...outbox];
  if (outbox.length >= MAX_SYNC_COMMANDS) throw new Error("Command log is too large");
  return [...outbox, command].sort((a, b) => a.clock - b.clock || a.id.localeCompare(b.id));
}
export const outboxHead = (outbox: readonly SyncCommand[]): string | undefined =>
  outbox.length ? outbox[outbox.length - 1]!.headHash : undefined;
export const pendingSince = (outbox: readonly SyncCommand[], clock: number): SyncCommand[] =>
  outbox.filter((c) => c.clock > clock);
/** Ancestry: each command's parent must be the previous head, locally
 *  known, or absent only for the first command. Gaps are reported. */
export function checkAncestry(
  knownHeads: ReadonlySet<string>, incoming: readonly SyncCommand[],
): { ok: boolean; gaps: string[]; badHashes: string[] } {
  if (incoming.length > MAX_SYNC_COMMANDS) throw new Error("Command log is too large");
  const heads = new Set(knownHeads); const gaps: string[] = []; const badHashes: string[] = [];
  for (const command of [...incoming].sort((a, b) => a.clock - b.clock)) {
    if (command.headHash && command.headHash !== commandHeadHash(command)) badHashes.push(command.id);
    if (command.parentHash && !heads.has(command.parentHash)) gaps.push(command.id);
    if (command.headHash) heads.add(command.headHash);
  }
  return { ok: gaps.length === 0 && badHashes.length === 0, gaps, badHashes };
}
