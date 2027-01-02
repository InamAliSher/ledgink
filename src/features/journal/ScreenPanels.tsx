// SPDX-License-Identifier: Apache-2.0
import { capList, keyed } from "../../core/list-cap";
import { ListCapNote } from "../../ui/ListCapNote";
import { fill, joinMessages, localiseMessage, makeL, errorAnnouncement } from "../../i18n/catalog";
import { pluralText } from "../../i18n/plurals";
import { formatDate, formatTimestamp } from "../../core/dates";


import { parseMoney } from "../../core/money";
import { parseDecimal } from "../../core/decimal";
import { bankAccountLabel } from "../../core/accounts";
import { uuidv7 } from "../../core/id";
import { accountBalances as balancesOf, postEntry as postEntryCore } from "../../core/ledger";

import { parseDate } from "@internationalized/date";
import { dedupeBankLines, matchBankLines, parseBankCsv, type BankLine } from "../../core/bank";
import { parseBankStatement } from "../../core/bank-formats";

import { quantityMilli, stockAdjustmentLines, stockCountDelta, type InventoryItem } from "../../core/inventory";
import { depreciationLines, type FixedAsset } from "../../core/assets";
import { canPost, type Role } from "../../core/roles";

import { acquisitionLines } from "../../core/assets";

import { convertDocument, type Document } from "../../core/documents";
import { blank } from "./fixtures";
import type { ScreenPanelsContext } from "./screen-panels-context";
import { effectiveLockDate, moduleLockRefusal } from "../../core/module-locks";
import { ScreenPanelsMore } from "./screen-panels-more";
import { ScreenPanelsTail } from "./screen-panels-tail";
import { CompanySettingsPanel } from "./panel-company-settings";
export function ScreenPanels({ ctx }: { ctx: ScreenPanelsContext }) {
  const { section, entries, accounts, currency, locale, documents, pack, journalDate, bankLines, items, activity, assets, role, companyState, contacts, dispatch, focusCell, setAnnounce, record, setEntries, setDocuments, setBankLines, setItems, setAssets, setRole, setStatus, setDraftId, setReversesSeq, setJournalDate, lockDate, setLockDate, moduleLocks, createDocument, postDocument, payDocument, AssetsPanel, BankPanel, RolesPanel, Documents, InventoryPanel, Reports, TrialBalance } = ctx;
  const postEntry: typeof postEntryCore = async (...args) => {
    if (!canPost(role)) throw new Error("Viewer role is read-only. Switch role to post.");
    return postEntryCore(...args);
  };
  const viewer = !canPost(role);
  const balances = section === "bank" ? balancesOf(entries) : new Map<string, bigint>();
  const bankLabel = bankAccountLabel(accounts);
  const cashBalances = accounts.filter((a) => a.role === "cash")
    .map((a) => ({ account: `${a.code} ${a.name}`, balanceMinor: balances.get(`${a.code} ${a.name}`) ?? 0n }));
  const L = makeL(locale);
  return (<>
      {viewer && (
        <p className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3 text-sm" role="status">
          {L("Viewer role is read-only. Panels are disabled; switch role in Settings to make changes.")}
        </p>
      )}
      {(section === "settings") && (
      <section aria-label={L("Settings overview")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{L("Settings")} · {companyState.active} · {currency} · {pack.country}</h2>
        <p className="mt-1 text-sm text-ink-muted">
          {L("Company first, then role, companies, backup and encrypted sync, opening balances, and demo data last. Books stay in this browser unless you export or push an encrypted copy.")}
        </p>
      </section>
      )}
      {(section === "settings") && (
      <CompanySettingsPanel profile={ctx.profile} setProfile={ctx.setProfile} country={ctx.country}
        setCountry={ctx.setCountry} currency={currency} setCurrency={ctx.setCurrency}
        entriesLength={entries.length} locale={locale} setAnnounce={setAnnounce} />
      )}
      {(section === "settings") && (
      <RolesPanel role={role} locale={locale} onChange={(r: Role) => { setRole(r); setAnnounce(fill(L("Role: {role}"), { role: r === "owner" ? L("Owner") : r === "bookkeeper" ? L("Bookkeeper") : L("Viewer (read-only)") })); }} />
      )}
      <fieldset disabled={viewer} className="m-0 min-w-0 border-0 p-0" aria-label={viewer ? L("Read-only panels") : undefined}>
      {(section === "reports") && (
      <TrialBalance entries={entries} currency={currency} locale={locale} company={companyState.active} />
      )}
      {(section === "reports") && (
      <Reports entries={entries} chart={accounts} currency={currency} locale={locale}
        documents={documents} bankLines={bankLines} pack={pack} lockDate={lockDate} onLockPeriod={() => { setLockDate(journalDate.toString()); setAnnounce(fill(L("Period locked to {date}"), { date: formatDate(journalDate.toString(), locale) })); record(`Period locked to ${journalDate.toString()}`); }} today={journalDate.toString()} items={items} />
      )}
      {(section === "invoices" || section === "bills" || section === "orders") && (
      <Documents key={section} initialKind={section === "bills" ? "bill" : section === "orders" ? "quote" : "invoice"} documents={documents} pack={pack} currency={currency} locale={locale}
        contacts={contacts} accounts={accounts.map((a) => `${a.code} ${a.name}`)} company={companyState.active} onCreate={createDocument} onPost={postDocument} onPay={payDocument}
        onConvert={(doc: Document) => {
          const converted = convertDocument(doc, documents, uuidv7(),
            journalDate.toString(), journalDate.add({ days: 30 }).toString());
          setDocuments((prev) => [...prev, converted]);
          setAnnounce(`${doc.number} converted to ${converted.number}`);
          record(`${doc.number} converted to ${converted.number}`);
        }}
        onVoidDraft={(doc: Document) => {
          setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
          setAnnounce(`${doc.number} draft voided`);
        }}
        onCreditNote={(doc: Document) => {
          const cn: Document = {
            ...doc, id: uuidv7(),
            number: `CN-${String(documents.filter((d) => d.number.startsWith("CN-")).length + 1).padStart(4, "0")}`,
            date: journalDate.toString(), dueDate: journalDate.toString(),
            lines: doc.lines.map((l) => ({ ...l, amountMinor: -l.amountMinor })),
            status: "draft", paidMinor: 0n, entrySeq: null,
          };
          setDocuments((prev) => [...prev, cn]);
          setAnnounce(`${cn.number} credit note draft created for ${doc.number}`);
        }} />
      )}
      {(section === "bank") && (
      <BankPanel bankAccount={bankLabel} entries={entries} lines={bankLines} accounts={accounts.map((a) => `${a.code} ${a.name}`)} ledgerBalance={balances.get(bankLabel) ?? 0n}
        cashBalances={cashBalances} currency={currency} locale={locale}
        onImport={(text: string) => {
          const { lines, errors, format } = parseBankStatement(text, currency, uuidv7, parseBankCsv);
          setBankLines((prev) => matchBankLines([...prev, ...dedupeBankLines(prev, lines)], entries, bankAccountLabel(accounts)));
          setAnnounce(errors.length
            ? `${pluralText(locale, lines.length, "bankLinesImported", { format })}. ${joinMessages(locale, errors)}`
            : pluralText(locale, lines.length, "bankLinesImported", { format }));
        }}
        onCreateDraft={(line: BankLine) => {
          setStatus("draft");
          setReversesSeq(null);
          setDraftId(uuidv7());
          try { setJournalDate(parseDate(line.date)); } catch { /* keep */ }
          dispatch({ type: "replaceAll", lines: [
            { id: uuidv7(), account: bankAccountLabel(accounts), description: line.description, amountMinor: line.amountMinor },
            { id: uuidv7(), account: "", description: "", amountMinor: -line.amountMinor },
            blank(),
          ] });
          setAnnounce("Journal draft created from bank line. Choose the other account.");
          focusCell(1, 0, true);
        }}
        onCode={(line: BankLine, account: string) => {
          const refusal = moduleLockRefusal("bank", line.date, lockDate, moduleLocks, locale);
          if (refusal) { setAnnounce(refusal); return; }
          if (!account || account === bankAccountLabel(accounts)) {
            setAnnounce("Choose an account other than Bank to code this line."); return;
          }
          void postEntry(entries, {
            id: uuidv7(), idempotencyKey: `bank-code-${line.id}`,
            date: line.date, lockDate: effectiveLockDate("bank", lockDate, moduleLocks), currency,
            lines: [
              { id: uuidv7(), account: bankAccountLabel(accounts), description: line.description, amountMinor: line.amountMinor },
              { id: uuidv7(), account, description: line.description, amountMinor: -line.amountMinor },
            ],
          }).then(({ entry, duplicate }) => {
            if (!duplicate) setEntries((prev) => [...prev, entry]);
            setBankLines((prev) => prev.map((l) => l.id === line.id
              ? { ...l, matchedEntrySeq: entry.seq } : l));
            setAnnounce(`Coded bank line to ${account}, entry #${entry.seq}`);
            record(`Bank line coded to ${account}`);
          }).catch((err: Error) => setAnnounce(errorAnnouncement(err)));
        }} />
      )}
      {section === "dashboard" && activity.length > 0 && (
        <section aria-label={L("Activity log")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
          <h2 className="text-sm font-semibold">{L("Activity")}</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {keyed(capList([...activity].reverse(), 20).visible, (a) => [a.at, a.text].join(" ")).map(({ item: a, key }) => (
              <li key={key} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
                <span className="text-xs text-ink-muted">{formatTimestamp(a.at, locale)}</span>
                <span>{localiseMessage(locale, a.text)}</span>
              </li>
            ))}
          </ul>
          <ListCapNote capped={capList(activity, 20)} locale={locale} />
        </section>
      )}
      {(section === "inventory") && (
      <InventoryPanel items={items} activity={activity} currency={currency} locale={locale}
        onAdd={(sku: string, name: string, quantity: string, unitCost: string, unit: string, category: string, location: string) => {
          const cost = parseMoney(unitCost, currency, locale);
          const qty = parseDecimal(quantity, locale) ?? Number.NaN;
          let qtyValid = true;
          try { quantityMilli(qty); } catch { qtyValid = false; }
          if (!sku.trim() || !name.trim() || !Number.isFinite(qty) || qty < 0 || !qtyValid || !cost.ok || cost.amountMinor < 0n) {
            setAnnounce("Item needs SKU, name, quantity and unit cost");
            return;
          }
          setItems((prev) => [...prev, {
            id: uuidv7(), sku: sku.trim(), name: name.trim(),
            quantity: qty, unitCostMinor: cost.amountMinor, unit: unit.trim() || undefined, category: category.trim() || undefined, location: location.trim() || undefined,
          }]);
          setAnnounce(`Item ${sku.trim()} added`);
        }}
        onAdjust={(item: InventoryItem, deltaText: string) => {
          const delta = parseDecimal(deltaText, locale) ?? Number.NaN;
          try {
            const lines = stockAdjustmentLines(item, delta, uuidv7, accounts);
            void postEntry(entries, {
              id: uuidv7(), idempotencyKey: `stock-${item.id}-${Date.now()}`,
              date: journalDate.toString(), lockDate: effectiveLockDate("inventory", lockDate, moduleLocks), currency, lines,
            }).then(({ entry }) => {
              setEntries((prev) => [...prev, entry]);
              setItems((prev) => prev.map((i) => i.id === item.id
                ? { ...i, quantity: i.quantity + delta } : i));
              setAnnounce(`Stock adjusted for ${item.sku}, entry #${entry.seq}`);
              record(`Stock ${delta > 0 ? "+" : ""}${delta} ${item.sku}, entry #${entry.seq}`);
            }).catch((err: Error) => setAnnounce(errorAnnouncement(err)));
          } catch (err) {
            setAnnounce(errorAnnouncement(err, "Stock adjustment refused"));
          }
        }}
        onCount={(item: InventoryItem, countedText: string) => {
          try {
            const delta = stockCountDelta(item, parseDecimal(countedText, locale) ?? Number.NaN);
            if (delta === 0) { setAnnounce(`Stock count matches for ${item.sku}`); return; }
            const lines = stockAdjustmentLines(item, delta, uuidv7, accounts);
            void postEntry(entries, {
              id: uuidv7(), idempotencyKey: `stock-count-${item.id}-${Date.now()}`,
              date: journalDate.toString(), lockDate: effectiveLockDate("inventory", lockDate, moduleLocks), currency, lines,
            }).then(({ entry }) => {
              setEntries((prev) => [...prev, entry]);
              setItems((prev) => prev.map((i) => i.id === item.id
                ? { ...i, quantity: i.quantity + delta } : i));
              setAnnounce(`Stock count adjusted for ${item.sku}, entry #${entry.seq}`);
              record(`Stock ${delta > 0 ? "+" : ""}${delta} ${item.sku} (count), entry #${entry.seq}`);
            }).catch((err: Error) => setAnnounce(errorAnnouncement(err)));
          } catch (err) {
            setAnnounce(errorAnnouncement(err, "Stock count refused"));
          }
        }} />
      )}
      {(section === "assets") && (
      <AssetsPanel assets={assets} currency={currency} locale={locale}
        onAdd={(name: string, costText: string, lifeText: string, salvageText: string, acquiredOn: string) => {
          const cost = parseMoney(costText, currency, locale);
          const life = parseDecimal(lifeText, locale) ?? Number.NaN;
          const salvage = salvageText.trim() ? parseMoney(salvageText, currency, locale) : null;
          if (!name.trim() || !cost.ok || cost.amountMinor <= 0n || !Number.isFinite(life) || life <= 0
            || (salvage && (!salvage.ok || salvage.amountMinor < 0n || salvage.amountMinor >= cost.amountMinor))) {
            setAnnounce("Asset needs name, positive cost, life in years and salvage below cost");
            return;
          }
          const assetId = uuidv7();
          void postEntry(entries, {
            id: uuidv7(), idempotencyKey: `asset-${assetId}`,
            date: journalDate.toString(), lockDate, currency,
            lines: acquisitionLines(name.trim(), cost.amountMinor, bankAccountLabel(accounts), uuidv7, accounts),
          }).then(({ entry, duplicate }) => {
            if (!duplicate) setEntries((prev) => [...prev, entry]);
            setAssets((prev) => [...prev, {
              id: assetId, name: name.trim(), costMinor: cost.amountMinor,
              lifeYears: life, monthsDepreciated: 0, salvageMinor: salvage?.ok ? salvage.amountMinor : undefined, acquiredOn: acquiredOn || journalDate.toString(),
            }]);
            setAnnounce(`Asset ${name.trim()} acquired from bank, entry #${entry.seq}`);
          }).catch((err: Error) => setAnnounce(errorAnnouncement(err)));
        }}
        onDepreciate={(asset: FixedAsset) => {
          try {
            const lines = depreciationLines(asset, uuidv7, accounts);
            void postEntry(entries, {
              id: uuidv7(), idempotencyKey: `dep-${asset.id}-${asset.monthsDepreciated}`,
              date: journalDate.toString(), lockDate, currency, lines,
            }).then(({ entry }) => {
              setEntries((prev) => [...prev, entry]);
              setAssets((prev) => prev.map((a) => a.id === asset.id
                ? { ...a, monthsDepreciated: a.monthsDepreciated + 1 } : a));
              setAnnounce(`Depreciation posted for ${asset.name}, entry #${entry.seq}`);
            }).catch((err: Error) => setAnnounce(errorAnnouncement(err)));
          } catch (err) {
            setAnnounce(errorAnnouncement(err, "Depreciation refused"));
          }
        }} />
      )}
      <ScreenPanelsTail ctx={ctx} postEntry={postEntry} />
      <ScreenPanelsMore ctx={ctx} postEntry={postEntry} />
  </fieldset></>);
}
