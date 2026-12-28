// SPDX-License-Identifier: Apache-2.0

import { type ComponentType, type Dispatch, type SetStateAction } from "react";

import { parseMoney, type CurrencyCode } from "../../core/money";
import { type JournalCommand, type JournalLine } from "../../core/journal";
import { type Account } from "../../core/accounts";
import { uuidv7 } from "../../core/id";
import { accountBalances as balancesOf, postEntry as postEntryCore, type EntryStatus, type PostedEntry } from "../../core/ledger";
import { type CountryPack } from "../../core/tax";

import { parseDate, type CalendarDate } from "@internationalized/date";
import { matchBankLines, parseBankCsv, type BankLine } from "../../core/bank";
import { parseBankStatement } from "../../core/bank-formats";

import { stockAdjustmentLines, stockCountDelta, type InventoryItem } from "../../core/inventory";
import { parsePayrollCsv, payrollLines } from "../../core/payroll";
import { depreciationLines, type FixedAsset } from "../../core/assets";
import type { Budget } from "../../core/budgets";
import { canPost, type Role } from "../../core/roles";
import type { BankRule } from "../../core/bank-rules";
import { revaluationLines, type Revaluation } from "../../core/fx-revaluation";
import { parseJournalCsv } from "../../core/import-journal";
import { parseTimesheet, timesheetAmountMinor } from "../../core/timesheet";
import { loanPaymentLines, type LoanRow } from "../../core/loan";
import { advance, dueRecurring, type RecurringInvoice } from "../../core/recurring";
import { parseChartCsv } from "../../core/chart-import";
import { DEMO_CONTACTS, DEMO_CONTACT_DETAILS, DEMO_ENTRIES, DEMO_ITEMS, demoBankLines } from "../../core/demo-seed";
import { expenseClaimLines, reimbursementLines } from "../../core/expenses";
import { mileageAmountMinor, mileageLines } from "../../core/mileage";
import { receivingLines } from "../../core/receiving";
import { makePayslip } from "../../core/payslip";
import { superGuarantee, superLines } from "../../core/super";

import { acquisitionLines } from "../../core/assets";

import { convertDocument, nextDocNumber, type DocKind, type Document } from "../../core/documents";
import { blank, type Col } from "./fixtures";
import { type Locale } from "../../i18n/catalog";

type PanelComponent = ComponentType<any>;
export interface ScreenPanelsContext {
  section: string; entries: PostedEntry[]; accounts: Account[]; draftLines: JournalLine[];
  currency: CurrencyCode; locale: Locale; documents: Document[];
  pack: CountryPack; journalDate: CalendarDate; bankLines: BankLine[];
  bankRules: BankRule[]; items: InventoryItem[]; activity: { at: string; text: string }[];
  assets: FixedAsset[]; budgets: Budget[]; projects: string[]; role: Role;
  companyState: { companies: string[]; active: string }; contacts: string[];
  contactDetails: Record<string, { email?: string | undefined; phone?: string | undefined; kind?: string | undefined }>;
  setContactDetails: Dispatch<SetStateAction<Record<string, { email?: string | undefined; phone?: string | undefined; kind?: string | undefined }>>>;
  recurringInvoices: RecurringInvoice[];
  dispatch: Dispatch<JournalCommand>;
  focusCell: (r: number, c: Col, allowNewRow?: boolean) => void;
  setAnnounce: Dispatch<SetStateAction<string>>;
  record: (text: string) => void;
  setEntries: Dispatch<SetStateAction<PostedEntry[]>>;
  setDocuments: Dispatch<SetStateAction<Document[]>>;
  setContacts: Dispatch<SetStateAction<string[]>>;
  setAccounts: Dispatch<SetStateAction<Account[]>>;
  setBankLines: Dispatch<SetStateAction<BankLine[]>>;
  setBankRules: Dispatch<SetStateAction<BankRule[]>>;
  setItems: Dispatch<SetStateAction<InventoryItem[]>>;
  setAssets: Dispatch<SetStateAction<FixedAsset[]>>;
  setBudgets: Dispatch<SetStateAction<Budget[]>>;
  setProjects: Dispatch<SetStateAction<string[]>>;
  setRecurringInvoices: Dispatch<SetStateAction<RecurringInvoice[]>>;
  setRole: Dispatch<SetStateAction<Role>>;
  setStatus: Dispatch<SetStateAction<EntryStatus>>;
  setDraftId: Dispatch<SetStateAction<string>>;
  setReversesSeq: Dispatch<SetStateAction<number | null>>;
  setJournalDate: Dispatch<SetStateAction<CalendarDate>>;
  lockDate: string | null;
  setLockDate: Dispatch<SetStateAction<string | null>>;
  createDocument: (kind: DocKind, contact: string, rawLines: { description: string; amount: string; taxCode: string }[], docCurrency: string, rate: string, docDate?: string) => void;
  postDocument: (doc: Document) => void;
  payDocument: (doc: Document, amountText: string, payRate?: string) => void;
  exportEncryptedBooks: (passphrase: string) => Promise<void>;
  importEncryptedBooks: (file: File, passphrase: string) => Promise<void>;
  pushEncryptedRelay: (server: string, token: string, passphrase: string) => Promise<void>;
  pullEncryptedRelay: (server: string, token: string, passphrase: string) => Promise<void>;
  AssetsPanel: PanelComponent;
  BankPanel: PanelComponent;
  BudgetsPanel: PanelComponent;
  ProjectsPanel: PanelComponent;
  RolesPanel: PanelComponent;
  WorkflowPanel: PanelComponent;
  ClosablePanel: PanelComponent;
  SyncPanel: PanelComponent;
  AuditExportPanel: PanelComponent;
  BankRulesPanel: PanelComponent;
  FxRevaluationPanel: PanelComponent;
  CashflowPanel: PanelComponent;
  ImportJournalPanel: PanelComponent;
  CompaniesPanel: PanelComponent;
  RemindersPanel: PanelComponent;
  TimesheetPanel: PanelComponent;
  LoanPanel: PanelComponent;
  ReportPackPanel: PanelComponent;
  RecurringPanel: PanelComponent;
  PaymentLinkPanel: PanelComponent;
  StatementPanel: PanelComponent;
  ChartImportPanel: PanelComponent;
  DemoSeedPanel: PanelComponent;
  ExpenseClaimsPanel: PanelComponent;
  MileagePanel: PanelComponent;
  ReceivingPanel: PanelComponent;
  PriceListPanel: PanelComponent;
  BarcodeSearchPanel: PanelComponent;
  PayslipPanel: PanelComponent;
  LeavePanel: PanelComponent;
  SuperPanel: PanelComponent;
  TaxWorksheetPanel: PanelComponent;
  UblPanel: PanelComponent;
  PeppolPanel: PanelComponent;
  SaftPanel: PanelComponent;
  ReceiptPanel: PanelComponent;
  CategorisePanel: PanelComponent;
  ContactsChart: PanelComponent;
  Documents: PanelComponent;
  InventoryPanel: PanelComponent;
  OpeningBalances: PanelComponent;
  PayrollPanel: PanelComponent;
  Reports: PanelComponent;
  TrialBalance: PanelComponent;
}
export function ScreenPanels({ ctx }: { ctx: ScreenPanelsContext }) {
  const { section, entries, accounts, draftLines, currency, locale, documents, pack, journalDate, bankLines, bankRules, items, activity, assets, budgets, projects, role, companyState, contacts, contactDetails, setContactDetails, recurringInvoices, dispatch, focusCell, setAnnounce, record, setEntries, setDocuments, setContacts, setAccounts, setBankLines, setBankRules, setItems, setAssets, setBudgets, setProjects, setRecurringInvoices, setRole, setStatus, setDraftId, setReversesSeq, setJournalDate, lockDate, setLockDate, createDocument, postDocument, payDocument, exportEncryptedBooks, importEncryptedBooks, pushEncryptedRelay, pullEncryptedRelay, AssetsPanel, BankPanel, BudgetsPanel, ProjectsPanel, RolesPanel, WorkflowPanel, ClosablePanel, SyncPanel, AuditExportPanel, BankRulesPanel, FxRevaluationPanel, CashflowPanel, ImportJournalPanel, CompaniesPanel, RemindersPanel, TimesheetPanel, LoanPanel, ReportPackPanel, RecurringPanel, PaymentLinkPanel, StatementPanel, ChartImportPanel, DemoSeedPanel, ExpenseClaimsPanel, MileagePanel, ReceivingPanel, PriceListPanel, BarcodeSearchPanel, PayslipPanel, LeavePanel, SuperPanel, TaxWorksheetPanel, UblPanel, PeppolPanel, SaftPanel, ReceiptPanel, CategorisePanel, ContactsChart, Documents, InventoryPanel, OpeningBalances, PayrollPanel, Reports, TrialBalance } = ctx;
  const postEntry: typeof postEntryCore = async (...args) => {
    if (!canPost(role)) throw new Error("Viewer role is read-only. Switch role to post.");
    return postEntryCore(...args);
  };
  const viewer = !canPost(role);
  return (<>
      {viewer && (
        <p className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3 text-sm" role="status">
          Viewer role is read-only. Panels are disabled; switch role in Settings to make changes.
        </p>
      )}
      {(section === "settings") && (
      <section aria-label="Settings overview" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">Settings · {companyState.active} · {currency} · {pack.country}</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Role first, then companies, backup and encrypted sync, opening balances,
          and demo data last. Books stay in this browser unless you export or push
          an encrypted copy.
        </p>
      </section>
      )}
      {(section === "settings") && (
      <RolesPanel role={role} onChange={(r: Role) => { setRole(r); setAnnounce(`Role: ${r}`); }} />
      )}
      <fieldset disabled={viewer} className="m-0 min-w-0 border-0 p-0" aria-label={viewer ? "Read-only panels" : undefined}>
      {(section === "reports") && (
      <TrialBalance entries={entries} currency={currency} locale={locale} />
      )}
      {(section === "reports") && (
      <Reports entries={entries} chart={accounts} currency={currency} locale={locale}
        documents={documents} bankLines={bankLines} pack={pack} lockDate={lockDate} onLockPeriod={() => { setLockDate(journalDate.toString()); setAnnounce(`Period locked to ${journalDate.toString()}`); record(`Period locked to ${journalDate.toString()}`); }} today={journalDate.toString()} />
      )}
      {(section === "invoices" || section === "bills" || section === "orders") && (
      <Documents key={section} initialKind={section === "bills" ? "bill" : section === "orders" ? "quote" : "invoice"} documents={documents} pack={pack} currency={currency} locale={locale}
        contacts={contacts} company={companyState.active} onCreate={createDocument} onPost={postDocument} onPay={payDocument}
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
      <BankPanel lines={bankLines} accounts={accounts.map((a) => `${a.code} ${a.name}`)} ledgerBalance={balancesOf(entries).get("1010 Bank — Main") ?? 0n}
        cashBalances={accounts.filter((a) => a.role === "cash").map((a) => ({ account: `${a.code} ${a.name}`, balanceMinor: balancesOf(entries).get(`${a.code} ${a.name}`) ?? 0n }))} currency={currency} locale={locale}
        onImport={(text: string) => {
          const { lines, errors, format } = parseBankStatement(text, currency, uuidv7, parseBankCsv);
          setBankLines((prev) => matchBankLines([...prev, ...lines], entries, "1010 Bank — Main"));
          setAnnounce(errors.length
            ? `Imported ${lines.length} bank lines (${format}). ${errors.join("; ")}`
            : `Imported ${lines.length} bank lines (${format})`);
        }}
        onCreateDraft={(line: BankLine) => {
          setStatus("draft");
          setReversesSeq(null);
          setDraftId(uuidv7());
          try { setJournalDate(parseDate(line.date)); } catch { /* keep */ }
          dispatch({ type: "replaceAll", lines: [
            { id: uuidv7(), account: "1010 Bank — Main", description: line.description, amountMinor: line.amountMinor },
            { id: uuidv7(), account: "", description: "", amountMinor: -line.amountMinor },
            blank(),
          ] });
          setAnnounce("Journal draft created from bank line. Choose the other account.");
          focusCell(1, 0, true);
        }}
        onCode={(line: BankLine, account: string) => {
          if (!account || account === "1010 Bank — Main") {
            setAnnounce("Choose an account other than Bank to code this line."); return;
          }
          void postEntry(entries, {
            id: uuidv7(), idempotencyKey: `bank-code-${line.id}`,
            date: line.date, lockDate, currency,
            lines: [
              { id: uuidv7(), account: "1010 Bank — Main", description: line.description, amountMinor: line.amountMinor },
              { id: uuidv7(), account, description: line.description, amountMinor: -line.amountMinor },
            ],
          }).then(({ entry }) => {
            setEntries((prev) => [...prev, entry]);
            setBankLines((prev) => prev.map((l) => l.id === line.id
              ? { ...l, matchedEntrySeq: entry.seq } : l));
            setAnnounce(`Coded bank line to ${account}, entry #${entry.seq}`);
            record(`Bank line coded to ${account}`);
          }).catch((err: Error) => setAnnounce(err.message));
        }} />
      )}
      {activity.length > 0 && (
        <section aria-label="Activity log" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
          <h2 className="text-sm font-semibold">Activity</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {[...activity].reverse().slice(0, 20).map((a, i) => (
              <li key={i} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
                <span className="text-xs text-ink-muted">{a.at.slice(0, 16).replace("T", " ")}</span>
                <span>{a.text}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {(section === "inventory") && (
      <InventoryPanel items={items} activity={activity} currency={currency} locale={locale}
        onAdd={(sku: string, name: string, quantity: string, unitCost: string, unit: string, category: string, location: string) => {
          const cost = parseMoney(unitCost, currency);
          const qty = Number(quantity);
          if (!sku.trim() || !name.trim() || !Number.isFinite(qty) || qty < 0 || !cost.ok) {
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
          const delta = Number(deltaText);
          try {
            const lines = stockAdjustmentLines(item, delta, uuidv7);
            void postEntry(entries, {
              id: uuidv7(), idempotencyKey: `stock-${item.id}-${Date.now()}`,
              date: journalDate.toString(), lockDate, currency, lines,
            }).then(({ entry }) => {
              setEntries((prev) => [...prev, entry]);
              setItems((prev) => prev.map((i) => i.id === item.id
                ? { ...i, quantity: i.quantity + delta } : i));
              setAnnounce(`Stock adjusted for ${item.sku}, entry #${entry.seq}`);
              record(`Stock ${delta > 0 ? "+" : ""}${delta} ${item.sku}, entry #${entry.seq}`);
            }).catch((err: Error) => setAnnounce(err.message));
          } catch (err) {
            setAnnounce(err instanceof Error ? err.message : "Stock adjustment refused");
          }
        }}
        onCount={(item: InventoryItem, countedText: string) => {
          try {
            const delta = stockCountDelta(item, Number(countedText));
            if (delta === 0) { setAnnounce(`Stock count matches for ${item.sku}`); return; }
            const lines = stockAdjustmentLines(item, delta, uuidv7);
            void postEntry(entries, {
              id: uuidv7(), idempotencyKey: `stock-count-${item.id}-${Date.now()}`,
              date: journalDate.toString(), lockDate, currency, lines,
            }).then(({ entry }) => {
              setEntries((prev) => [...prev, entry]);
              setItems((prev) => prev.map((i) => i.id === item.id
                ? { ...i, quantity: i.quantity + delta } : i));
              setAnnounce(`Stock count adjusted for ${item.sku}, entry #${entry.seq}`);
              record(`Stock ${delta > 0 ? "+" : ""}${delta} ${item.sku} (count), entry #${entry.seq}`);
            }).catch((err: Error) => setAnnounce(err.message));
          } catch (err) {
            setAnnounce(err instanceof Error ? err.message : "Stock count refused");
          }
        }} />
      )}
      {(section === "assets") && (
      <AssetsPanel assets={assets} currency={currency} locale={locale}
        onAdd={(name: string, costText: string, lifeText: string, salvageText: string, acquiredOn: string) => {
          const cost = parseMoney(costText, currency);
          const life = Number(lifeText);
          const salvage = salvageText.trim() ? parseMoney(salvageText, currency) : null;
          if (!name.trim() || !cost.ok || cost.amountMinor <= 0n || !Number.isFinite(life) || life <= 0
            || (salvage && (!salvage.ok || salvage.amountMinor < 0n || salvage.amountMinor >= cost.amountMinor))) {
            setAnnounce("Asset needs name, positive cost, life in years and salvage below cost");
            return;
          }
          const assetId = uuidv7();
          void postEntry(entries, {
            id: uuidv7(), idempotencyKey: `asset-${assetId}`,
            date: journalDate.toString(), lockDate, currency,
            lines: acquisitionLines(name.trim(), cost.amountMinor, "1010 Bank — Main", uuidv7),
          }).then(({ entry }) => {
            setEntries((prev) => [...prev, entry]);
            setAssets((prev) => [...prev, {
              id: assetId, name: name.trim(), costMinor: cost.amountMinor,
              lifeYears: life, monthsDepreciated: 0, salvageMinor: salvage?.ok ? salvage.amountMinor : undefined, acquiredOn: acquiredOn || journalDate.toString(),
            }]);
            setAnnounce(`Asset ${name.trim()} acquired from bank, entry #${entry.seq}`);
          }).catch((err: Error) => setAnnounce(err.message));
        }}
        onDepreciate={(asset: FixedAsset) => {
          try {
            const lines = depreciationLines(asset, uuidv7);
            void postEntry(entries, {
              id: uuidv7(), idempotencyKey: `dep-${asset.id}-${asset.monthsDepreciated}`,
              date: journalDate.toString(), lockDate, currency, lines,
            }).then(({ entry }) => {
              setEntries((prev) => [...prev, entry]);
              setAssets((prev) => prev.map((a) => a.id === asset.id
                ? { ...a, monthsDepreciated: a.monthsDepreciated + 1 } : a));
              setAnnounce(`Depreciation posted for ${asset.name}, entry #${entry.seq}`);
            }).catch((err: Error) => setAnnounce(err.message));
          } catch (err) {
            setAnnounce(err instanceof Error ? err.message : "Depreciation refused");
          }
        }} />
      )}
      {(section === "reports") && (
      <BudgetsPanel budgets={budgets} entries={entries} chart={accounts} currency={currency} locale={locale}
        onAdd={(account: string, month: string, amountText: string) => {
          const amount = parseMoney(amountText, currency);
          if (!account || !/^\d{4}-\d{2}$/.test(month) || !amount.ok) {
            setAnnounce("Budget needs account, month YYYY-MM and a valid amount");
            return;
          }
          setBudgets((prev) => [...prev.filter((b) => !(b.account === account && b.month === month)),
            { id: uuidv7(), account, month, amountMinor: amount.amountMinor }]);
          setAnnounce(`Budget set for ${account} ${month}`);
        }}
        onRemove={(id: string) => setBudgets((prev) => prev.filter((b) => b.id !== id))} />
      )}
      {(section === "reports") && (
      <ProjectsPanel projects={projects} entries={entries} currency={currency} locale={locale}
        onAdd={(name: string) => {
          if (!name.trim()) { setAnnounce("Project needs a name"); return; }
          setProjects((prev) => prev.includes(name.trim()) ? prev : [...prev, name.trim()]);
          setAnnounce(`Project ${name.trim()} added`);
        }}
        onTagDraft={(name: string) => {
          dispatch({ type: "replaceAll", lines: draftLines.map((l) => ({ ...l, project: name })) });
          setAnnounce(`Draft tagged ${name}`);
        }} />
      )}
      {(section === "settings") && (
      <><WorkflowPanel currency={currency} />
      <ClosablePanel /><SyncPanel onExport={exportEncryptedBooks} onImport={importEncryptedBooks} onPushRelay={pushEncryptedRelay} onPullRelay={pullEncryptedRelay} /></>
      )}
      {(section === "reports") && (
      <AuditExportPanel entries={entries} activity={activity} />
      )}
      {(section === "bank") && (
      <BankRulesPanel rules={bankRules} lines={bankLines} chart={accounts}
        onAdd={(contains: string, account: string) => {
          if (!contains.trim() || !account) { setAnnounce("Rule needs text and an account"); return; }
          setBankRules((prev) => [...prev, { id: uuidv7(), contains: contains.trim(), account }]);
          setAnnounce(`Bank rule added: ${contains.trim()}`);
        }}
        onRemove={(id: string) => setBankRules((prev) => prev.filter((r) => r.id !== id))}
        onCreateDraft={(line: BankLine, account: string) => {
          dispatch({ type: "replaceAll", lines: [
            { id: uuidv7(), account: "1010 Bank — Main", description: line.description, amountMinor: line.amountMinor },
            { id: uuidv7(), account, description: line.description, amountMinor: -line.amountMinor },
          ] });
          setAnnounce(`Categorised draft created: ${account}`);
        }} />
      )}
      {(section === "tax") && (
      <section aria-label="Tax overview" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">Tax · {pack.country} · {currency}</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Worksheet first for your country pack, then e-invoice and export tools.
          Starter summaries from coded posted lines, not filing or lodgement advice.
        </p>
      </section>
      )}
      {(section === "dashboard" || section === "reports") && (
      <CashflowPanel documents={documents} pack={pack} currency={currency} locale={locale} openingMinor={balancesOf(entries).get("1010 Bank — Main") ?? 0n} />
      )}
      {(section === "bank") && (
      <ImportJournalPanel onImport={(text: string) => {
          const result = parseJournalCsv(text, currency, uuidv7);
          if (!result.lines.length) {
            setAnnounce(result.errors.join("; ") || "No journal lines found");
            return;
          }
          dispatch({ type: "replaceAll", lines: result.lines });
          setAnnounce(`${result.source} journal loaded as draft: ${result.lines.length} lines${result.date ? `, ${result.date}` : ""}${result.errors.length ? `. Skipped: ${result.errors.join("; ")}` : ""}`);
        }} />
      )}
      {(section === "settings") && (
      <CompaniesPanel companies={companyState.companies} active={companyState.active}
        onSwitch={(name: string) => {
          localStorage.setItem("ledgink.activeCompany", name);
          window.location.reload();
        }}
        onAdd={(name: string) => {
          if (!name.trim() || companyState.companies.includes(name.trim())) {
            setAnnounce("Company needs a new name");
            return;
          }
          localStorage.setItem("ledgink.companies",
            JSON.stringify([...companyState.companies, name.trim()]));
          localStorage.setItem("ledgink.activeCompany", name.trim());
          window.location.reload();
        }} />
      )}
      {(section === "dashboard" || section === "invoices") && (
      <RemindersPanel documents={documents} pack={pack} currency={currency} locale={locale} />
      )}
      {(section === "invoices") && (
      <TimesheetPanel onCreate={(contact: string, text: string) => {
          const { rows, errors } = parseTimesheet(text);
          if (!contact.trim() || !rows.length) {
            setAnnounce(errors.join("; ") || "Timesheet needs contact and rows");
            return;
          }
          const lines = rows.map((r) => {
            const rate = parseMoney(r.rate, currency);
            const amount = rate.ok ? timesheetAmountMinor(r.hours, rate.amountMinor) : 0n;
            return { description: `${r.description} (${r.hours}h @ ${r.rate})`,
              amount: (Number(amount) / 100).toFixed(2), taxCode: "" };
          });
          createDocument("invoice", contact, lines, "", "");
          if (errors.length) setAnnounce(`Skipped: ${errors.join("; ")}`);
        }} />
      )}
      {(section === "assets") && (
      <LoanPanel currency={currency} locale={locale}
        onPostPayment={(row: LoanRow) => {
          void postEntry(entries, {
            id: uuidv7(), idempotencyKey: `loan-${row.month}-${Date.now()}`,
            date: journalDate.toString(), lockDate, currency,
            lines: loanPaymentLines(row, uuidv7),
          }).then(({ entry }) => {
            setEntries((prev) => [...prev, entry]);
            setAnnounce(`Loan payment month ${row.month} posted, entry #${entry.seq}`);
          }).catch((err: Error) => setAnnounce(err.message));
        }} />
      )}
      {(section === "reports") && (
      <ReportPackPanel entries={entries} chart={accounts} documents={documents} pack={pack} currency={currency} locale={locale} />
      )}
      {(section === "invoices") && (
      <RecurringPanel list={recurringInvoices} currency={currency} locale={locale}
        onAdd={(contact: string, description: string, amount: string, intervalDays: string) => {
          const parsed = parseMoney(amount, currency);
          const days = Number(intervalDays);
          if (!contact.trim() || !parsed.ok || parsed.amountMinor <= 0n || !(days > 0)) {
            setAnnounce("Recurring needs contact, positive amount and interval");
            return;
          }
          setRecurringInvoices((prev) => [...prev, {
            id: uuidv7(), contact: contact.trim(), description: description.trim() || "Recurring services",
            amountMinor: parsed.amountMinor, intervalDays: days,
            nextDate: journalDate.toString(),
          }]);
          setAnnounce(`Recurring invoice added for ${contact.trim()}`);
        }}
        onGenerate={() => {
          const today = journalDate.toString();
          const due = dueRecurring(recurringInvoices, today);
          if (!due.length) { setAnnounce("No recurring invoices due"); return; }
          setDocuments((prev) => {
            let docs = prev;
            for (const r of due) {
              docs = [...docs, {
                id: uuidv7(), number: nextDocNumber(docs, "invoice"), kind: "invoice" as const,
                contact: r.contact, date: today,
                dueDate: journalDate.add({ days: 30 }).toString(),
                lines: [{ description: r.description, account: "4000 Sales",
                  amountMinor: r.amountMinor, taxCode: r.taxCode }],
                status: "draft" as const, paidMinor: 0n, entrySeq: null,
              }];
            }
            return docs;
          });
          setRecurringInvoices((prev) => prev.map((r) => due.some((d) => d.id === r.id) ? advance(r) : r));
          setAnnounce(`${due.length} recurring invoice draft${due.length > 1 ? "s" : ""} created`);
        }}
        onRemove={(id: string) => setRecurringInvoices((prev) => prev.filter((r) => r.id !== id))} />
      )}
      {(section === "invoices") && (
      <PaymentLinkPanel documents={documents} pack={pack} currency={currency} locale={locale} />
      )}
      {(section === "invoices") && (
      <StatementPanel documents={documents} pack={pack} currency={currency} locale={locale} kind="invoice" title="Customer statements" />
      )}
      {(section === "bills") && (
      <StatementPanel documents={documents} pack={pack} currency={currency} locale={locale} kind="bill" title="Supplier statements" />
      )}
      {(section === "settings") && (
      <DemoSeedPanel hasEntries={entries.length > 0} onSeed={() => {
          void (async () => {
            let current = entries;
            for (const demo of DEMO_ENTRIES) {
              const { entry } = await postEntry(current, {
                id: uuidv7(), idempotencyKey: `demo-${demo.description}`,
                date: journalDate.toString(), lockDate: null, currency,
                lines: demo.lines.map(([account, amountMinor, taxCode, isTaxLine]) => ({
                  id: uuidv7(), account, description: demo.description, amountMinor, taxCode, isTaxLine,
                })),
              });
              current = [...current, entry];
            }
            setEntries(current);
            setContacts((prev) => [...new Set([...prev, ...DEMO_CONTACTS])]); setContactDetails((prev) => ({ ...DEMO_CONTACT_DETAILS, ...prev }));
            setItems((prev) => [...prev, ...DEMO_ITEMS.map((i) => ({ id: uuidv7(), ...i }))]);
            setBankLines((prev) => [...prev, ...demoBankLines(journalDate.toString(), uuidv7)]);
            setDocuments((prev) => [...prev,
              { id: uuidv7(), number: nextDocNumber(prev, "invoice"), kind: "invoice" as const,
                contact: "Acme Design Co", date: journalDate.toString(),
                dueDate: journalDate.add({ days: 14 }).toString(),
                lines: [{ description: "Bookkeeping services", account: "4000 Sales", amountMinor: 15000000n }],
                status: "draft" as const, paidMinor: 0n, entrySeq: null },
              { id: uuidv7(), number: nextDocNumber(prev, "bill"), kind: "bill" as const,
                contact: "City Supplies", date: journalDate.toString(),
                dueDate: journalDate.add({ days: 30 }).toString(),
                lines: [{ description: "Office supplies", account: "5000 Rent", amountMinor: 2500000n }],
                status: "draft" as const, paidMinor: 0n, entrySeq: null },
            ]);
            setAnnounce("Demo data loaded: 5 entries, invoice and bill drafts, contacts, items and bank lines");
            record("Demo data loaded");
          })().catch((err: Error) => setAnnounce(err.message));
        }} />
      )}
      {(section === "payroll") && (
      <ExpenseClaimsPanel chart={accounts}
        onClaim={(employee: string, description: string, amount: string, account: string) => {
          const parsed = parseMoney(amount, currency);
          try {
            if (!parsed.ok) throw new Error("Claim amount invalid");
            const lines = expenseClaimLines(employee, description, parsed.amountMinor, account, uuidv7);
            void postEntry(entries, { id: uuidv7(), idempotencyKey: `claim-${Date.now()}`,
              date: journalDate.toString(), lockDate, currency, lines })
              .then(({ entry }) => { setEntries((prev) => [...prev, entry]);
                setAnnounce(`Expense claim posted for ${employee}, entry #${entry.seq}`); })
              .catch((err: Error) => setAnnounce(err.message));
          } catch (err) { setAnnounce(err instanceof Error ? err.message : "Claim refused"); }
        }}
        onReimburse={(employee: string, amount: string) => {
          const parsed = parseMoney(amount, currency);
          if (!parsed.ok || parsed.amountMinor <= 0n || !employee.trim()) {
            setAnnounce("Reimbursement needs employee and positive amount"); return;
          }
          void postEntry(entries, { id: uuidv7(), idempotencyKey: `reimburse-${Date.now()}`,
            date: journalDate.toString(), lockDate, currency,
            lines: reimbursementLines(employee, parsed.amountMinor, uuidv7) })
            .then(({ entry }) => { setEntries((prev) => [...prev, entry]);
              setAnnounce(`Reimbursed ${employee}, entry #${entry.seq}`); })
            .catch((err: Error) => setAnnounce(err.message));
        }} />
      )}
      {(section === "payroll") && (
      <MileagePanel onPost={(employee: string, trip: string, km: string, rate: string) => {
          const parsedRate = parseMoney(rate, currency);
          try {
            if (!parsedRate.ok || !employee.trim()) throw new Error("Mileage needs employee, km and rate");
            const amount = mileageAmountMinor(km, parsedRate.amountMinor);
            void postEntry(entries, { id: uuidv7(), idempotencyKey: `mileage-${Date.now()}`,
              date: journalDate.toString(), lockDate, currency,
              lines: mileageLines(employee, trip, km, amount, uuidv7) })
              .then(({ entry }) => { setEntries((prev) => [...prev, entry]);
                setAnnounce(`Mileage posted for ${employee}, entry #${entry.seq}`); })
              .catch((err: Error) => setAnnounce(err.message));
          } catch (err) { setAnnounce(err instanceof Error ? err.message : "Mileage refused"); }
        }} />
      )}
      {(section === "orders") && (
      <ReceivingPanel documents={documents} pack={pack} currency={currency} locale={locale}
        onReceive={(doc: Document) => {
          void postEntry(entries, { id: uuidv7(), idempotencyKey: `receive-${doc.id}`,
            date: journalDate.toString(), lockDate, currency,
            lines: receivingLines(doc, pack, uuidv7) })
            .then(({ entry }) => {
              setEntries((prev) => [...prev, entry]);
              setDocuments((prev) => {
                const bill = convertDocument(doc, prev, uuidv7(), journalDate.toString(), journalDate.add({ days: 30 }).toString());
                return [...prev.filter((d) => d.id !== doc.id), bill];
              });
              setAnnounce(`Goods received for ${doc.number}, entry #${entry.seq}, bill draft created`);
              record(`Received ${doc.number}, entry #${entry.seq}`);
            }).catch((err: Error) => setAnnounce(err.message));
        }} />
      )}
      {(section === "inventory") && (
      <PriceListPanel items={items} currency={currency} locale={locale}
        onSetPrice={(item: InventoryItem, price: string) => {
          const parsed = parseMoney(price, currency);
          if (!parsed.ok || parsed.amountMinor <= 0n) { setAnnounce("Sale price must be positive"); return; }
          setItems((prev) => prev.map((i) => i.id === item.id ? { ...i, salePriceMinor: parsed.amountMinor } : i));
          setAnnounce(`Price set for ${item.sku}`);
        }}
        onInvoice={(item: InventoryItem) => {
          if (!item.salePriceMinor) return;
          createDocument("invoice", "Walk-in customer",
            [{ description: `${item.sku} ${item.name}`,
               amount: (Number(item.salePriceMinor) / 100).toFixed(2), taxCode: "" }], "", "");
        }} />
      )}
      {(section === "inventory") && (
      <BarcodeSearchPanel items={items} currency={currency} locale={locale}
        onInvoice={(item: InventoryItem) => {
          if (!item.salePriceMinor) return;
          createDocument("invoice", "Walk-in customer",
            [{ description: `${item.sku} ${item.name}`,
               amount: (Number(item.salePriceMinor) / 100).toFixed(2), taxCode: "" }], "", "");
        }} />
      )}
      {(section === "payroll") && (
      <PayslipPanel currency={currency} locale={locale}
        onPost={(employee: string, gross: string, tax: string, superAmt: string) => {
          const g = parseMoney(gross, currency); const t = parseMoney(tax || "0", currency);
          const sup = parseMoney(superAmt || "0", currency);
          try {
            if (!g.ok || !t.ok || !sup.ok) throw new Error("Payslip amounts invalid");
            const slip = makePayslip(employee, g.amountMinor, t.amountMinor, sup.amountMinor);
            void postEntry(entries, { id: uuidv7(), idempotencyKey: `payslip-${Date.now()}`,
              date: journalDate.toString(), lockDate, currency,
              lines: payrollLines([{ employee: slip.employee, grossMinor: slip.grossMinor,
                taxMinor: slip.taxMinor, superMinor: slip.superMinor, netMinor: slip.netMinor }], uuidv7) })
              .then(({ entry }) => { setEntries((prev) => [...prev, entry]);
                setAnnounce(`Payroll posted for ${slip.employee}, entry #${entry.seq}`); })
              .catch((err: Error) => setAnnounce(err.message));
          } catch (err) { setAnnounce(err instanceof Error ? err.message : "Payslip refused"); }
        }} />
      )}
      {(section === "payroll") && (
      <LeavePanel />
      )}
      {(section === "payroll") && (
      <SuperPanel currency={currency} locale={locale} country={pack.country}
        onPost={(employee: string, earnings: string, rate: string) => {
          const parsed = parseMoney(earnings, currency);
          try {
            if (!parsed.ok || !employee.trim()) throw new Error("Super needs employee and earnings");
            const amount = superGuarantee(parsed.amountMinor, Number(rate));
            void postEntry(entries, { id: uuidv7(), idempotencyKey: `super-${Date.now()}`,
              date: journalDate.toString(), lockDate, currency,
              lines: superLines(employee, amount, uuidv7) })
              .then(({ entry }) => { setEntries((prev) => [...prev, entry]);
                setAnnounce(`Super payable posted for ${employee}, entry #${entry.seq}`); })
              .catch((err: Error) => setAnnounce(err.message));
          } catch (err) { setAnnounce(err instanceof Error ? err.message : "Super refused"); }
        }} />
      )}
      {(section === "tax" && pack.country === "AU") && (
      <TaxWorksheetPanel entries={entries} currency={currency} locale={locale}
        title="BAS worksheet (AU)" codes={["GST", "GST-INC", "FRE", "EXP"]}
        note="Starter worksheet from GST-coded posted lines. G1 is net sales here, add GST for the inclusive label. Not lodgement advice."
        labels={{ sales: "G1 Total sales (net)", purchases: "G11 Non-capital purchases (net)",
          output: "1A GST on sales", input: "1B GST on purchases", net: "Net GST payable / (refund)" }} />
      )}
      {(section === "tax" && pack.country === "GB") && (
      <TaxWorksheetPanel entries={entries} currency={currency} locale={locale}
        title="VAT return boxes (UK)" codes={["VAT20", "VAT5", "ZERO", "EXEMPT", "RC"]}
        note="Starter boxes from VAT-coded posted lines. Box 6 and 7 are net values here. Not filing advice."
        labels={{ sales: "Box 6 Total sales (net)", purchases: "Box 7 Total purchases (net)",
          output: "Box 1 VAT due on sales", input: "Box 4 VAT reclaimed", net: "Box 5 Net VAT payable / (reclaim)" }} />
      )}
      {(section === "tax" && pack.country === "NZ") && (
      <TaxWorksheetPanel entries={entries} currency={currency} locale={locale}
        title="GST return summary (NZ)" codes={["GST15", "GST15-INC", "ZERO", "EXEMPT"]}
        note="Starter summary from GST15-coded posted lines, NZ pack added. Not filing advice."
        labels={{ sales: "Total sales (net)", purchases: "Total purchases (net)",
          output: "GST collected", input: "GST credits", net: "Net GST payable / (refund)" }} />
      )}
      {(section === "tax" && pack.country === "PK") && (
      <TaxWorksheetPanel entries={entries} currency={currency} locale={locale}
        title="FBR sales tax summary (PK)" codes={["GST18", "GST18-INC", "ZERO", "EXEMPT"]}
        note="Starter summary from sales-tax-coded posted lines for the FBR monthly return working papers. Annexure detail and filing stay with you or your tax adviser."
        labels={{ sales: "Taxable sales (net)", purchases: "Taxable purchases (net)",
          output: "Output sales tax", input: "Input sales tax", net: "Net sales tax payable / (adjustable)" }} />
      )}
      {(section === "tax") && (
      <UblPanel documents={documents} pack={pack} currency={currency} />
      )}
      {(section === "tax") && (
      <PeppolPanel documents={documents} />
      )}
      {(section === "tax") && (
      <SaftPanel accounts={accounts} entries={entries} currency={currency} />
      )}
      {(section === "tax") && (
      <FxRevaluationPanel documents={documents} pack={pack} currency={currency} locale={locale}
        onPost={(rows: Revaluation[], rate: string) => {
          if (!rows.length) { setAnnounce("Nothing to revalue at that rate"); return; }
          void postEntry(entries, {
            id: uuidv7(), idempotencyKey: `fx-reval-${rate}-${Date.now()}`,
            date: journalDate.toString(), lockDate, currency,
            lines: revaluationLines(rows, rate, uuidv7),
          }).then(({ entry }) => {
            setEntries((prev) => [...prev, entry]);
            setAnnounce(`FX revaluation posted, entry #${entry.seq}`);
            record(`FX revaluation @ ${rate}, entry #${entry.seq}`);
          }).catch((err: Error) => setAnnounce(err.message));
        }} />
      )}
      {(section === "bills") && (
      <ReceiptPanel onDraft={(vendor: string, total: string, date: string) => {
          createDocument("bill", vendor,
            [{ description: "Receipt", amount: total, taxCode: "" }], "", "", date || undefined);
        }} />
      )}
      {(section === "bank") && (
      <CategorisePanel entries={entries} />
      )}
      {(section === "payroll") && (
      <PayrollPanel currency={currency} locale={locale} country={pack.country} onImport={(text: string, period: string) => {
        const { rows, errors } = parsePayrollCsv(text, currency);
        if (!rows.length) { setAnnounce(errors.join("; ") || "No payroll rows"); return; }
        void postEntry(entries, {
          id: uuidv7(), idempotencyKey: `payroll-${period}-${rows.map((r) => r.employee).join("-")}`,
          date: journalDate.toString(), lockDate, currency,
          lines: payrollLines(rows, uuidv7, pack.country),
        }).then(({ entry }) => {
          setEntries((prev) => [...prev, entry]);
          setAnnounce(`Payroll ${period} posted for ${rows.length} employees, entry #${entry.seq}${errors.length ? `. Skipped: ${errors.join("; ")}` : ""}`);
          record(`Payroll posted ${rows.length} employees, entry #${entry.seq}`);
        }).catch((err: Error) => setAnnounce(err.message));
      }} />
      )}
      {(section === "settings") && (
      <OpeningBalances chart={accounts} onPost={(rows: { account: string; amount: string }[]) => {
        const parsed = rows.filter((r) => r.account && r.amount.trim())
          .map((r) => ({ account: r.account, parsed: parseMoney(r.amount, currency) }));
        if (!parsed.length || parsed.some((r) => !r.parsed.ok)) {
          setAnnounce("Opening balances need an account and a valid amount on every row");
          return;
        }
        const lines = parsed.map((r) => ({
          id: uuidv7(), account: r.account, description: "Opening balance",
          amountMinor: r.parsed.ok ? r.parsed.amountMinor : 0n,
        }));
        const difference = -lines.reduce((n, l) => n + l.amountMinor, 0n);
        if (difference !== 0n) {
          lines.push({ id: uuidv7(), account: "3100 Retained earnings",
            description: "Opening balance difference", amountMinor: difference });
        }
        void postEntry(entries, {
          id: uuidv7(), idempotencyKey: `opening-${Date.now()}`,
          date: journalDate.toString(), lockDate, currency, lines,
        }).then(({ entry }) => {
          setEntries((prev) => [...prev, entry]);
          setAnnounce(`Opening balances posted as entry #${entry.seq}`); record(`Opening balances posted as entry #${entry.seq}`);
        }).catch((err: Error) => setAnnounce(err.message));
      }} />
      )}
      {(section === "contacts") && (
      <ContactsChart contacts={contacts} contactDetails={contactDetails} onContactDetail={(name: string, field: string, value: string) => setContactDetails((prev) => ({ ...prev, [name]: { ...prev[name], [field]: value } }))} documents={documents} pack={pack}
        currency={currency} locale={locale} chart={accounts}
        onAddContact={(name: string) => {
          const trimmed = name.trim();
          if (!trimmed) { setAnnounce("Contact name required"); return; }
          setContacts((prev) => prev.includes(trimmed) ? prev : [...prev, trimmed]);
        }}
        onAddAccount={(code: string, name: string, role: string) => {
          if (!/^\d+$/.test(code.trim()) || !name.trim()) { setAnnounce("Account needs a numeric code and a name"); return; }
          if (accounts.some((a) => a.code === code.trim())) { setAnnounce(`Account ${code.trim()} already exists`); return; }
          setAccounts((prev) => [...prev, { code: code.trim(), name: name.trim(), role }]);
          setAnnounce(`Account ${code.trim()} ${name.trim()} added`);
        }}
        onToggleArchive={(code: string) => setAccounts((prev) => prev.map((a) =>
          a.code === code ? { ...a, archived: !a.archived } : a))} />
      )}
      {(section === "contacts") && (
      <ChartImportPanel onImport={(text: string) => {
          const { accounts: added, errors } = parseChartCsv(text, accounts);
          if (added.length) setAccounts((prev) => [...prev, ...added]);
          setAnnounce(`${added.length} account${added.length === 1 ? "" : "s"} imported${errors.length ? `. ${errors.join("; ")}` : ""}`);
        }} />
      )}
  </fieldset></>);
}
