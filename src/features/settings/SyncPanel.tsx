// SPDX-License-Identifier: Apache-2.0
import { useState } from "react";

export function SyncPanel({ onExport, onImport }: {
  onExport: (passphrase: string) => Promise<void>;
  onImport: (file: File, passphrase: string) => Promise<void>;
}) {
  const [passphrase, setPassphrase] = useState("");
  const [status, setStatus] = useState("");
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
      {!ready && <p className="mt-2 text-xs text-ink-muted">Use at least 8 characters.</p>}
      {status && <p role="status" className="mt-2 text-sm">{status}</p>}
    </section>
  );
}
