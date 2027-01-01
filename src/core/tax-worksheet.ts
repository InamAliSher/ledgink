// SPDX-License-Identifier: Apache-2.0
import type { PostedEntry } from "./ledger";
import { roleAccountCode, type Account } from "./accounts";
export interface TaxBoxes {
  salesNetMinor: bigint; purchasesNetMinor: bigint;
  outputTaxMinor: bigint; inputTaxMinor: bigint; netTaxMinor: bigint;
  wagesMinor: bigint; withholdingMinor: bigint;
}
export function taxBoxes(entries: readonly PostedEntry[], codes: string[], from = "", to = "", accounts?: readonly Account[]): TaxBoxes {
  const wagesCode = roleAccountCode(accounts, "expense", "5100");
  const withholdingCode = accounts?.some((a) => a.role === "withholding_tax_payable" && !a.archived)
    ? roleAccountCode(accounts, "withholding_tax_payable", "2120")
    : roleAccountCode(accounts?.filter((a) => /withholding/i.test(a.name)), "tax_payable", "2120");
  let sales = 0n, purchases = 0n, output = 0n, input = 0n, wages = 0n, withholding = 0n;
  for (const entry of entries) {
    if ((from && entry.date < from) || (to && entry.date > to)) continue;
    const codedCodes = [...new Set(entry.lines.filter((l) => l.taxCode && codes.includes(l.taxCode) && !l.isTaxLine).map((l) => l.taxCode!))];
    for (const line of entry.lines) {
      if (line.taxCode && codes.includes(line.taxCode) && !line.isTaxLine) {
        // Signed: sales credits positive, purchase debits positive in their
        // own box; reversals net against the box they reverse.
        if (line.amountMinor < 0n) sales += -line.amountMinor;
        else purchases += line.amountMinor;
      }
      if (line.isTaxLine && ((line.taxCode && codes.includes(line.taxCode)) || (!line.taxCode && codedCodes.length === 1))) {
        if (line.amountMinor < 0n) output += -line.amountMinor;
        else input += line.amountMinor;
      }
      if (line.account.startsWith(wagesCode) && line.amountMinor > 0n
        && !/super/i.test(line.description)) wages += line.amountMinor;
      if ((line.account.startsWith(withholdingCode) || /PAYG|withholding/i.test(line.description)) && line.amountMinor < 0n) {
        withholding += -line.amountMinor;
      }
    }
  }
  return { salesNetMinor: sales, purchasesNetMinor: purchases,
    outputTaxMinor: output, inputTaxMinor: input, netTaxMinor: output - input,
    wagesMinor: wages, withholdingMinor: withholding };
}
