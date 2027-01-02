// SPDX-License-Identifier: Apache-2.0


import { parseDate } from "@internationalized/date";
import { minorToDecimal, parseMoney } from "../../core/money";
import { parseDecimal } from "../../core/decimal";
import { bankAccountLabel, roleAccountLabel } from "../../core/accounts";
import { formatDate, formatMonth, formatNumber } from "../../core/dates";
import { uuidv7 } from "../../core/id";
import { accountBalances as balancesOf, postEntry as postEntryCore } from "../../core/ledger";

import { type BankLine } from "../../core/bank";

import { parseJournalCsv } from "../../core/import-journal";
import { parseTimesheet, timesheetAmountMinor } from "../../core/timesheet";
import { loanPaymentLines, type LoanRow } from "../../core/loan";
import { isValidBudget } from "../../core/budgets";
import { addCompany } from "../../core/companies";
import { writeStored } from "../../core/prefs";
import { catchUp, dueRecurring, validInterval } from "../../core/recurring";
import { DEMO_CONTACTS, DEMO_CONTACT_DETAILS, DEMO_ENTRIES, DEMO_ITEMS, demoBankLines } from "../../core/demo-seed";


import { nextDocNumber } from "../../core/documents";
import type { ScreenPanelsContext } from "./screen-panels-context";
import { fill, joinMessages, localiseCountryName, makeL, errorAnnouncement } from "../../i18n/catalog";
import { pluralText } from "../../i18n/plurals";
import { countryMeta } from "../../core/company-profile";

export function ScreenPanelsTail({ ctx, postEntry }: { ctx: ScreenPanelsContext; postEntry: typeof postEntryCore }) {
  const { section, entries, accounts, draftLines, currency, locale, documents, pack, journalDate, bankLines, bankRules, activity, budgets, projects, role, companyState, setContactDetails, recurringInvoices, dispatch, setAnnounce, record, setEntries, setDocuments, setContacts, setBankLines, setBankRules, setItems, setBudgets, setProjects, setRecurringInvoices, lockDate, createDocument, exportEncryptedBooks, importEncryptedBooks, pushEncryptedRelay, pullEncryptedRelay, applySyncCommands, BudgetsPanel, ProjectsPanel, WorkflowPanel, SetupToolsPanel, SyncPanel, AuditExportPanel, BankRulesPanel, CashflowPanel, ImportJournalPanel, CompaniesPanel, RemindersPanel, TimesheetPanel, LoanPanel, ReportPackPanel, RecurringPanel, PaymentLinkPanel, StatementPanel, DemoSeedPanel } = ctx;
  const L = makeL(locale);
  return (<>
      {(section === "reports") && (
      <BudgetsPanel budgets={budgets} entries={entries} chart={accounts} currency={currency} locale={locale}
        onAdd={(account: string, month: string, amountText: string) => {
          const amount = parseMoney(amountText, currency, locale);
          if (!amount.ok || !isValidBudget({ id: "", account, month, amountMinor: amount.amountMinor })) {
            setAnnounce("Budget needs account, month YYYY-MM and a valid amount");
            return;
          }
          setBudgets((prev) => [...prev.filter((b) => !(b.account === account && b.month === month)),
            { id: uuidv7(), account, month, amountMinor: amount.amountMinor }]);
          setAnnounce(`Budget set for ${account} ${formatMonth(month, locale)}`);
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
      <><WorkflowPanel currency={currency} locale={locale} />
      <SetupToolsPanel locale={locale} currency={currency} /><SyncPanel entries={entries} locale={locale} company={companyState.active} role={role} onExport={exportEncryptedBooks} onImport={importEncryptedBooks} onPushRelay={pushEncryptedRelay} onPullRelay={pullEncryptedRelay} onApplyCommands={applySyncCommands} /></>
      )}
      {(section === "reports") && (
      <AuditExportPanel entries={entries} activity={activity} locale={locale} />
      )}
      {(section === "bank") && (
      <BankRulesPanel rules={bankRules} lines={bankLines} chart={accounts} locale={locale}
        onAdd={(contains: string, account: string) => {
          if (!contains.trim() || !account) { setAnnounce("Rule needs text and an account"); return; }
          setBankRules((prev) => [...prev, { id: uuidv7(), contains: contains.trim(), account }]);
          setAnnounce(`Bank rule added: ${contains.trim()}`);
        }}
        onRemove={(id: string) => setBankRules((prev) => prev.filter((r) => r.id !== id))}
        onCreateDraft={(line: BankLine, account: string) => {
          dispatch({ type: "replaceAll", lines: [
            { id: uuidv7(), account: bankAccountLabel(accounts), description: line.description, amountMinor: line.amountMinor },
            { id: uuidv7(), account, description: line.description, amountMinor: -line.amountMinor },
          ] });
          setAnnounce(`Categorised draft created: ${account}`);
        }} />
      )}
      {(section === "tax") && (
      <section aria-label={L("Tax overview")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{fill(L("Tax · {country} · {currency}"), { country: localiseCountryName(locale, pack.country, countryMeta(pack.country).name), currency })}</h2>
        <p className="mt-1 text-sm text-ink-muted">
          {L("Worksheet first for your country pack, then e-invoice and export tools. Starter summaries from coded posted lines, not filing or lodgement advice.")}
        </p>
      </section>
      )}
      {(section === "dashboard" || section === "reports") && (
      <CashflowPanel documents={documents} pack={pack} currency={currency} locale={locale} openingMinor={balancesOf(entries).get(bankAccountLabel(accounts)) ?? 0n} />
      )}
      {(section === "bank") && (
      <ImportJournalPanel locale={locale} onImport={(text: string) => {
          const result = parseJournalCsv(text, currency, uuidv7);
          if (!result.lines.length) {
            setAnnounce(result.errors.length ? joinMessages(locale, result.errors) : L("No journal lines found"));
            return;
          }
          dispatch({ type: "replaceAll", lines: result.lines });
          const loaded = result.date
            ? pluralText(locale, result.lines.length, "journalLoadedDated", { source: result.source, date: formatDate(result.date, locale) })
            : pluralText(locale, result.lines.length, "journalLoaded", { source: result.source });
          setAnnounce(result.errors.length
            ? `${loaded}. ${fill(L("Skipped: {value}"), { value: joinMessages(locale, result.errors) })}`
            : loaded);
        }} />
      )}
      {(section === "settings") && (
      <CompaniesPanel companies={companyState.companies} active={companyState.active} locale={locale}
        onSwitch={(name: string) => {
          if (!companyState.companies.includes(name)) return;
          if (!writeStored("ledgink.activeCompany", name)) {
            setAnnounce("Browser storage full; saved to IndexedDB only. Export a backup.");
            return;
          }
          window.location.reload();
        }}
        onAdd={(name: string) => {
          const next = addCompany(companyState.companies, name);
          if (!next) { setAnnounce("Company needs a new name"); return; }
          if (!writeStored("ledgink.companies", JSON.stringify(next))
            || !writeStored("ledgink.activeCompany", next[next.length - 1]!)) {
            setAnnounce("Browser storage full; saved to IndexedDB only. Export a backup.");
            return;
          }
          window.location.reload();
        }} />
      )}
      {(section === "dashboard" || section === "invoices") && (
      <RemindersPanel documents={documents} pack={pack} currency={currency} locale={locale} />
      )}
      {(section === "invoices") && (
      <TimesheetPanel locale={locale} onCreate={(contact: string, text: string) => {
          const { rows, errors } = parseTimesheet(text, locale);
          const localErrors = joinMessages(locale, errors);
          if (!contact.trim() || !rows.length) {
            setAnnounce(localErrors || L("Timesheet needs contact and rows"));
            return;
          }
          let lines;
          try {
            lines = rows.map((r) => {
              const rate = parseMoney(r.rate, currency, locale);
              if (!rate.ok) throw new Error("Timesheet needs contact and rows");
              const amount = timesheetAmountMinor(r.hours, rate.amountMinor);
              return { description: `${r.description} (${r.hours}h @ ${r.rate})`,
                amount: minorToDecimal(amount, currency), taxCode: "" };
            });
          } catch (err) {
            setAnnounce(errorAnnouncement(err, "Timesheet needs contact and rows"));
            return;
          }
          createDocument("invoice", contact, lines, "", "");
          if (errors.length) setAnnounce(fill(L("Skipped: {value}"), { value: localErrors }));
        }} />
      )}
      {(section === "assets") && (
      <LoanPanel currency={currency} locale={locale}
        onPostPayment={(row: LoanRow) => {
          let lines;
          try { lines = loanPaymentLines(row, uuidv7, accounts); }
          catch (err) { setAnnounce(errorAnnouncement(err, "Loan payment does not balance")); return; }
          void postEntry(entries, {
            id: uuidv7(), idempotencyKey: `loan-${row.month}-${Date.now()}`,
            date: journalDate.toString(), lockDate, currency,
            lines,
          }).then(({ entry, duplicate }) => {
            if (!duplicate) setEntries((prev) => [...prev, entry]);
            setAnnounce(`Loan payment month ${formatNumber(row.month, locale)} posted, entry #${entry.seq}`);
          }).catch((err: Error) => setAnnounce(errorAnnouncement(err)));
        }} />
      )}
      {(section === "reports") && (
      <ReportPackPanel entries={entries} chart={accounts} documents={documents} pack={pack} currency={currency} locale={locale} />
      )}
      {(section === "invoices") && (
      <RecurringPanel list={recurringInvoices} currency={currency} locale={locale}
        onAdd={(contact: string, description: string, amount: string, intervalDays: string) => {
          const parsed = parseMoney(amount, currency, locale);
          const days = parseDecimal(intervalDays, locale) ?? Number.NaN;
          if (!contact.trim() || !parsed.ok || parsed.amountMinor <= 0n || !validInterval(days)) {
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
          // Catch up every missed period, each draft dated its
          // scheduled date, on the chart's revenue-role account
          // rather than a hardcoded sales label that a renamed or
          // custom chart may not contain.
          const salesAccount = roleAccountLabel(
            accounts?.filter((a) => /sales/i.test(a.name)), "revenue", "4000 Sales");
          const plans = due.map((r) => ({ r, ...catchUp(r, today) }));
          const created = plans.reduce((n, plan) => n + plan.dates.length, 0);
          if (!created) { setAnnounce("No recurring invoices due"); return; }
          setDocuments((prev) => {
            let docs = prev;
            for (const plan of plans) {
              for (const date of plan.dates) {
                const scheduled = parseDate(date);
                docs = [...docs, {
                  id: uuidv7(), number: nextDocNumber(docs, "invoice"), kind: "invoice" as const,
                  contact: plan.r.contact, date,
                  dueDate: scheduled.add({ days: 30 }).toString(),
                  lines: [{ description: plan.r.description, account: salesAccount,
                    amountMinor: plan.r.amountMinor, taxCode: plan.r.taxCode }],
                  status: "draft" as const, paidMinor: 0n, entrySeq: null,
                }];
              }
            }
            return docs;
          });
          setRecurringInvoices((prev) => prev.map((r) =>
            plans.find((plan) => plan.r.id === r.id)?.next ?? r));
          setAnnounce(pluralText(locale, created, "recurringDraftsCreated"));
        }}
        onRemove={(id: string) => setRecurringInvoices((prev) => prev.filter((r) => r.id !== id))} />
      )}
      {(section === "invoices") && (
      <PaymentLinkPanel documents={documents} pack={pack} currency={currency} locale={locale} />
      )}
      {(section === "invoices") && (
      <StatementPanel documents={documents} pack={pack} currency={currency} locale={locale} kind="invoice" title={L("Customer statements")} />
      )}
      {(section === "bills") && (
      <StatementPanel documents={documents} pack={pack} currency={currency} locale={locale} kind="bill" title={L("Supplier statements")} />
      )}
      {(section === "settings") && (
      <DemoSeedPanel hasEntries={entries.length > 0} locale={locale} onSeed={() => {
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
          })().catch((err: Error) => setAnnounce(errorAnnouncement(err)));
        }} />
      )}
  </>);
}
