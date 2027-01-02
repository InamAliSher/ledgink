// SPDX-License-Identifier: Apache-2.0
import { roleAccountLabel, type Account } from "./accounts";
import { parseDecimalRational } from "./decimal";
// Exact exchange-rate conversion: rate is base currency per 1 unit
// of document currency, parsed as a rational, rounded half-up once.
export function parseRate(text: string): { num: bigint; den: bigint } | null {
  const rate = parseDecimalRational(text);
  return rate && rate.num > 0n ? rate : null;
}

export function convertMinor(amountMinor: bigint, rateText: string, fromExponent = 2, toExponent = 2): bigint {
  for (const exponent of [fromExponent, toExponent]) {
    if (!Number.isInteger(exponent) || exponent < 0 || exponent > 6) {
      throw new Error(`Unreadable currency exponent "${exponent}"`);
    }
  }
  const rate = parseRate(rateText);
  if (!rate) throw new Error(`Unreadable exchange rate "${rateText}"`);
  const sign = amountMinor < 0n ? -1n : 1n;
  const abs = amountMinor < 0n ? -amountMinor : amountMinor;
  const scaled = abs * rate.num * 10n ** BigInt(Math.max(0, toExponent - fromExponent));
  const divisor = rate.den * 10n ** BigInt(Math.max(0, fromExponent - toExponent));
  const quotient = scaled / divisor;
  const remainder = scaled % divisor;
  const rounded = remainder * 2n >= divisor ? quotient + 1n : quotient;
  return sign * rounded;
}

import type { JournalLine } from "./journal";
export function fxPaymentLines(
  kind: string, number: string, foreignMinor: bigint,
  docRate: string, payRate: string, makeId: () => string, accounts?: readonly Account[],
): JournalLine[] {
  if (kind !== "invoice" && kind !== "bill") throw new Error(`FX payment needs an invoice or bill, not "${kind}"`);
  if (foreignMinor <= 0n) throw new Error("FX payment amount must be positive");
  const atDoc = convertMinor(foreignMinor, docRate);
  const atPay = convertMinor(foreignMinor, payRate);
  const diff = atPay - atDoc;
  const lines: JournalLine[] = kind === "invoice"
    ? [
        { id: makeId(), account: roleAccountLabel(accounts?.filter((a) => /bank/i.test(a.name)), "cash", "1010 Bank — Main"), description: `Payment ${number} @ ${payRate}`, amountMinor: atPay, foreignMinor, fxRate: payRate },
        { id: makeId(), account: roleAccountLabel(accounts, "ar_control", "1100 Accounts receivable"), description: `Payment ${number} @ ${docRate}`, amountMinor: -atDoc, foreignMinor: -foreignMinor, fxRate: docRate },
      ]
    : [
        { id: makeId(), account: roleAccountLabel(accounts, "ap_control", "2000 Accounts payable"), description: `Payment ${number} @ ${docRate}`, amountMinor: atDoc, foreignMinor, fxRate: docRate },
        { id: makeId(), account: roleAccountLabel(accounts?.filter((a) => /bank/i.test(a.name)), "cash", "1010 Bank — Main"), description: `Payment ${number} @ ${payRate}`, amountMinor: -atPay, foreignMinor: -foreignMinor, fxRate: payRate },
      ];
  if (diff !== 0n) {
    lines.push({ id: makeId(), account: roleAccountLabel(accounts?.filter((a) => /fx|exchange/i.test(a.name)), "revenue", "4900 FX gain/loss"),
      description: `FX ${diff > 0n === (kind === "invoice") ? "gain" : "loss"} ${number}`,
      amountMinor: kind === "invoice" ? -diff : diff });
  }
  return lines;
}
