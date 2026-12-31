// SPDX-License-Identifier: Apache-2.0
import { useState } from "react";

export function SyncPanel({ onExport, onImport, onPushRelay, onPullRelay, locale = "en-AU" }: {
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
  const ur = locale === "ur-PK";
  const L = (en: string, urText: string) => ur ? urText : en;
  return (
    <section aria-label={L("Encrypted sync file", "خفیہ سنک فائل")} className="mt-4 rounded-xl border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{L("Encrypted sync file", "خفیہ سنک فائل")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        {L("Move these books to another device as ciphertext only. The passphrase never leaves this device and cannot be recovered.", "یہ کھاتے دوسری ڈیوائس پر صرف خفیہ متن کے طور پر منتقل کریں۔ پاس فریز اس ڈیوائس سے باہر نہیں جاتا اور واپس نہیں مل سکتا۔")}
      </p>
      <label className="mt-3 block text-sm">{L("Sync passphrase", "سنک پاس فریز")}
        <input type="password" autoComplete="new-password" value={passphrase}
          onChange={(e) => setPassphrase(e.target.value)}
          className="ms-2 rounded-md border border-hairline bg-paper px-2 py-1" />
      </label>
      {!ready && <p className="mt-1 text-xs text-ink-muted">{L("Use at least 8 characters to enable export, import and relay.", "برآمد، درآمد اور ریلے کے لیے کم از کم 8 حروف استعمال کریں۔")}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button disabled={!ready} className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-on-accent disabled:opacity-50"
          onClick={() => void onExport(passphrase)
            .then(() => setStatus(L("Encrypted sync file downloaded", "خفیہ سنک فائل ڈاؤن لوڈ ہو گئی")))
            .catch((err: Error) => setStatus(err.message))}>
          {L("Export encrypted books", "خفیہ کھاتے برآمد کریں")}
        </button>
        <label className={`rounded-md border border-hairline px-3 py-1.5 text-sm ${ready ? "" : "opacity-50"}`}>
          {L("Import encrypted books", "خفیہ کھاتے درآمد کریں")}
          <input type="file" accept=".json,application/json" disabled={!ready} className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              void onImport(file, passphrase)
                .then(() => setStatus(L("Encrypted books imported", "خفیہ کھاتے درآمد ہو گئے")))
                .catch(() => setStatus(L("Import refused: wrong passphrase or not a Ledgink sync file", "درآمد مسترد: غلط پاس فریز یا یہ Ledgink سنک فائل نہیں")));
              e.target.value = "";
            }} />
        </label>
      </div>
      <div className="mt-4 border-t border-hairline pt-3">
        <p className="text-sm font-medium">{L("Self-host relay", "خود میزبان ریلے")}</p>
        <p className="mt-1 text-xs text-ink-muted">{L("Command log: whole encrypted bundle today; per-command merge is not live yet.", "کمانڈ لاگ: آج مکمل خفیہ بنڈل؛ فی کمانڈ مرج ابھی فعال نہیں۔")}</p>
        <p className="mt-1 text-sm text-ink-muted">{L("Ciphertext only. Session token is used once here and never stored.", "صرف خفیہ متن۔ سیشن ٹوکن یہاں ایک بار استعمال ہوتا ہے اور کبھی محفوظ نہیں ہوتا۔")}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <label className="text-sm">{L("Server", "سرور")} <input aria-label={L("Relay server", "ریلے سرور")} placeholder="https://books.example" value={server}
            onChange={(e) => setServer(e.target.value)} className="rounded-md border border-hairline bg-paper px-2 py-1 text-sm" /></label>
          <label className="text-sm">{L("Session token", "سیشن ٹوکن")} <input aria-label={L("Relay session token", "ریلے سیشن ٹوکن")} type="password" autoComplete="off" placeholder={L("Session token", "سیشن ٹوکن")} value={token}
            onChange={(e) => setToken(e.target.value)} className="rounded-md border border-hairline bg-paper px-2 py-1 text-sm" /></label>
          <button disabled={!ready || !server.trim() || !token.trim()} className="rounded-md border border-hairline px-3 py-1.5 text-sm disabled:opacity-50"
            onClick={() => void onPushRelay(server, token, passphrase).then(() => setStatus(L("Encrypted books pushed to relay", "خفیہ کھاتے ریلے پر بھیج دیے گئے"))).catch((err: Error) => setStatus(err.message))}>
            {L("Push to relay", "ریلے پر بھیجیں")}</button>
          <button disabled={!ready || !server.trim() || !token.trim()} className="rounded-md border border-hairline px-3 py-1.5 text-sm disabled:opacity-50"
            onClick={() => void onPullRelay(server, token, passphrase).then(() => setStatus(L("Encrypted books pulled from relay", "خفیہ کھاتے ریلے سے لے لیے گئے"))).catch((err: Error) => setStatus(err.message))}>
            {L("Pull from relay", "ریلے سے لیں")}</button>
        </div>
      </div>
      {ready && (!server.trim() || !token.trim()) && (
        <p className="mt-2 text-xs text-ink-muted">{L("Relay needs a server and a session token.", "ریلے کے لیے سرور اور سیشن ٹوکن چاہیے۔")}</p>
      )}
      {status && <p role="status" className="mt-2 text-sm">{status}</p>}
    </section>
  );
}
