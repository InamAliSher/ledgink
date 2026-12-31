// SPDX-License-Identifier: Apache-2.0
import { backupSummary, backupSummaryText, deserializeState, type SavedState } from "../../core/storage";
import { parseSnapshot } from "../../core/snapshot";
import { pullRelay, pushRelay } from "../../core/relay";
import { decryptSyncText, encryptSyncText, type SyncEnvelope } from "../../core/sync";
import { verifyChain } from "../../core/ledger";
import { canManage, type Role } from "../../core/roles";

export function useBackupActions(opts: {
  currentJson: () => string;
  entriesLength: number;
  role: Role;
  storageKey: string;
  applyRestored: (restored: SavedState, message: string) => void;
  setAnnounce: (m: string) => void;
  setLastExportAt: (v: string) => void;
}) {
  const { currentJson, entriesLength, role, storageKey, applyRestored, setAnnounce, setLastExportAt } = opts;
  const exportBackup = () => { if (!canManage(role)) { setAnnounce("Viewer role cannot export books."); return; }
    const json = currentJson();
    const dryRun = deserializeState(json);
    if (!dryRun || dryRun.entries.length !== entriesLength) {
      setAnnounce("Backup dry-run failed. Nothing was exported.");
      return;
    }
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `ledgink-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    try {
      const now = new Date().toISOString();
      localStorage.setItem("ledgink.lastExport", now);
      setLastExportAt(now);
    } catch { /* ignore */ }
    setAnnounce(`Backup exported and dry-run verified: ${backupSummaryText(backupSummary(dryRun))}`);
  };

  const importBackup = (file: File) => {
    if (!canManage(role)) { setAnnounce("Only the owner can import a backup."); return; }
    void file.text().then(async (text) => {
      const restored = deserializeState(text);
      if (!restored) { setAnnounce("That file is not a Ledgink backup"); return; }
      const chain = await verifyChain(restored.entries);
      if (!chain.ok) {
        setAnnounce(`Backup refused: hash chain broken at entry ${chain.brokenAtSeq}`);
        return;
      }
      const summary = backupSummaryText(backupSummary(restored));
      if (!window.confirm(`Replace current books with this backup?\n${summary}\nHash chain verified.`)) {
        setAnnounce("Backup import cancelled");
        return;
      }
      applyRestored(restored, `Backup imported: ${summary}`);
    });
  };
  const restoreSnapshot = async () => {
    if (!canManage(role)) { setAnnounce("Only the owner can restore a snapshot."); return; }
    const snapshot = parseSnapshot(localStorage.getItem(storageKey + ".snapshot"));
    if (!snapshot) { setAnnounce("No hourly snapshot on this device yet."); return; }
    const restored = deserializeState(snapshot.json);
    if (!restored) { setAnnounce("Hourly snapshot is damaged. Nothing was restored."); return; }
    const chain = await verifyChain(restored.entries);
    if (!chain.ok) { setAnnounce(`Snapshot refused: hash chain broken at entry ${chain.brokenAtSeq}`); return; }
    const summary = backupSummaryText(backupSummary(restored));
    const when = new Date(snapshot.at).toLocaleString();
    if (!window.confirm(`Replace current books with the hourly snapshot from ${when}?\n${summary}\nHash chain verified.`)) {
      setAnnounce("Snapshot restore cancelled"); return;
    }
    applyRestored(restored, `Hourly snapshot restored: ${summary}`);
  };
  const encryptedEnvelope = async (passphrase: string) => {
    const json = currentJson();
    return encryptSyncText(json, passphrase);
  };
  const exportEncryptedBooks = async (passphrase: string) => {
    const envelope = await encryptedEnvelope(passphrase);
    const url = URL.createObjectURL(new Blob([JSON.stringify(envelope)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `ledgink-sync-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setAnnounce("Encrypted sync file downloaded");
  };
  const importEncryptedBooks = async (file: File, passphrase: string) => {
    const envelope = JSON.parse(await file.text()) as SyncEnvelope;
    await applyEncryptedEnvelope(envelope, passphrase);
  };
  const applyEncryptedEnvelope = async (envelope: SyncEnvelope, passphrase: string) => {
    if (!canManage(role)) throw new Error("Only the owner can import encrypted books.");
    const restored = deserializeState(await decryptSyncText(envelope, passphrase));
    if (!restored) throw new Error("That file is not a Ledgink sync file");
    const chain = await verifyChain(restored.entries);
    if (!chain.ok) throw new Error(`Sync file refused: hash chain broken at entry ${chain.brokenAtSeq}`);
    const summary = backupSummaryText(backupSummary(restored));
    if (!window.confirm(`Replace current books with these encrypted books?\n${summary}\nHash chain verified.`)) {
      throw new Error("Encrypted import cancelled");
    }
    applyRestored(restored, `Encrypted books imported: ${summary}`);
  };

  const pushEncryptedRelay = async (server: string, token: string, passphrase: string) => {
    await pushRelay(server, token, await encryptedEnvelope(passphrase));
    setAnnounce("Encrypted books pushed to relay");
  };
  const pullEncryptedRelay = async (server: string, token: string, passphrase: string) => {
    await applyEncryptedEnvelope(await pullRelay(server, token), passphrase);
  };
  return { exportBackup, importBackup, restoreSnapshot, exportEncryptedBooks, importEncryptedBooks, pushEncryptedRelay, pullEncryptedRelay };
}
