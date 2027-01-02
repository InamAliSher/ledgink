// SPDX-License-Identifier: Apache-2.0
import { formatList, formatTimestamp, todayIso } from "../../core/dates";
import { pluralText } from "../../i18n/plurals";
import { backupFileTooLarge, backupSummary, deserializeState, type SavedState } from "../../core/storage";
import { readStored, writeStored } from "../../core/prefs";
import { parseSnapshot } from "../../core/snapshot";
import { pullRelaySince, pushRelay, relayRoom } from "../../core/relay";
import { decryptSyncText, encryptSyncText, parseEnvelopeText, type SyncEnvelope } from "../../core/sync";
import { verifyChain } from "../../core/ledger";
import { canManage, type Role } from "../../core/roles";
import { fill, makeL } from "../../i18n/catalog";
import { downloadBlob } from "../../ui/download";

export function useBackupActions(opts: {
  currentJson: () => string;
  entriesLength: number;
  role: Role;
  storageKey: string;
  company?: string;
  locale?: string;
  applyRestored: (restored: SavedState, message: string) => void;
  setAnnounce: (m: string) => void;
  setLastExportAt: (v: string) => void;
}) {
  const { currentJson, entriesLength, role, storageKey, company = "", locale = "en-AU", applyRestored, setAnnounce, setLastExportAt } = opts;
  const L = makeL(locale);
  const summaryText = (restored: SavedState) => { const b = backupSummary(restored); return formatList([
    pluralText(locale, b.entries, "postedEntriesCount"), pluralText(locale, b.documents, "documentsCount"),
    pluralText(locale, b.bankLines, "bankLinesCount"), pluralText(locale, b.contacts, "contactsCount"),
    pluralText(locale, b.items, "itemsCount"), pluralText(locale, b.accounts, "accountsCount"),
    pluralText(locale, b.approvals, "approvalsCount"), pluralText(locale, b.inbox, "inboxCount"),
  ], locale, "unit") + (b.savedAt ? fill(L(", saved {value}"), { value: formatTimestamp(b.savedAt, locale) }) : ""); };
  const guardCompany = (restored: SavedState) => !restored.company || !company || restored.company === company;
  const snapshotBeforeReplace = (): boolean => {
    try {
      localStorage.setItem(storageKey + ".pre-replace", JSON.stringify({ at: Date.now(), json: currentJson() }));
      return true;
    } catch { return false; }
  };
  const applyGuarded = (restored: SavedState, message: string) => {
    // The confirm text promises a pre-replace snapshot; if it could
    // not be kept, the restore announcement says so.
    const kept = snapshotBeforeReplace();
    applyRestored({ ...restored, role }, kept ? message
      : `${message} A pre-replace snapshot could not be kept on this device.`);
  };
  const exportBackup = () => { if (!canManage(role)) { setAnnounce("Viewer role cannot export books."); return; }
    const json = currentJson();
    const dryRun = deserializeState(json);
    if (!dryRun || dryRun.entries.length !== entriesLength) {
      setAnnounce("Backup dry-run failed. Nothing was exported.");
      return;
    }
    downloadBlob(new Blob([json], { type: "application/json" }),
      `ledgink-backup-${todayIso()}.json`);
    const now = new Date().toISOString();
    writeStored("ledgink.lastExport", now);
    setLastExportAt(now);
    setAnnounce(`Backup exported and dry-run verified: ${summaryText(dryRun)}`);
  };

  const importBackup = (file: File) => {
    if (!canManage(role)) { setAnnounce("Only the owner can import a backup."); return; }
    if (backupFileTooLarge(file.size)) { setAnnounce("That file is not a Ledgink backup"); return; }
    void file.text().then(async (text) => {
      const restored = deserializeState(text);
      if (!restored) { setAnnounce("That file is not a Ledgink backup"); return; }
      const chain = await verifyChain(restored.entries);
      if (!chain.ok) {
        setAnnounce(`Backup refused: hash chain broken at entry ${chain.brokenAtSeq}`);
        return;
      }
      if (!guardCompany(restored)) { setAnnounce(`Backup refused: it belongs to company ${restored.company}, not ${company}.`); return; }
      const summary = summaryText(restored);
      if (!window.confirm(fill(L("Replace current books ({company}) with this backup from {source}?\n{summary}\nHash chain verified. A pre-replace snapshot is kept on this device."), { company: company || L("active company"), source: restored.company || L("legacy backup, company unverified"), summary }))) {
        setAnnounce("Backup import cancelled");
        return;
      }
      applyGuarded(restored, `Backup imported: ${summary}`);
    }).catch(() => setAnnounce("That file is not a Ledgink backup"));
  };
  const restoreSnapshot = async () => {
    if (!canManage(role)) { setAnnounce("Only the owner can restore a snapshot."); return; }
    const snapshot = parseSnapshot(readStored(storageKey + ".snapshot"));
    if (!snapshot) { setAnnounce("No hourly snapshot on this device yet."); return; }
    const restored = deserializeState(snapshot.json);
    if (!restored) { setAnnounce("Hourly snapshot is damaged. Nothing was restored."); return; }
    const chain = await verifyChain(restored.entries);
    if (!chain.ok) { setAnnounce(`Snapshot refused: hash chain broken at entry ${chain.brokenAtSeq}`); return; }
    const summary = summaryText(restored);
    const when = formatTimestamp(snapshot.at, locale);
    if (!window.confirm(fill(L("Replace current books with the hourly snapshot from {when}?\n{summary}\nHash chain verified."), { when, summary }))) {
      setAnnounce("Snapshot restore cancelled"); return;
    }
    applyGuarded(restored, `Hourly snapshot restored: ${summary}`);
  };
  const encryptedEnvelope = async (passphrase: string) => {
    const json = currentJson();
    return encryptSyncText(json, passphrase);
  };
  const exportEncryptedBooks = async (passphrase: string) => {
    if (!canManage(role)) { setAnnounce("Only the owner can export encrypted books."); return; }
    const envelope = await encryptedEnvelope(passphrase);
    downloadBlob(new Blob([JSON.stringify(envelope)], { type: "application/json" }),
      `ledgink-sync-${todayIso()}.json`);
    setAnnounce("Encrypted sync file downloaded");
  };
  const importEncryptedBooks = async (file: File, passphrase: string) => {
    if (backupFileTooLarge(file.size)) throw new Error("That file is not a Ledgink sync file");
    const envelope = parseEnvelopeText(await file.text());
    if (!envelope) throw new Error("That file is not a Ledgink sync file");
    await applyEncryptedEnvelope(envelope, passphrase);
  };
  const applyEncryptedEnvelope = async (envelope: SyncEnvelope, passphrase: string) => {
    if (!canManage(role)) throw new Error("Only the owner can import encrypted books.");
    const restored = deserializeState(await decryptSyncText(envelope, passphrase));
    if (!restored) throw new Error("That file is not a Ledgink sync file");
    const chain = await verifyChain(restored.entries);
    if (!chain.ok) throw new Error(`Sync file refused: hash chain broken at entry ${chain.brokenAtSeq}`);
    if (!guardCompany(restored)) throw new Error(`Sync refused: books belong to company ${restored.company}, not ${company}.`);
    const summary = summaryText(restored);
    if (!window.confirm(fill(L("Replace current books ({company}) with these encrypted books from {source}?\n{summary}\nHash chain verified. A pre-replace snapshot is kept on this device."), { company: company || L("active company"), source: restored.company || L("legacy bundle, company unverified"), summary }))) {
      throw new Error("Encrypted import cancelled");
    }
    applyGuarded(restored, `Encrypted books imported: ${summary}`);
  };

  const pushEncryptedRelay = async (server: string, token: string, passphrase: string) => {
    if (!canManage(role)) throw new Error("Only the owner can push books to the relay.");
    await pushRelay(server.trim(), token.trim(), await encryptedEnvelope(passphrase), fetch, relayRoom(company || "books"));
    setAnnounce("Encrypted books pushed to relay");
  };
  const pullEncryptedRelay = async (server: string, token: string, passphrase: string) => {
    const room = relayRoom(company || "books");
    const cursorKey = `ledgink.relayCursor.${room}`;
    const storedSince = Number(readStored(cursorKey) ?? 0);
    const since = Number.isSafeInteger(storedSince) && storedSince > 0 ? storedSince : 0;
    const { cursor, envelopes } = await pullRelaySince(server.trim(), token.trim(), since, fetch, room);
    const latest = envelopes.at(-1);
    if (!latest) { setAnnounce("Relay is already up to date for this company."); return; }
    await applyEncryptedEnvelope(latest, passphrase);
    writeStored(cursorKey, String(cursor));
  };
  return { exportBackup, importBackup, restoreSnapshot, exportEncryptedBooks, importEncryptedBooks, pushEncryptedRelay, pullEncryptedRelay };
}
