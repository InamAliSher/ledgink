// SPDX-License-Identifier: Apache-2.0
import { makeL } from "../../i18n/catalog";


import { parseMoney } from "../../core/money";
import { formatDate } from "../../core/dates";
import { uuidv7 } from "../../core/id";
import { accountBalances as balancesOf, postEntry as postEntryCore } from "../../core/ledger";

import { parseDate } from "@internationalized/date";
import { dedupeBankLines, matchBankLines, parseBankCsv, type BankLine } from "../../core/bank";
import { parseBankStatement } from "../../core/bank-formats";

import { stockAdjustmentLines, stockCountDelta, type InventoryItem } from "../../core/inventory";
import { depreciationLines, type FixedAsset } from "../../core/assets";
import { canPost, type Role } from "../../core/roles";
import { parseJournalCsv } from "../../core/import-journal";
import { parseTimesheet, timesheetAmountMinor } from "../../core/timesheet";
import { loanPaymentLines, type LoanRow } from "../../core/loan";
import { advance, dueRecurring } from "../../core/recurring";
import { DEMO_CONTACTS, DEMO_CONTACT_DETAILS, DEMO_ENTRIES, DEMO_ITEMS, demoBankLines } from "../../core/demo-seed";

import { acquisitionLines } from "../../core/assets";

import { convertDocument, nextDocNumber, type Document } from "../../core/documents";
import { blank } from "./fixtures";
import type { ScreenPanelsContext } from "./screen-panels-context";
import { effectiveLockDate, moduleLockRefusal } from "../../core/module-locks";
import { ScreenPanelsMore } from "./screen-panels-more";
export function ScreenPanels({ ctx }: { ctx: ScreenPanelsContext }) {
  const { section, entries, accounts, draftLines, currency, locale, documents, pack, journalDate, bankLines, bankRules, items, activity, assets, budgets, projects, role, companyState, contacts, setContactDetails, recurringInvoices, dispatch, focusCell, setAnnounce, record, setEntries, setDocuments, setContacts, setBankLines, setBankRules, setItems, setAssets, setBudgets, setProjects, setRecurringInvoices, setRole, setStatus, setDraftId, setReversesSeq, setJournalDate, lockDate, setLockDate, moduleLocks, createDocument, postDocument, payDocument, exportEncryptedBooks, importEncryptedBooks, pushEncryptedRelay, pullEncryptedRelay, applySyncCommands, AssetsPanel, BankPanel, BudgetsPanel, ProjectsPanel, RolesPanel, WorkflowPanel, SetupToolsPanel, SyncPanel, AuditExportPanel, BankRulesPanel, CashflowPanel, ImportJournalPanel, CompaniesPanel, RemindersPanel, TimesheetPanel, LoanPanel, ReportPackPanel, RecurringPanel, PaymentLinkPanel, StatementPanel, DemoSeedPanel, Documents, InventoryPanel, Reports, TrialBalance } = ctx;
  const postEntry: typeof postEntryCore = async (...args) => {
    if (!canPost(role)) throw new Error("Viewer role is read-only. Switch role to post.");
    return postEntryCore(...args);
  };
  const viewer = !canPost(role);
  const ur = locale === "ur-PK";
  const L = makeL(locale);
  return (<>
      {viewer && (
        <p className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3 text-sm" role="status">
          {L("Viewer role is read-only. Panels are disabled; switch role in Settings to make changes.", "ناظر کردار صرف پڑھنے کے لیے ہے۔ پینلز بند ہیں؛ تبدیلی کے لیے ترتیبات میں کردار بدلیں۔")}
        </p>
      )}
      {(section === "settings") && (
      <section aria-label={L("Settings overview", "ترتیبات جائزہ")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{L("Settings", "ترتیبات")} · {companyState.active} · {currency} · {pack.country}</h2>
        <p className="mt-1 text-sm text-ink-muted">
          {L("Role first, then companies, backup and encrypted sync, opening balances, and demo data last. Books stay in this browser unless you export or push an encrypted copy.", "پہلے کردار، پھر کمپنیاں، بیک اپ اور خفیہ سنک، ابتدائی بیلنس، اور آخر میں ڈیمو ڈیٹا۔ کھاتے اسی براؤزر میں رہتے ہیں جب تک آپ خفیہ کاپی برآمد یا بھیج نہ دیں۔")}
        </p>
      </section>
      )}
      {(section === "settings") && (
      <RolesPanel role={role} locale={locale} onChange={(r: Role) => { setRole(r); setAnnounce(ur ? `کردار: ${r}` : `Role: ${r}`); }} />
      )}
      <fieldset disabled={viewer} className="m-0 min-w-0 border-0 p-0" aria-label={viewer ? L("Read-only panels", "صرف پڑھنے کے پینلز") : undefined}>
      {(section === "reports") && (
      <TrialBalance entries={entries} currency={currency} locale={locale} />
      )}
      {(section === "reports") && (
      <Reports entries={entries} chart={accounts} currency={currency} locale={locale}
        documents={documents} bankLines={bankLines} pack={pack} lockDate={lockDate} onLockPeriod={() => { setLockDate(journalDate.toString()); setAnnounce(`Period locked to ${journalDate.toString()}`); record(`Period locked to ${journalDate.toString()}`); }} today={journalDate.toString()} items={items} />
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
      <BankPanel entries={entries} lines={bankLines} accounts={accounts.map((a) => `${a.code} ${a.name}`)} ledgerBalance={balancesOf(entries).get("1010 Bank — Main") ?? 0n}
        cashBalances={accounts.filter((a) => a.role === "cash").map((a) => ({ account: `${a.code} ${a.name}`, balanceMinor: balancesOf(entries).get(`${a.code} ${a.name}`) ?? 0n }))} currency={currency} locale={locale}
        onImport={(text: string) => {
          const { lines, errors, format } = parseBankStatement(text, currency, uuidv7, parseBankCsv);
          setBankLines((prev) => matchBankLines([...prev, ...dedupeBankLines(prev, lines)], entries, "1010 Bank — Main"));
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
          const refusal = moduleLockRefusal("bank", line.date, lockDate, moduleLocks, locale);
          if (refusal) { setAnnounce(refusal); return; }
          if (!account || account === "1010 Bank — Main") {
            setAnnounce("Choose an account other than Bank to code this line."); return;
          }
          void postEntry(entries, {
            id: uuidv7(), idempotencyKey: `bank-code-${line.id}`,
            date: line.date, lockDate: effectiveLockDate("bank", lockDate, moduleLocks), currency,
            lines: [
              { id: uuidv7(), account: "1010 Bank — Main", description: line.description, amountMinor: line.amountMinor },
              { id: uuidv7(), account, description: line.description, amountMinor: -line.amountMinor },
            ],
          }).then(({ entry, duplicate }) => {
            if (!duplicate) setEntries((prev) => [...prev, entry]);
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
              date: journalDate.toString(), lockDate: effectiveLockDate("inventory", lockDate, moduleLocks), currency, lines,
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
              date: journalDate.toString(), lockDate: effectiveLockDate("inventory", lockDate, moduleLocks), currency, lines,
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
          }).then(({ entry, duplicate }) => {
            if (!duplicate) setEntries((prev) => [...prev, entry]);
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
      <><WorkflowPanel currency={currency} locale={locale} />
      <SetupToolsPanel locale={locale} /><SyncPanel locale={locale} company={companyState.active} role={role} onExport={exportEncryptedBooks} onImport={importEncryptedBooks} onPushRelay={pushEncryptedRelay} onPullRelay={pullEncryptedRelay} onApplyCommands={applySyncCommands} /></>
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
          setAnnounce(`${result.source} journal loaded as draft: ${result.lines.length} lines${result.date ? `, ${formatDate(result.date, locale)}` : ""}${result.errors.length ? `. Skipped: ${result.errors.join("; ")}` : ""}`);
        }} />
      )}
      {(section === "settings") && (
      <CompaniesPanel companies={companyState.companies} active={companyState.active} locale={locale}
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
          }).then(({ entry, duplicate }) => {
            if (!duplicate) setEntries((prev) => [...prev, entry]);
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
          })().catch((err: Error) => setAnnounce(err.message));
        }} />
      )}
      <ScreenPanelsMore ctx={ctx} postEntry={postEntry} />
  </fieldset></>);
}
