// SPDX-License-Identifier: Apache-2.0


import { parseMoney } from "../../core/money";
import { canonicalDecimal, parseDecimal } from "../../core/decimal";
import { roleAccountLabel } from "../../core/accounts";
import { uuidv7 } from "../../core/id";
import { postEntry as postEntryCore } from "../../core/ledger";


import { type InventoryItem } from "../../core/inventory";
import { parsePayrollCsv, payrollLines } from "../../core/payroll";
import { findIdempotentEntry, fxRevaluationKey, legacyFxRevaluationKey, legacyPayrollKey, payrollKey } from "../../core/idempotency";
import { revaluationLines, type Revaluation } from "../../core/fx-revaluation";
import { parseChartCsv } from "../../core/chart-import";
import { expenseClaimLines, reimbursementLines } from "../../core/expenses";
import { mileageAmountMinor, mileageLines } from "../../core/mileage";
import { receivingLines } from "../../core/receiving";
import { makePayslip } from "../../core/payslip";
import { superGuarantee, superLines } from "../../core/super";


import { convertDocument, type Document } from "../../core/documents";
import type { ScreenPanelsContext } from "./screen-panels-context";
import { effectiveLockDate, moduleLockRefusal } from "../../core/module-locks";
import { fill, joinMessages, makeL, errorAnnouncement } from "../../i18n/catalog";
import { pluralText } from "../../i18n/plurals";
import { formatMonth } from "../../core/dates";
export function ScreenPanelsMore({ ctx, postEntry }: { ctx: ScreenPanelsContext; postEntry: typeof postEntryCore }) {
  const { section, entries, accounts, currency, locale, documents, pack, journalDate, items, contacts, contactDetails, setContactDetails, setAnnounce, record, setEntries, setDocuments, setContacts, setAccounts, setItems, lockDate, moduleLocks, createDocument, FxRevaluationPanel, ChartImportPanel, ExpenseClaimsPanel, MileagePanel, ReceivingPanel, PriceListPanel, BarcodeSearchPanel, PayslipPanel, LeavePanel, SuperPanel, TaxWorksheetPanel, UblPanel, PeppolPanel, SaftPanel, ReceiptPanel, CategorisePanel, ContactsChart, OpeningBalances, PayrollPanel } = ctx;
  const L = makeL(locale);
  return (<>
      {(section === "payroll") && (
      <ExpenseClaimsPanel locale={locale} chart={accounts}
        onClaim={(employee: string, description: string, amount: string, account: string) => {
          const parsed = parseMoney(amount, currency, locale);
          try {
            if (!parsed.ok) throw new Error("Claim amount invalid");
            const lines = expenseClaimLines(employee, description, parsed.amountMinor, account, uuidv7, accounts);
            void postEntry(entries, { id: uuidv7(), idempotencyKey: `claim-${Date.now()}`,
              date: journalDate.toString(), lockDate, currency, lines })
              .then(({ entry }) => { setEntries((prev) => [...prev, entry]);
                setAnnounce(`Expense claim posted for ${employee}, entry #${entry.seq}`); })
              .catch((err: Error) => setAnnounce(errorAnnouncement(err)));
          } catch (err) { setAnnounce(errorAnnouncement(err, "Claim refused")); }
        }}
        onReimburse={(employee: string, amount: string) => {
          const parsed = parseMoney(amount, currency, locale);
          if (!parsed.ok || parsed.amountMinor <= 0n || !employee.trim()) {
            setAnnounce("Reimbursement needs employee and positive amount"); return;
          }
          void postEntry(entries, { id: uuidv7(), idempotencyKey: `reimburse-${Date.now()}`,
            date: journalDate.toString(), lockDate, currency,
            lines: reimbursementLines(employee, parsed.amountMinor, uuidv7, accounts) })
            .then(({ entry }) => { setEntries((prev) => [...prev, entry]);
              setAnnounce(`Reimbursed ${employee}, entry #${entry.seq}`); })
            .catch((err: Error) => setAnnounce(errorAnnouncement(err)));
        }} />
      )}
      {(section === "payroll") && (
      <MileagePanel locale={locale} onPost={(employee: string, trip: string, km: string, rate: string) => {
          const parsedRate = parseMoney(rate, currency, locale);
          try {
            if (!parsedRate.ok || !employee.trim()) throw new Error("Mileage needs employee, km and rate");
            const amount = mileageAmountMinor(km, parsedRate.amountMinor);
            const kmText = canonicalDecimal(km, locale) ?? km;
            void postEntry(entries, { id: uuidv7(), idempotencyKey: `mileage-${Date.now()}`,
              date: journalDate.toString(), lockDate, currency,
              lines: mileageLines(employee, trip, kmText, amount, uuidv7, accounts) })
              .then(({ entry }) => { setEntries((prev) => [...prev, entry]);
                setAnnounce(`Mileage posted for ${employee}, entry #${entry.seq}`); })
              .catch((err: Error) => setAnnounce(errorAnnouncement(err)));
          } catch (err) { setAnnounce(errorAnnouncement(err, "Mileage refused")); }
        }} />
      )}
      {(section === "orders") && (
      <ReceivingPanel documents={documents} pack={pack} currency={currency} locale={locale}
        onReceive={(doc: Document) => {
          const refusal = moduleLockRefusal("documents", journalDate.toString(), lockDate, moduleLocks, locale) ?? moduleLockRefusal("inventory", journalDate.toString(), lockDate, moduleLocks, locale);
          if (refusal) { setAnnounce(refusal); return; }
          void postEntry(entries, { id: uuidv7(), idempotencyKey: `receive-${doc.id}`,
            date: journalDate.toString(), lockDate: effectiveLockDate("documents", lockDate, moduleLocks), currency,
            lines: receivingLines(doc, pack, uuidv7, accounts) })
            .then(({ entry, duplicate }) => {
              if (duplicate) { setAnnounce(`${doc.number} already received as entry #${entry.seq}`); return; }
              setEntries((prev) => [...prev, entry]);
              setItems((prev) => prev.map((i) => { const got = doc.lines.filter((l) => l.itemId === i.id).reduce((n, l) => n + (l.qtyMilli ?? 1000) / 1000, 0); return got ? { ...i, quantity: i.quantity + got } : i; }));
              setDocuments((prev) => {
                const bill = convertDocument(doc, prev, uuidv7(), journalDate.toString(), journalDate.add({ days: 30 }).toString());
                return [...prev.filter((d) => d.id !== doc.id), bill];
              });
              setAnnounce(`Goods received for ${doc.number}, entry #${entry.seq}, bill draft created`);
              record(`Received ${doc.number}, entry #${entry.seq}`);
            }).catch((err: Error) => setAnnounce(errorAnnouncement(err)));
        }} />
      )}
      {(section === "inventory") && (
      <PriceListPanel items={items} currency={currency} locale={locale}
        onSetPrice={(item: InventoryItem, price: string) => {
          const parsed = parseMoney(price, currency, locale);
          if (!parsed.ok || parsed.amountMinor <= 0n) { setAnnounce("Sale price must be positive"); return; }
          setItems((prev) => prev.map((i) => i.id === item.id ? { ...i, salePriceMinor: parsed.amountMinor } : i));
          setAnnounce(`Price set for ${item.sku}`);
        }}
        onInvoice={(item: InventoryItem) => {
          if (!item.salePriceMinor) return;
          createDocument("invoice", "Walk-in customer",
            [{ description: `${item.sku} ${item.name}`,
               amount: "1", amountMinor: item.salePriceMinor, itemId: item.id, qtyMilli: 1000, taxCode: "" }], "", "");
        }} />
      )}
      {(section === "inventory") && (
      <BarcodeSearchPanel items={items} currency={currency} locale={locale}
        onInvoice={(item: InventoryItem) => {
          if (!item.salePriceMinor) return;
          createDocument("invoice", "Walk-in customer",
            [{ description: `${item.sku} ${item.name}`,
               amount: "1", amountMinor: item.salePriceMinor, itemId: item.id, qtyMilli: 1000, taxCode: "" }], "", "");
        }} />
      )}
      {(section === "payroll") && (
      <PayslipPanel currency={currency} locale={locale}
        onPost={(employee: string, gross: string, tax: string, superAmt: string) => {
          const g = parseMoney(gross, currency, locale); const t = parseMoney(tax || "0", currency, locale);
          const sup = parseMoney(superAmt || "0", currency, locale);
          try {
            if (!g.ok || !t.ok || !sup.ok) throw new Error("Payslip amounts invalid");
            const slip = makePayslip(employee, g.amountMinor, t.amountMinor, sup.amountMinor);
            void postEntry(entries, { id: uuidv7(), idempotencyKey: `payslip-${Date.now()}`,
              date: journalDate.toString(), lockDate, currency,
              lines: payrollLines([{ employee: slip.employee, grossMinor: slip.grossMinor,
                taxMinor: slip.taxMinor, superMinor: slip.superMinor, netMinor: slip.netMinor }], uuidv7, pack.country, accounts) })
              .then(({ entry }) => { setEntries((prev) => [...prev, entry]);
                setAnnounce(`Payroll posted for ${slip.employee}, entry #${entry.seq}`); })
              .catch((err: Error) => setAnnounce(errorAnnouncement(err)));
          } catch (err) { setAnnounce(errorAnnouncement(err, "Payslip refused")); }
        }} />
      )}
      {(section === "payroll") && (
      <LeavePanel locale={locale} />
      )}
      {(section === "payroll") && (
      <SuperPanel currency={currency} locale={locale} country={pack.country}
        onPost={(employee: string, earnings: string, rate: string) => {
          const parsed = parseMoney(earnings, currency, locale);
          try {
            if (!parsed.ok || !employee.trim()) throw new Error("Super needs employee and earnings");
            const amount = superGuarantee(parsed.amountMinor, parseDecimal(rate, locale) ?? Number.NaN);
            void postEntry(entries, { id: uuidv7(), idempotencyKey: `super-${Date.now()}`,
              date: journalDate.toString(), lockDate, currency,
              lines: superLines(employee, amount, uuidv7, accounts) })
              .then(({ entry }) => { setEntries((prev) => [...prev, entry]);
                setAnnounce(`Super payable posted for ${employee}, entry #${entry.seq}`); })
              .catch((err: Error) => setAnnounce(errorAnnouncement(err)));
          } catch (err) { setAnnounce(errorAnnouncement(err, "Super refused")); }
        }} />
      )}
      {(section === "tax" && pack.country === "AU") && (
      <TaxWorksheetPanel entries={entries} accounts={accounts} currency={currency} locale={locale}
        title={L("BAS worksheet (AU)")} codes={["GST", "GST-INC", "FRE", "EXP"]}
        note={L("Starter worksheet from GST-coded posted lines. G1 is net sales here, add GST for the inclusive label. Not lodgement advice.")}
        labels={{ sales: L("G1 Total sales (net)"), purchases: L("G11 Non-capital purchases (net)"),
          output: L("1A GST on sales"), input: L("1B GST on purchases"), net: L("Net GST payable / (refund)") }} />
      )}
      {(section === "tax" && pack.country === "GB") && (
      <TaxWorksheetPanel entries={entries} accounts={accounts} currency={currency} locale={locale}
        title={L("VAT return boxes (UK)")} codes={["VAT20", "VAT5", "ZERO", "EXEMPT", "RC"]}
        note={L("Starter boxes from VAT-coded posted lines. Box 6 and 7 are net values here. Not filing advice.")}
        labels={{ sales: L("Box 6 Total sales (net)"), purchases: L("Box 7 Total purchases (net)"),
          output: L("Box 1 VAT due on sales"), input: L("Box 4 VAT reclaimed"), net: L("Box 5 Net VAT payable / (reclaim)") }} />
      )}
      {(section === "tax" && pack.country === "NZ") && (
      <TaxWorksheetPanel entries={entries} accounts={accounts} currency={currency} locale={locale}
        title={L("GST return summary (NZ)")} codes={["GST15", "GST15-INC", "ZERO", "EXEMPT"]}
        note={L("Starter summary from GST15-coded posted lines, NZ pack added. Not filing advice.")}
        labels={{ sales: L("Total sales (net)"), purchases: L("Total purchases (net)"),
          output: L("GST collected"), input: L("GST credits"), net: L("Net GST payable / (refund)") }} />
      )}
      {(section === "tax" && pack.country === "PK") && (
      <TaxWorksheetPanel entries={entries} accounts={accounts} currency={currency} locale={locale}
        title={L("FBR sales tax summary (PK)")} codes={["GST18", "GST18-INC", "ZERO", "EXEMPT"]}
        note={L("Starter summary from sales-tax-coded posted lines for the FBR monthly return working papers. Annexure detail and filing stay with you or your tax adviser.")}
        labels={{ sales: L("Taxable sales (net)"), purchases: L("Taxable purchases (net)"),
          output: L("Output sales tax"), input: L("Input sales tax"), net: L("Net sales tax payable / (adjustable)") }} />
      )}
      {(section === "tax") && (
      <UblPanel locale={locale} documents={documents} pack={pack} currency={currency} />
      )}
      {(section === "tax") && (
      <PeppolPanel locale={locale} documents={documents} />
      )}
      {(section === "tax") && (
      <SaftPanel locale={locale} accounts={accounts} entries={entries} currency={currency} />
      )}
      {(section === "tax") && (
      <FxRevaluationPanel documents={documents} pack={pack} currency={currency} locale={locale}
        onPost={(rows: Revaluation[], rawRate: string) => {
          const rate = canonicalDecimal(rawRate, locale) ?? rawRate;
          if (!rows.length) { setAnnounce("Nothing to revalue at that rate"); return; }
          void (async () => {
            const docIds = rows.map((r) => r.doc.id);
            const key = await fxRevaluationKey(rate, journalDate.toString(), docIds);
            const already = findIdempotentEntry(entries, key,
              legacyFxRevaluationKey(rate, journalDate.toString(), docIds));
            if (already) { setAnnounce(`FX revaluation already posted as entry #${already.seq}`); return; }
            return postEntry(entries, {
            id: uuidv7(), idempotencyKey: key,
            date: journalDate.toString(), lockDate: effectiveLockDate("documents", lockDate, moduleLocks), currency,
            lines: revaluationLines(rows, rate, uuidv7, accounts),
          }).then(({ entry, duplicate }) => {
            if (duplicate) { setAnnounce(`FX revaluation already posted as entry #${entry.seq}`); return; }
            setEntries((prev) => [...prev, entry]);
            setDocuments((prev) => prev.map((d) => rows.some((r) => r.doc.id === d.id) ? { ...d, carryingRate: rate } : d));
            setAnnounce(`FX revaluation posted, entry #${entry.seq}`);
            record(`FX revaluation @ ${rate}, entry #${entry.seq}`);
          });
          })().catch((err: Error) => setAnnounce(errorAnnouncement(err)));
        }} />
      )}
      {(section === "bills") && (
      <ReceiptPanel locale={locale} onDraft={(vendor: string, total: string, date: string) => {
          createDocument("bill", vendor,
            [{ description: "Receipt", amount: total, taxCode: "" }], "", "", date || undefined);
        }} />
      )}
      {(section === "bank") && (
      <CategorisePanel locale={locale} entries={entries} />
      )}
      {(section === "payroll") && (
      <PayrollPanel currency={currency} locale={locale} country={pack.country} onImport={(text: string, period: string) => {
        const refusal = moduleLockRefusal("payroll", journalDate.toString(), lockDate, moduleLocks, locale);
        if (refusal) { setAnnounce(refusal); return; }
        const { rows, errors } = parsePayrollCsv(text, currency);
        if (!rows.length) { setAnnounce(errors.length ? joinMessages(locale, errors) : L("No payroll rows")); return; }
        void (async () => {
          const employees = rows.map((r) => r.employee);
          const key = await payrollKey(period, employees);
          const already = findIdempotentEntry(entries, key, legacyPayrollKey(period, employees));
          if (already) { setAnnounce(`Payroll already posted as entry #${already.seq}`); return; }
          return postEntry(entries, {
          id: uuidv7(), idempotencyKey: key,
          date: journalDate.toString(), lockDate: effectiveLockDate("payroll", lockDate, moduleLocks), currency,
          lines: payrollLines(rows, uuidv7, pack.country, accounts),
        }).then(({ entry, duplicate }) => {
          if (duplicate) { setAnnounce(`Payroll already posted as entry #${entry.seq}`); return; }
          setEntries((prev) => [...prev, entry]);
          setAnnounce(errors.length
            ? `${pluralText(locale, rows.length, "payrollPosted", { period: formatMonth(period, locale), seq: entry.seq })}. ${fill(L("Skipped: {value}"), { value: joinMessages(locale, errors) })}`
            : pluralText(locale, rows.length, "payrollPosted", { period: formatMonth(period, locale), seq: entry.seq }));
          record(`Payroll posted ${rows.length} employees, entry #${entry.seq}`);
        });
        })().catch((err: Error) => setAnnounce(errorAnnouncement(err)));
      }} />
      )}
      {(section === "settings") && (
      <OpeningBalances chart={accounts} locale={locale} onPost={(rows: { account: string; amount: string }[]) => {
        const parsed = rows.filter((r) => r.account && r.amount.trim())
          .map((r) => ({ account: r.account, parsed: parseMoney(r.amount, currency, locale) }));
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
          lines.push({ id: uuidv7(), account: roleAccountLabel(accounts, "retained_earnings", "3100 Retained earnings"),
            description: "Opening balance difference", amountMinor: difference });
        }
        void postEntry(entries, {
          id: uuidv7(), idempotencyKey: `opening-${Date.now()}`,
          date: journalDate.toString(), lockDate, currency, lines,
        }).then(({ entry }) => {
          setEntries((prev) => [...prev, entry]);
          setAnnounce(`Opening balances posted as entry #${entry.seq}`); record(`Opening balances posted as entry #${entry.seq}`);
        }).catch((err: Error) => setAnnounce(errorAnnouncement(err)));
      }} />
      )}
      {(section === "contacts" || section === "accounts") && (
      <ContactsChart only={section === "accounts" ? "chart" : "contacts"} contacts={contacts} contactDetails={contactDetails} onContactDetail={(name: string, field: string, value: string) => setContactDetails((prev) => ({ ...prev, [name]: { ...prev[name], [field]: value } }))} documents={documents} pack={pack}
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
      {(section === "accounts") && (
      <ChartImportPanel locale={locale} onImport={(text: string) => {
          const { accounts: added, errors } = parseChartCsv(text, accounts);
          if (added.length) setAccounts((prev) => [...prev, ...added]);
          setAnnounce(errors.length
            ? `${pluralText(locale, added.length, "accountsImported")}. ${joinMessages(locale, errors)}`
            : pluralText(locale, added.length, "accountsImported"));
        }} />
      )}
  </>);
}
