// SPDX-License-Identifier: Apache-2.0
import type { JournalLine } from "./journal";
export interface LoanRow { month: number; paymentMinor: bigint; interestMinor: bigint; principalMinor: bigint; balanceMinor: bigint }
export function amortisation(principalMinor: bigint, annualRatePercent: number, months: number): LoanRow[] {
  if (principalMinor <= 0n || months <= 0 || annualRatePercent < 0) throw new Error("Loan needs principal, months and rate");
  const r = annualRatePercent / 1200;
  const principal = Number(principalMinor);
  const payment = r === 0 ? principal / months : principal * r / (1 - Math.pow(1 + r, -months));
  const rows: LoanRow[] = [];
  let balance = principal;
  for (let month = 1; month <= months; month++) {
    const interest = balance * r;
    let principalPaid = payment - interest;
    if (month === months) principalPaid = balance;
    balance -= principalPaid;
    rows.push({ month,
      paymentMinor: BigInt(Math.round(principalPaid + interest)),
      interestMinor: BigInt(Math.round(interest)),
      principalMinor: BigInt(Math.round(principalPaid)),
      balanceMinor: BigInt(Math.max(0, Math.round(balance))) });
  }
  return rows;
}
export function loanPaymentLines(row: LoanRow, makeId: () => string): JournalLine[] {
  return [
    { id: makeId(), account: "2200 Loans", description: `Loan principal month ${row.month}`, amountMinor: row.principalMinor },
    { id: makeId(), account: "5600 Interest expense", description: `Loan interest month ${row.month}`, amountMinor: row.interestMinor },
    { id: makeId(), account: "1010 Bank — Main", description: `Loan payment month ${row.month}`, amountMinor: -row.paymentMinor },
  ];
}
