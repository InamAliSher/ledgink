// SPDX-License-Identifier: Apache-2.0
import { capList } from "../../core/list-cap";
import { ListCapNote } from "../../ui/ListCapNote";
import { fill, joinLocalised, localiseMessage, makeL, errorAnnouncement } from "../../i18n/catalog";
import { pluralText } from "../../i18n/plurals";
import { formatList, formatNumber } from "../../core/dates";
import { useState } from "react";
import {
  applyCommandDecisions, MAX_COMMAND_LOG_CHARS, parseCommandLog, reviewCommands,
  type CommandReview, type SyncCommand,
  encryptSyncText, decryptSyncText, parseEnvelopeText,
} from "../../core/sync";
import { checkAncestry, enqueueCommand, outboxHead, produceEntryCommand } from "../../core/outbox";
import { AT_REST_KEY, collectLockable, parseLockedPayload, serializeLockedPayload } from "../../core/at-rest";
import { idbClearAll, idbExportAll, idbImportAll } from "../../core/idb";
import { clearAttachmentBlobs } from "../../core/attachments-idb";

function loadAccepted(company: string): SyncCommand[] {
  try { return parseCommandLog(localStorage.getItem(`ledgink.acceptedCommands.${company}`) ?? "[]"); }
  catch { return []; }
}

export function SyncPanel({ onExport, onImport, onPushRelay, onPullRelay, onApplyCommands, entries = [], locale = "en-AU", company = "", role = "owner" }: {
  company?: string; role?: string;
  entries?: readonly { seq: number; date: string; currency: string; lines: readonly { account: string; description: string; amountMinor: bigint }[] }[];
  onApplyCommands?: ((commands: SyncCommand[]) => Promise<{ posted: number; skipped: number }>) | undefined;
  locale?: string;
  onExport: (passphrase: string) => Promise<void>;
  onImport: (file: File, passphrase: string) => Promise<void>;
  onPushRelay: (server: string, token: string, passphrase: string) => Promise<void>;
  onPullRelay: (server: string, token: string, passphrase: string) => Promise<void>;
}) {
  const [passphrase, setPassphrase] = useState("");
  const [status, setStatus] = useState("");
  const [server, setServer] = useState("");
  const [token, setToken] = useState("");
  const ready = passphrase.length >= 8;
  const [accepted, setAccepted] = useState<SyncCommand[]>(() => loadAccepted(company));
  const [incomingText, setIncomingText] = useState("");
  const [reviews, setReviews] = useState<CommandReview[]>([]);
  const [decisions, setDecisions] = useState<Record<string, "accept" | "reject">>({});
  const L = makeL(locale);
  return (
    <section aria-label={L("Encrypted sync file")} className="mt-4 rounded-xl border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{L("Encrypted sync file")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        {L("Move these books to another device as ciphertext only. The passphrase never leaves this device and cannot be recovered.")}
      </p>
      <label className="mt-3 block text-sm">{L("Sync passphrase")}
        <input maxLength={1024} type="password" autoComplete="new-password" value={passphrase}
          onChange={(e) => setPassphrase(e.target.value)}
          className="ms-2 rounded-md border border-hairline bg-paper px-2 py-1" />
      </label>
      {!ready && <p className="mt-1 text-xs text-ink-muted">{fill(L("Use at least {count} characters to enable export, import and relay."), { count: formatNumber(8, locale) })}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button disabled={!ready} className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-on-accent"
          onClick={() => void onExport(passphrase)
            .then(() => setStatus(L("Encrypted sync file downloaded")))
            .catch((err: Error) => setStatus(errorAnnouncement(err)))}>
          {L("Export encrypted books")}
        </button>
        <label className={`rounded-md border border-hairline px-3 py-1.5 text-sm ${ready ? "" : "opacity-50"}`}>
          {L("Import encrypted books")}
          <input type="file" accept=".json,application/json" disabled={!ready} className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              void onImport(file, passphrase)
                .then(() => setStatus(L("Encrypted books imported")))
                .catch(() => setStatus(L("Import refused: wrong passphrase or not a Ledgink sync file")));
              e.target.value = "";
            }} />
        </label>
      </div>
      <div className="mt-4 border-t border-hairline pt-3">
        <p className="text-sm font-medium">{L("Encryption at rest on this device (optional)")}</p>
        <p className="mt-1 text-xs text-ink-muted">{L("Books are plain text in this browser by default. Lock creates a passphrase-encrypted copy on this device and removes the plain-text state keys; unlock restores them. If you forget the passphrase, the locked copy cannot be recovered — export a backup first.")}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button disabled={!ready} className="rounded-md border border-hairline px-3 py-1.5 text-sm"
            onClick={() => void (async () => {
              let encryptedStored = false;
              try {
                if (localStorage.getItem(AT_REST_KEY) !== null) {
                  setStatus(L("Locked books already exist on this device. Unlock them before locking again."));
                  return;
                }
                const local = collectLockable(localStorage);
                const idb = await idbExportAll();
                if (!Object.keys(local).length && !Object.keys(idb.bundles).length) {
                  setStatus(L("No plain-text books found to lock.")); return;
                }
                if (!window.confirm(L("Lock these books? Plain-text state will be removed from this browser. Export a backup first if unsure."))) return;
                const payload = serializeLockedPayload({
                  v: 2, local, idbBundles: idb.bundles, idbEntries: idb.entries,
                });
                const envelope = JSON.stringify(await encryptSyncText(payload, passphrase));
                localStorage.setItem(AT_REST_KEY, envelope);
                if (localStorage.getItem(AT_REST_KEY) !== envelope) {
                  try { localStorage.removeItem(AT_REST_KEY); } catch { /* best effort */ }
                  setStatus(L("Locking failed. Nothing was locked; your plain-text books are unchanged."));
                  return;
                }
                encryptedStored = true;
                // The encrypted copy is stored and verified first; only
                // then is every plain copy removed, IndexedDB and
                // attachment blobs too.
                await idbClearAll();
                await clearAttachmentBlobs();
                Object.keys(local).forEach((k) => localStorage.removeItem(k));
                setStatus(L("Books locked on this device. Reload shows a fresh start until you unlock here."));
              } catch {
                // Never surface a raw storage error. Before the verified
                // encrypted copy exists, plain books are untouched (and
                // any partial locked copy is removed); after it, the
                // locked copy is the safe one and plain removal can be
                // retried by unlocking and locking again.
                if (!encryptedStored) {
                  try { localStorage.removeItem(AT_REST_KEY); } catch { /* best effort */ }
                  setStatus(L("Locking failed. Nothing was locked; your plain-text books are unchanged."));
                } else {
                  setStatus(L("Books are locked, but some plain-text copies could not be removed. Unlock, then lock again."));
                }
              }
            })()}>
            {L("Lock books on this device")}</button>
          <button disabled={!ready} className="rounded-md border border-hairline px-3 py-1.5 text-sm"
            onClick={() => void (async () => {
              // Decrypt first: only this phase may report a wrong
              // passphrase. A later restore/storage failure is a
              // different, retryable problem and keeps the locked copy.
              let payload;
              try {
                const raw = localStorage.getItem(AT_REST_KEY);
                if (!raw || raw.length > 70_000_000) { setStatus(L("No locked books on this device.")); return; }
                const envelope = parseEnvelopeText(raw);
                payload = envelope ? parseLockedPayload(
                  await decryptSyncText(envelope, passphrase)) : null;
                if (!payload) {
                  setStatus(L("Unlock refused: wrong passphrase."));
                  return;
                }
              } catch {
                setStatus(L("Unlock refused: wrong passphrase."));
                return;
              }
              try {
                const plain = collectLockable(localStorage);
                const plainIdb = await idbExportAll();
                if ((Object.keys(plain).length || Object.keys(plainIdb.bundles).length)
                  && !window.confirm(L("Unlocking will replace plain-text books currently on this device. Continue?"))) {
                  return;
                }
                await idbClearAll();
                await idbImportAll({ bundles: payload.idbBundles, entries: payload.idbEntries });
                Object.keys(plain).forEach((k) => localStorage.removeItem(k));
                Object.entries(payload.local).forEach(([k, v]) => localStorage.setItem(k, v));
                // The locked copy is removed only after every plain
                // value reads back exactly as restored.
                const verified = Object.entries(payload.local)
                  .every(([k, v]) => localStorage.getItem(k) === v);
                if (!verified) {
                  setStatus(L("Unlock stopped while restoring. The locked copy is kept; unlock again to retry."));
                  return;
                }
                localStorage.removeItem(AT_REST_KEY);
                setStatus(L("Books unlocked. Reload to see them."));
              } catch {
                setStatus(L("Unlock stopped while restoring. The locked copy is kept; unlock again to retry."));
              }
            })()}>
            {L("Unlock books")}</button>
        </div>
      </div>
      <div className="mt-4 border-t border-hairline pt-3">
        <p className="text-sm font-medium">{L("Self-host relay")}</p>
        <p className="mt-1 text-xs text-ink-muted">{L("Command log: whole encrypted bundle for books; per-command merge review below for command logs.")}</p>
        <p className="mt-1 text-sm text-ink-muted">{L("Ciphertext only. Session token is used once here and never stored.")}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <label className="text-sm">{L("Server")} <input maxLength={2048} aria-label={L("Relay server")} placeholder="https://books.example" value={server}
            onChange={(e) => setServer(e.target.value)} className="rounded-md border border-hairline bg-paper px-2 py-1 text-sm" /></label>
          <label className="text-sm">{L("Session token")} <input maxLength={4096} aria-label={L("Relay session token")} type="password" autoComplete="off" placeholder={L("Session token")} value={token}
            onChange={(e) => setToken(e.target.value)} className="rounded-md border border-hairline bg-paper px-2 py-1 text-sm" /></label>
          <button disabled={!ready || !server.trim() || !token.trim()} className="rounded-md border border-hairline px-3 py-1.5 text-sm"
            onClick={() => void onPushRelay(server, token, passphrase).then(() => setStatus(L("Encrypted books pushed to relay"))).catch((err: Error) => setStatus(errorAnnouncement(err)))}>
            {L("Push to relay")}</button>
          <button disabled={!ready || !server.trim() || !token.trim()} className="rounded-md border border-hairline px-3 py-1.5 text-sm"
            onClick={() => void onPullRelay(server, token, passphrase).then(() => setStatus(L("Encrypted books pulled from relay"))).catch((err: Error) => setStatus(errorAnnouncement(err)))}>
            {L("Pull from relay")}</button>
        </div>
      </div>
      {ready && (!server.trim() || !token.trim()) && (
        <p className="mt-2 text-xs text-ink-muted">{L("Relay needs a server and a session token.")}</p>
      )}
      <div className="mt-4 border-t border-hairline pt-3">
        <p className="text-sm font-medium">{L("Per-command merge review")}</p>
        <button disabled={!entries.length} className="mt-2 rounded-md border border-hairline px-3 py-1.5 text-sm"
          onClick={() => {
           try {
            let outbox: SyncCommand[] = [];
            for (const entry of entries) {
              outbox = enqueueCommand(outbox, produceEntryCommand(
                { date: entry.date, currency: entry.currency, lines: entry.lines.map((l) => ({ ...l })) },
                { id: `entry-${entry.seq}`, device: "this-device", clock: entry.seq, company, parentHash: outboxHead(outbox) }));
            }
            setIncomingText(JSON.stringify(outbox));
            setStatus(pluralText(locale, outbox.length, "outboxBuilt"));
           } catch (err) { setStatus(errorAnnouncement(err)); }
          }}>
          {L("Build command outbox from posted entries")}
        </button>
        <p className="mt-1 text-xs text-ink-muted">
          {pluralText(locale, accepted.length, "commandsAccepted")}
        </p>
        <label className="mt-2 block text-xs text-ink-muted">{L("Incoming command log JSON")}
          <textarea maxLength={MAX_COMMAND_LOG_CHARS} aria-label={L("Incoming command log JSON")} rows={3} value={incomingText}
            onChange={(e) => setIncomingText(e.target.value)}
            placeholder={L("Example only: [{\"id\":\"1\",\"device\":\"phone\",\"clock\":1,\"kind\":\"note\",\"payload\":\"hello\"}]")}
            className="mt-1 w-full max-w-xl rounded-md border border-hairline bg-paper px-2 py-1 font-mono text-xs" />
        </label>
        <button disabled={!incomingText.trim()} className="mt-2 rounded-md border border-hairline px-3 py-1.5 text-sm"
          onClick={() => {
            try {
              const incoming = parseCommandLog(incomingText); const foreign = incoming.filter((c) => c.company && company && c.company !== company); if (foreign.length) { setStatus(pluralText(locale, foreign.length, "refusedForeignCommands")); return; } const ancestry = checkAncestry(new Set(accepted.map((c) => c.headHash).filter(Boolean) as string[]), incoming);
              if (!ancestry.ok) { setStatus(fill(L("Refused: ancestry gap or tampered hash in {value}."), { value: formatList([...ancestry.gaps, ...ancestry.badHashes], locale, "unit") })); return; }
              setReviews(reviewCommands(accepted, incoming));
              setDecisions({});
              setStatus("");
            } catch (err) { setStatus(errorAnnouncement(err)); }
          }}>
          {L("Review commands")}
        </button>
        {reviews.length > 0 && (
          <ul aria-label={L("Incoming commands")} className="mt-2 space-y-1 text-sm">
            {capList(reviews).visible.map(({ command, status: reviewStatus, canAccept }) => (
              <li key={command.id} className="flex flex-wrap items-center gap-x-3 border-t border-hairline py-1">
                <span className="font-mono text-xs">{command.id}</span>
                <span>{command.kind}</span>
                <span className="text-ink-muted">{command.device} · {command.clock}</span>
                <span className="max-w-64 truncate font-mono text-xs text-ink-muted" title={command.payload}>{command.payload}</span>
                <span className={reviewStatus === "money-conflict" ? "text-xs text-proof-bad" : "text-xs text-ink-muted"}>
                  {reviewStatus === "new" ? L("New")
                    : reviewStatus === "duplicate" ? L("Duplicate, already here")
                    : reviewStatus === "money-conflict" ? L("Money conflict — never auto-merged, keep local or reject")
                    : L("Conflict with local version")}
                </span>
                <span className="ms-auto flex gap-2">
                  <button className="text-xs underline" disabled={!canAccept}
                    title={!canAccept ? L("This command cannot be accepted over the local version") : undefined}
                    onClick={() => setDecisions((prev) => ({ ...prev, [command.id]: "accept" }))}>
                    {decisions[command.id] === "accept" ? L("Accepted ✓") : L("Accept")}
                  </button>
                  <button className="text-xs underline"
                    onClick={() => setDecisions((prev) => ({ ...prev, [command.id]: "reject" }))}>
                    {decisions[command.id] === "reject" ? L("Rejected ✓") : L("Reject")}
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
        {reviews.length > 0 && <ListCapNote capped={capList(reviews)} locale={locale} />}
        {reviews.length > 0 && (
          <button disabled={role === "viewer"} className="mt-2 rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-on-accent"
            onClick={async () => {
              const acceptedIds = new Set(Object.entries(decisions)
                .filter(([, v]) => v === "accept").map(([k]) => k));
              const { merged, applied, refused } = applyCommandDecisions(accepted, reviews, acceptedIds);
              const appliedCommands = reviews.filter((r) => applied.includes(r.command.id)).map((r) => r.command);
              const result = onApplyCommands ? await onApplyCommands(appliedCommands) : { posted: 0, skipped: appliedCommands.length };
              const kept = result.skipped && result.posted === 0 ? accepted : merged;
              setAccepted(kept);
              let acceptedSaved = true;
              try { localStorage.setItem(`ledgink.acceptedCommands.${company}`, JSON.stringify(kept)); }
              catch { acceptedSaved = false; }
              setReviews([]);
              const summary = fill(L("{parts}."), { parts: formatList([
                pluralText(locale, applied.length, "commandsMerged"),
                pluralText(locale, result.posted, "entriesPostedToBooks"),
                ...(refused.length ? [pluralText(locale, refused.length, "moneyConflictsRefused")] : []),
              ], locale, "unit") });
              setStatus(acceptedSaved ? summary : joinLocalised(locale, [
                L("Not saved on this device. Storage is full or unavailable; this change will be lost on reload."),
                summary,
              ]));
            }}>
            {L("Apply decisions")}
          </button>
        )}
      </div>
      {status && <p role="status" className="mt-2 text-sm">{localiseMessage(locale, status)}</p>}
    </section>
  );
}
