// SPDX-License-Identifier: Apache-2.0
import { fill, localiseMessage, makeL } from "../../i18n/catalog";
import { useState } from "react";
import {
  applyCommandDecisions, parseCommandLog, reviewCommands,
  type CommandReview, type SyncCommand,
  encryptSyncText, decryptSyncText,
} from "../../core/sync";
import { checkAncestry, enqueueCommand, outboxHead, produceEntryCommand } from "../../core/outbox";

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
        <input type="password" autoComplete="new-password" value={passphrase}
          onChange={(e) => setPassphrase(e.target.value)}
          className="ms-2 rounded-md border border-hairline bg-paper px-2 py-1" />
      </label>
      {!ready && <p className="mt-1 text-xs text-ink-muted">{L("Use at least 8 characters to enable export, import and relay.")}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button disabled={!ready} className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-on-accent"
          onClick={() => void onExport(passphrase)
            .then(() => setStatus(L("Encrypted sync file downloaded")))
            .catch((err: Error) => setStatus(err.message))}>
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
              const state: Record<string, string> = {};
              for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (k === "ledgink.v1" || k.startsWith("ledgink.v1.")) state[k] = localStorage.getItem(k)!; }
              if (!Object.keys(state).length) { setStatus(L("No plain-text books found to lock.")); return; }
              if (!window.confirm(L("Lock these books? Plain-text state will be removed from this browser. Export a backup first if unsure."))) return;
              localStorage.setItem("ledgink.atRest", JSON.stringify(await encryptSyncText(JSON.stringify(state), passphrase)));
              Object.keys(state).forEach((k) => localStorage.removeItem(k));
              setStatus(L("Books locked on this device. Reload shows a fresh start until you unlock here."));
            })().catch((err: Error) => setStatus(err.message))}>
            {L("Lock books on this device")}</button>
          <button disabled={!ready} className="rounded-md border border-hairline px-3 py-1.5 text-sm"
            onClick={() => void (async () => {
              const raw = localStorage.getItem("ledgink.atRest");
              if (!raw) { setStatus(L("No locked books on this device.")); return; }
              const state = JSON.parse(await decryptSyncText(JSON.parse(raw), passphrase)) as Record<string, string>;
              Object.entries(state).forEach(([k, v]) => localStorage.setItem(k, v));
              localStorage.removeItem("ledgink.atRest");
              setStatus(L("Books unlocked. Reload to see them."));
            })().catch(() => setStatus(L("Unlock refused: wrong passphrase.")))}>
            {L("Unlock books")}</button>
        </div>
      </div>
      <div className="mt-4 border-t border-hairline pt-3">
        <p className="text-sm font-medium">{L("Self-host relay")}</p>
        <p className="mt-1 text-xs text-ink-muted">{L("Command log: whole encrypted bundle for books; per-command merge review below for command logs.")}</p>
        <p className="mt-1 text-sm text-ink-muted">{L("Ciphertext only. Session token is used once here and never stored.")}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <label className="text-sm">{L("Server")} <input aria-label={L("Relay server")} placeholder="https://books.example" value={server}
            onChange={(e) => setServer(e.target.value)} className="rounded-md border border-hairline bg-paper px-2 py-1 text-sm" /></label>
          <label className="text-sm">{L("Session token")} <input aria-label={L("Relay session token")} type="password" autoComplete="off" placeholder={L("Session token")} value={token}
            onChange={(e) => setToken(e.target.value)} className="rounded-md border border-hairline bg-paper px-2 py-1 text-sm" /></label>
          <button disabled={!ready || !server.trim() || !token.trim()} className="rounded-md border border-hairline px-3 py-1.5 text-sm"
            onClick={() => void onPushRelay(server, token, passphrase).then(() => setStatus(L("Encrypted books pushed to relay"))).catch((err: Error) => setStatus(err.message))}>
            {L("Push to relay")}</button>
          <button disabled={!ready || !server.trim() || !token.trim()} className="rounded-md border border-hairline px-3 py-1.5 text-sm"
            onClick={() => void onPullRelay(server, token, passphrase).then(() => setStatus(L("Encrypted books pulled from relay"))).catch((err: Error) => setStatus(err.message))}>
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
            let outbox: SyncCommand[] = [];
            for (const entry of entries) {
              outbox = enqueueCommand(outbox, produceEntryCommand(
                { date: entry.date, currency: entry.currency, lines: entry.lines.map((l) => ({ ...l })) },
                { id: `entry-${entry.seq}`, device: "this-device", clock: entry.seq, company, parentHash: outboxHead(outbox) }));
            }
            setIncomingText(JSON.stringify(outbox));
            setStatus(L(`${outbox.length} outbox commands built from posted entries. Copy them to the other device for merge review.`, `${outbox.length} آؤٹ باکس کمانڈز پوسٹ شدہ اندراجات سے بنیں۔ مرج جائزے کے لیے دوسری ڈیوائس پر نقل کریں۔`));
          }}>
          {L("Build command outbox from posted entries")}
        </button>
        <p className="mt-1 text-xs text-ink-muted">
          {L(`Paste an incoming command log (JSON array). Each command is reviewed on its own; money conflicts can never be accepted over your local version. ${accepted.length} commands accepted on this device so far.`,
             `آنے والا کمانڈ لاگ چسپاں کریں (JSON array)۔ ہر کمانڈ الگ جانچی جاتی ہے؛ رقم کے تنازعے مقامی نسخے پر کبھی قبول نہیں ہوتے۔ اس ڈیوائس پر اب تک ${accepted.length} کمانڈز قبول ہوئیں۔`)}
        </p>
        <label className="mt-2 block text-xs text-ink-muted">{L("Incoming command log JSON")}
          <textarea aria-label={L("Incoming command log JSON")} rows={3} value={incomingText}
            onChange={(e) => setIncomingText(e.target.value)}
            placeholder={L("Example only: [{\"id\":\"1\",\"device\":\"phone\",\"clock\":1,\"kind\":\"note\",\"payload\":\"hello\"}]")}
            className="mt-1 w-full max-w-xl rounded-md border border-hairline bg-paper px-2 py-1 font-mono text-xs" />
        </label>
        <button disabled={!incomingText.trim()} className="mt-2 rounded-md border border-hairline px-3 py-1.5 text-sm"
          onClick={() => {
            try {
              const incoming = parseCommandLog(incomingText); const foreign = incoming.filter((c) => c.company && company && c.company !== company); if (foreign.length) { setStatus(`Refused ${foreign.length} commands for another company.`); return; } const ancestry = checkAncestry(new Set(accepted.map((c) => c.headHash).filter(Boolean) as string[]), incoming);
              if (!ancestry.ok) { setStatus(`Refused: ancestry gap or tampered hash in ${[...ancestry.gaps, ...ancestry.badHashes].join(", ")}.`); return; }
              setReviews(reviewCommands(accepted, incoming));
              setDecisions({});
              setStatus("");
            } catch (err) { setStatus((err as Error).message); }
          }}>
          {L("Review commands")}
        </button>
        {reviews.length > 0 && (
          <ul aria-label={L("Incoming commands")} className="mt-2 space-y-1 text-sm">
            {reviews.map(({ command, status: reviewStatus, canAccept }) => (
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
              try { localStorage.setItem(`ledgink.acceptedCommands.${company}`, JSON.stringify(kept)); } catch { /* storage unavailable */ }
              setReviews([]);
              setStatus(refused.length
                ? fill(L("{merged} commands merged, {posted} entries posted to books, {refused} money conflicts refused."), { merged: applied.length, posted: result.posted, refused: refused.length })
                : fill(L("{merged} commands merged, {posted} entries posted to books."), { merged: applied.length, posted: result.posted }));
            }}>
            {L("Apply decisions")}
          </button>
        )}
      </div>
      {status && <p role="status" className="mt-2 text-sm">{localiseMessage(locale, status)}</p>}
    </section>
  );
}
