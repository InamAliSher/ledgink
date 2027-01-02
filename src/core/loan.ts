// SPDX-License-Identifier: Apache-2.0
import { roleAccountLabel, type Account } from "./accounts";
import type { JournalLine } from "./journal";
export interface LoanRow { month: number; paymentMinor: bigint; interestMinor: bigint; principalMinor: bigint; balanceMinor: bigint }

const gcd = (a: bigint, b: bigint): bigint => b === 0n ? a : gcd(b, a % b);
const roundHalfUp = (numerator: bigint, denominator: bigint): bigint =>
  (numerator * 2n + denominator) / (denominator * 2n);

function monthlyRate(annualRatePercent: number): { a: bigint; b: bigint } {
  if (!Number.isFinite(annualRatePercent) || annualRatePercent < 0) {
    throw new Error("Loan needs principal, months and rate");
  }
  const text = String(annualRatePercent);
  if (/e/i.test(text)) throw new Error("Loan rate is too precise");
  const [whole, fraction = ""] = text.split(".");
  let numerator = BigInt(`${whole}${fraction}`);
  let denominator = 10n ** BigInt(fraction.length) * 1200n;
  const divisor = gcd(numerator, denominator);
  numerator /= divisor; denominator /= divisor;
  return { a: numerator, b: denominator };
}

/** Exact rational amortisation; no floating-point money anywhere. */
export function amortisation(principalMinor: bigint, annualRatePercent: number, months: number): LoanRow[] {
  if (principalMinor <= 0n || !Number.isInteger(months) || months <= 0 || months > 1200) {
    throw new Error("Loan needs principal, months and rate");
  }
  const { a, b } = monthlyRate(annualRatePercent);
  let payment: bigint;
  if (a === 0n) {
    payment = roundHalfUp(principalMinor, BigInt(months));
  } else {
    const grown = (a + b) ** BigInt(months);
    const base = b ** BigInt(months);
    payment = roundHalfUp(principalMinor * a * grown, b * (grown - base));
  }
  const rows: LoanRow[] = [];
  let balance = principalMinor;
  for (let month = 1; month <= months; month++) {
    const interestMinor = a === 0n ? 0n : roundHalfUp(balance * a, b);
    let principalPaid = payment - interestMinor;
    if (month === months || principalPaid >= balance) principalPaid = balance;
    if (principalPaid <= 0n) throw new Error("Loan payment does not cover interest");
    const paymentMinor = principalPaid + interestMinor;
    balance -= principalPaid;
    rows.push({ month, paymentMinor, interestMinor, principalMinor: principalPaid, balanceMinor: balance });
    if (balance === 0n) break;
  }
  return rows;
}
export function loanPaymentLines(row: LoanRow, makeId: () => string, accounts?: readonly Account[]): JournalLine[] {
  // Posting border: a directly constructed row must not post
  // unbalanced, negative or zero lines the schedule never made.
  if (!Number.isInteger(row.month) || row.month <= 0 || row.principalMinor <= 0n
    || row.interestMinor < 0n || row.balanceMinor < 0n
    || row.paymentMinor !== row.principalMinor + row.interestMinor) {
    throw new Error("Loan payment does not balance");
  }
  return [
    { id: makeId(), account: roleAccountLabel(accounts?.filter((a) => /loan/i.test(a.name)), "liability", "2200 Loans"), description: `Loan principal month ${row.month}`, amountMinor: row.principalMinor },
    { id: makeId(), account: roleAccountLabel(accounts?.filter((a) => /interest/i.test(a.name)), "expense", "5600 Interest expense"), description: `Loan interest month ${row.month}`, amountMinor: row.interestMinor },
    { id: makeId(), account: roleAccountLabel(accounts?.filter((a) => /bank/i.test(a.name)), "cash", "1010 Bank — Main"), description: `Loan payment month ${row.month}`, amountMinor: -row.paymentMinor },
  ].filter((l) => l.amountMinor !== 0n);
}
