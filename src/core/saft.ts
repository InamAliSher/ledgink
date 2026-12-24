// SPDX-License-Identifier: Apache-2.0
// SAF-T style audit file export: master accounts + GL entries.
import type { Account } from "./accounts";
import type { PostedEntry } from "./ledger";
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const amt = (minor: bigint) => (Number(minor < 0n ? -minor : minor) / 100).toFixed(2);
export function saftXml(accounts: readonly Account[], entries: readonly PostedEntry[], company: string, currency: string): string {
  const master = accounts.map((a) => `      <Account>
        <AccountID>${esc(a.code)}</AccountID>
        <AccountDescription>${esc(a.name)}</AccountDescription>
      </Account>`).join("\n");
  const txns = entries.map((e) => `      <Transaction>
        <TransactionID>${e.seq}</TransactionID>
        <TransactionDate>${e.date}</TransactionDate>
        <SystemEntryDate>${e.date}</SystemEntryDate>
${e.lines.map((l) => `        <Line>
          <AccountID>${esc(l.account.split(" ")[0] ?? "")}</AccountID>
          <Description>${esc(l.description)}</Description>
          ${l.amountMinor >= 0n ? `<DebitAmount><Amount>${amt(l.amountMinor)}</Amount></DebitAmount>`
            : `<CreditAmount><Amount>${amt(l.amountMinor)}</Amount></CreditAmount>`}
        </Line>`).join("\n")}
      </Transaction>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<AuditFile xmlns="urn:StandardAuditFile-Taxation-Financial:NO">
  <Header>
    <AuditFileVersion>1.30</AuditFileVersion>
    <Company><Name>${esc(company)}</Name></Company>
    <DefaultCurrencyCode>${currency}</DefaultCurrencyCode>
    <SoftwareCompanyName>Ledgink</SoftwareCompanyName>
    <SoftwareID>Ledgink</SoftwareID>
  </Header>
  <MasterFiles>
    <GeneralLedgerAccounts>
${master}
    </GeneralLedgerAccounts>
  </MasterFiles>
  <GeneralLedgerEntries>
    <NumberOfEntries>${entries.length}</NumberOfEntries>
    <Journal><JournalID>GL</JournalID><Description>General ledger</Description>
${txns}
    </Journal>
  </GeneralLedgerEntries>
</AuditFile>
`;
}
