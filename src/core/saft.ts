// SPDX-License-Identifier: Apache-2.0
import { minorToDecimal } from "./money";
import { calendarIso } from "./dates";
// SAF-T style audit file export: master accounts + GL entries.
import type { Account } from "./accounts";
import type { PostedEntry } from "./ledger";
// Strip characters XML 1.0 forbids (controls other than tab/newline/
// carriage return, U+FFFE/U+FFFF, lone surrogates) before escaping,
// so user text pasted from elsewhere cannot make the file unparseable.
const xmlSafe = (s: string) => [...s].filter((ch) => {
  const cp = ch.codePointAt(0) ?? 0;
  return cp === 0x09 || cp === 0x0A || cp === 0x0D
    || (cp >= 0x20 && cp !== 0xFFFE && cp !== 0xFFFF
      && !(cp >= 0xD800 && cp <= 0xDFFF));
}).join("");
const esc = (s: string) => xmlSafe(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** System entry date is when the entry was posted, not its journal
 *  date; fall back to the journal date only for legacy entries whose
 *  postedAt is missing or not a real calendar date. */
const systemEntryDate = (e: PostedEntry) => {
  const posted = /^\d{4}-\d{2}-\d{2}/.exec(e.postedAt ?? "")?.[0];
  return posted && calendarIso(Number(posted.slice(0, 4)), Number(posted.slice(5, 7)), Number(posted.slice(8, 10)))
    ? posted : e.date;
};
const amt = (minor: bigint, currency = "PKR") => minorToDecimal(minor < 0n ? -minor : minor, currency);
export function saftXml(
  accounts: readonly Account[], allEntries: readonly PostedEntry[],
  company: string, currency: string, from = "", to = "",
): string {
  const entries = allEntries.filter((e) => (!from || e.date >= from) && (!to || e.date <= to));
  const totalDebit = entries.flatMap((e) => e.lines).filter((l) => l.amountMinor > 0n)
    .reduce((n, l) => n + l.amountMinor, 0n);
  const totalCredit = entries.flatMap((e) => e.lines).filter((l) => l.amountMinor < 0n)
    .reduce((n, l) => n - l.amountMinor, 0n);
  const master = accounts.map((a) => `      <Account>
        <AccountID>${esc(a.code)}</AccountID>
        <AccountDescription>${esc(a.name)}</AccountDescription>
      </Account>`).join("\n");
  const txns = entries.map((e) => `      <Transaction>
        <TransactionID>${e.seq}</TransactionID>
        <TransactionDate>${esc(e.date)}</TransactionDate>
        <SystemEntryDate>${esc(systemEntryDate(e))}</SystemEntryDate>
${e.lines.filter((l) => l.amountMinor !== 0n).map((l, i) => `        <Line>
          <RecordID>${e.seq}-${i + 1}</RecordID>
          <AccountID>${esc(l.account.split(" ")[0] ?? "")}</AccountID>
          <Description>${esc(l.description)}</Description>
          ${l.amountMinor > 0n ? `<DebitAmount><Amount>${amt(l.amountMinor, currency)}</Amount></DebitAmount>`
            : `<CreditAmount><Amount>${amt(l.amountMinor, currency)}</Amount></CreditAmount>`}
          ${l.taxCode ? `<TaxCode>${esc(l.taxCode)}</TaxCode>` : ""}
        </Line>`).join("\n")}
      </Transaction>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<AuditFile xmlns="urn:StandardAuditFile-Taxation-Financial:NO">
  <Header>
    <AuditFileVersion>1.30</AuditFileVersion>
    <Company><Name>${esc(company)}</Name></Company>
    <DefaultCurrencyCode>${esc(currency)}</DefaultCurrencyCode>
    <SoftwareCompanyName>Ledgink</SoftwareCompanyName>
    <SoftwareID>Ledgink</SoftwareID>
    <SelectionCriteria>${from ? `<SelectionStartDate>${esc(from)}</SelectionStartDate>` : ""}${to ? `<SelectionEndDate>${esc(to)}</SelectionEndDate>` : ""}</SelectionCriteria>
  </Header>
  <MasterFiles>
    <GeneralLedgerAccounts>
${master}
    </GeneralLedgerAccounts>
  </MasterFiles>
  <GeneralLedgerEntries>
    <NumberOfEntries>${entries.length}</NumberOfEntries>
    <TotalDebit>${amt(totalDebit, currency)}</TotalDebit>
    <TotalCredit>${amt(totalCredit, currency)}</TotalCredit>
    <Journal><JournalID>GL</JournalID><Description>General ledger</Description>
${txns}
    </Journal>
  </GeneralLedgerEntries>
</AuditFile>
`;
}
