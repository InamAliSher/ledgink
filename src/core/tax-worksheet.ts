// SPDX-License-Identifier: Apache-2.0
import type { PostedEntry } from "./ledger";
import { roleAccountCode, type Account } from "./accounts";
export interface TaxBoxes {
  salesNetMinor: bigint; purchasesNetMinor: bigint;
  outputTaxMinor: bigint; inputTaxMinor: bigint; netTaxMinor: bigint;
  wagesMinor: bigint; withholdingMinor: bigint;
}
export function taxBoxes(entries: readonly PostedEntry[], codes: string[], from = "", to = "", accounts?: readonly Account[]): TaxBoxes {
  const wagesCode = roleAccountCode(accounts?.filter((a) => /salar|wages|payroll/i.test(a.name)), "expense", "5100");
  const withholdingCode = accounts?.some((a) => a.role === "withholding_tax_payable" && !a.archived)
    ? roleAccountCode(accounts, "withholding_tax_payable", "2120")
    : roleAccountCode(accounts?.filter((a) => /withholding/i.test(a.name)), "tax_payable", "2120");
  let sales = 0n, purchases = 0n, output = 0n, input = 0n, wages = 0n, withholding = 0n;
  const roleOf = (label: string) => accounts?.find((a) => label === `${a.code} ${a.name}` || label.startsWith(`${a.code} `))?.role;
  for (const entry of entries) {
    if ((from && entry.date < from) || (to && entry.date > to)) continue;
    const reversal = entry.reversesSeq != null;
    const codedCodes = [...new Set(entry.lines.filter((l) => l.taxCode && codes.includes(l.taxCode) && !l.isTaxLine).map((l) => l.taxCode!))];
    for (const line of entry.lines) {
      if (line.taxCode && codes.includes(line.taxCode) && !line.isTaxLine) {
        // Classify by the account's role where the chart is known, so a
        // credit note or reversal nets against its own box instead of
        // inflating the opposite one. Without a chart, sign decides and a
        // reversal entry swaps the box it nets against.
        const role = roleOf(line.account);
        if (role === "revenue") sales += -line.amountMinor;
        else if (role === "expense" || role === "inventory" || role === "fixed_asset") purchases += line.amountMinor;
        else if ((line.amountMinor < 0n) !== reversal) sales += -line.amountMinor;
        else purchases += line.amountMinor;
      }
      if (line.isTaxLine && ((line.taxCode && codes.includes(line.taxCode)) || (!line.taxCode && codedCodes.length === 1))) {
        const role = roleOf(line.account);
        if (role === "tax_receivable" || role === "withholding_tax_receivable") input += line.amountMinor;
        else if (role === "tax_payable" || role === "withholding_tax_payable") output += -line.amountMinor;
        else if ((line.amountMinor < 0n) !== reversal) output += -line.amountMinor;
        else input += line.amountMinor;
      }
      // Signed, so a reversed payroll entry nets wages and withholding
      // back down instead of leaving the original amounts in the boxes.
      if (line.account.startsWith(wagesCode) && !/super/i.test(line.description)) wages += line.amountMinor;
      if (line.account.startsWith(withholdingCode) || /PAYG|withholding/i.test(line.description)) {
        withholding += -line.amountMinor;
      }
    }
  }
  return { salesNetMinor: sales, purchasesNetMinor: purchases,
    outputTaxMinor: output, inputTaxMinor: input, netTaxMinor: output - input,
    wagesMinor: wages, withholdingMinor: withholding };
}
