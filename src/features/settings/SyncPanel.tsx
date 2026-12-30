// SPDX-License-Identifier: Apache-2.0
import { useState } from "react";

export function SyncPanel({ onExport, onImport, onPushRelay, onPullRelay }: {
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
  return (
    <section aria-label="Encrypted sync file" className="mt-4 rounded-xl border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">Encrypted sync file</h2>
      <p className="mt-1 text-sm text-ink-muted">
        Move these books to another device as ciphertext only. The passphrase
        never leaves this device and cannot be recovered.
      </p>
      <label className="mt-3 block text-sm">Sync passphrase
        <input type="password" autoComplete="new-password" value={passphrase}
          onChange={(e) => setPassphrase(e.target.value)}
          className="ms-2 rounded-md border border-hairline bg-paper px-2 py-1" />
      </label>
      {!ready && <p className="mt-1 text-xs text-ink-muted">Use at least 8 characters to enable export, import and relay.</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button disabled={!ready} className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-on-accent disabled:opacity-50"
          onClick={() => void onExport(passphrase)
            .then(() => setStatus("Encrypted sync file downloaded"))
            .catch((err: Error) => setStatus(err.message))}>
          Export encrypted books
        </button>
        <label className={`rounded-md border border-hairline px-3 py-1.5 text-sm ${ready ? "" : "opacity-50"}`}>
          Import encrypted books
          <input type="file" accept=".json,application/json" disabled={!ready} className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              void onImport(file, passphrase)
                .then(() => setStatus("Encrypted books imported"))
                .catch(() => setStatus("Import refused: wrong passphrase or not a Ledgink sync file"));
              e.target.value = "";
            }} />
        </label>
      </div>
      <div className="mt-4 border-t border-hairline pt-3">
        <p className="text-sm font-medium">Self-host relay</p>
        <p className="mt-1 text-xs text-ink-muted">Command log: whole encrypted bundle today; per-command merge is not live yet.</p>
        <p className="mt-1 text-sm text-ink-muted">Ciphertext only. Session token is used once here and never stored.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <label className="text-sm">Server <input aria-label="Relay server" placeholder="https://books.example" value={server}
            onChange={(e) => setServer(e.target.value)} className="rounded-md border border-hairline bg-paper px-2 py-1 text-sm" /></label>
          <label className="text-sm">Session token <input aria-label="Relay session token" type="password" autoComplete="off" placeholder="Session token" value={token}
            onChange={(e) => setToken(e.target.value)} className="rounded-md border border-hairline bg-paper px-2 py-1 text-sm" /></label>
          <button disabled={!ready || !server.trim() || !token.trim()} className="rounded-md border border-hairline px-3 py-1.5 text-sm disabled:opacity-50"
            onClick={() => void onPushRelay(server, token, passphrase).then(() => setStatus("Encrypted books pushed to relay")).catch((err: Error) => setStatus(err.message))}>
            Push to relay</button>
          <button disabled={!ready || !server.trim() || !token.trim()} className="rounded-md border border-hairline px-3 py-1.5 text-sm disabled:opacity-50"
            onClick={() => void onPullRelay(server, token, passphrase).then(() => setStatus("Encrypted books pulled from relay")).catch((err: Error) => setStatus(err.message))}>
            Pull from relay</button>
        </div>
      </div>
      {ready && (!server.trim() || !token.trim()) && (
        <p className="mt-2 text-xs text-ink-muted">Relay needs a server and a session token.</p>
      )}
      {status && <p role="status" className="mt-2 text-sm">{status}</p>}
    </section>
  );
}
