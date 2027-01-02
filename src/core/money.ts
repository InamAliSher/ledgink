// SPDX-License-Identifier: Apache-2.0
import { numberFormat } from "./intl-cache";
// Ledgink money core. Pure TypeScript, zero React/DOM imports.
// Signed bigint amount_minor: debit +, credit -. Never Number() on money.
import { localeMeta } from "../i18n/locales";
import { canonicalDecimal } from "./decimal";
export const CURRENCY_EXPONENTS = {
  JPY: 0,
  PKR: 2,
  USD: 2,
  EUR: 2,
  KWD: 3, AED: 2, SAR: 2, MYR: 2, IDR: 2, CAD: 2, BRL: 2,
  CLF: 4, AUD: 2, NZD: 2, GBP: 2, INR: 2,
} as const;
export type CurrencyCode = keyof typeof CURRENCY_EXPONENTS;
export const exponentFor = (currency: string): number =>
  (CURRENCY_EXPONENTS as Record<string, number>)[currency] ?? 2;
export function minorToDecimal(minor: bigint, currency: string): string {
  const exp = exponentFor(currency);
  const sign = minor < 0n ? "-" : "";
  const abs = (minor < 0n ? -minor : minor).toString().padStart(exp + 1, "0");
  return exp === 0 ? sign + abs : `${sign}${abs.slice(0, -exp)}.${abs.slice(-exp)}`;
}

export type ParseResult =
  | { ok: true; amountMinor: bigint }
  | { ok: false; error: string };

const ARABIC_INDIC = "٠١٢٣٤٥٦٧٨٩"; // U+0660..
const EASTERN_ARABIC = "۰۱۲۳۴۵۶۷۸۹"; // U+06F0.. (Urdu)

export function normaliseDigits(input: string): string {
  let out = "";
  for (const ch of input) {
    const a = ARABIC_INDIC.indexOf(ch);
    const e = EASTERN_ARABIC.indexOf(ch);
    if (a >= 0) out += String(a);
    else if (e >= 0) out += String(e);
    else if (ch === "٫") out += "."; // Arabic decimal separator
    else if (ch === "٬" || ch === "," || ch === "'" || ch === " " || ch === " " || ch === " ") continue; // thousands
    else if (ch === "−" || ch === "–") out += "-";
    else out += ch;
  }
  return out;
}

// Exact rational arithmetic for expression entry, e.g. 120*1.1, (50+25)/3.
type Rational = { num: bigint; den: bigint };
const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b));
function rat(num: bigint, den: bigint): Rational {
  if (den === 0n) throw new Error("Division by zero");
  if (den < 0n) { num = -num; den = -den; }
  const g = gcd(num, den) || 1n;
  return { num: num / g, den: den / g };
}
const add = (a: Rational, b: Rational) => rat(a.num * b.den + b.num * a.den, a.den * b.den);
const sub = (a: Rational, b: Rational) => rat(a.num * b.den - b.num * a.den, a.den * b.den);
const mul = (a: Rational, b: Rational) => rat(a.num * b.num, a.den * b.den);
const div = (a: Rational, b: Rational) => {
  if (b.num === 0n) throw new Error("Division by zero");
  return rat(a.num * b.den, a.den * b.num);
};

function decimalToRational(text: string): Rational {
  const [whole = "", frac = ""] = text.split(".");
  const digits = (whole === "" || whole === "-" ? "0" : whole) + frac;
  const sign = whole.startsWith("-") ? -1n : 1n;
  const magnitude = BigInt(digits.replace("-", "") || "0");
  return rat(sign * magnitude, 10n ** BigInt(frac.length));
}

class Parser {
  private pos = 0;
  constructor(private readonly text: string) {}
  parse(): Rational {
    const v = this.expr();
    this.skip();
    if (this.pos !== this.text.length) throw new Error(`Unexpected "${this.text[this.pos]}"`);
    return v;
  }
  private skip() { while (this.text[this.pos] === " ") this.pos++; }
  private peek() { this.skip(); return this.text[this.pos]; }
  private expr(): Rational {
    let v = this.term();
    for (;;) {
      const c = this.peek();
      if (c === "+") { this.pos++; v = add(v, this.term()); }
      else if (c === "-") { this.pos++; v = sub(v, this.term()); }
      else return v;
    }
  }
  private term(): Rational {
    let v = this.factor();
    for (;;) {
      const c = this.peek();
      if (c === "*" || c === "×") { this.pos++; v = mul(v, this.factor()); }
      else if (c === "/" || c === "÷") { this.pos++; v = div(v, this.factor()); }
      else return v;
    }
  }
  private factor(): Rational {
    const c = this.peek();
    if (c === "-") { this.pos++; const v = this.factor(); return rat(-v.num, v.den); }
    if (c === "+") { this.pos++; return this.factor(); }
    if (c === "(") {
      this.pos++;
      const v = this.expr();
      if (this.peek() !== ")") throw new Error("Missing closing bracket");
      this.pos++;
      return v;
    }
    const m = /^\d+(?:\.\d*)?|^\.\d+/.exec(this.text.slice(this.pos));
    if (!m) throw new Error(c ? `Unexpected "${c}"` : "Amount is empty");
    this.pos += m[0].length;
    return decimalToRational(m[0]);
  }
}

/**
 * Parse a money expression into exact minor units.
 * Excess precision is flagged, never rounded silently.
 */
export function parseMoney(input: string, currency: string, locale = "en-AU"): ParseResult {
  // Plain amounts canonicalise first, so a decimal comma reads
  // as one ("12,50" is twelve fifty, never 1250). In an
  // expression each numeric token canonicalises by the same
  // interface locale ("120*1,1" in de-DE, "1.234,56+5" grouped),
  // so a comma is never silently stripped as grouping.
  const plain = canonicalDecimal(input, locale);
  const text = plain ?? input.trim()
    .replace(/([\p{Nd}])[\s\u00a0\u202f](?=[\p{Nd}]{3}(?:[.,+\-*/×÷()]|$))/gu, "$1")
    .replace(/[\p{Nd}][\p{Nd}.,'٬٫]*|[.,][\p{Nd}]+/gu,
      (token) => canonicalDecimal(token, locale) ?? token)
    .replace(/[−–]/g, "-");
  if (!text) return { ok: false, error: "Amount is empty" };
  let value: Rational;
  try {
    value = new Parser(text).parse();
  } catch (e) {
    // Only the parser's own catalogued messages surface; any other
    // thrown text becomes the catalogued generic parse error.
    const raw = e instanceof Error ? e.message : "";
    const known = raw === "Division by zero" || raw === "Missing closing bracket"
      || raw === "Amount is empty" || /^Unexpected ".{1,2}"$/u.test(raw);
    return { ok: false, error: known ? raw : "Could not parse amount" };
  }
  const exp = exponentFor(currency);
  const scaled = value.num * 10n ** BigInt(exp);
  if (scaled % value.den !== 0n) {
    return { ok: false, error: `Too precise for ${currency} (${exp} decimal places). Nothing was rounded.` };
  }
  return { ok: true, amountMinor: scaled / value.den };
}

export function formatMoney(amountMinor: bigint, currency: string, locale = "en"): string {
  const exp = exponentFor(currency);
  const negative = amountMinor < 0n;
  const abs = negative ? -amountMinor : amountMinor;
  const scale = 10n ** BigInt(exp);
  const whole = exp === 0 ? abs : abs / scale;
  const frac = exp === 0 ? 0n : abs % scale;
  const intl = localeMeta(locale).intl;
  const wholeText = numberFormat(intl, { useGrouping: true }).format(whole);
  if (exp === 0) return `${negative ? "-" : ""}${wholeText}`;
  // Decimal separator from the locale, fraction digits kept Latin for the grid
  // (bidi-isolated by the caller); grouping above follows the locale.
  const sep = numberFormat(intl).formatToParts(1.1).find((p) => p.type === "decimal")?.value ?? ".";
  return `${negative ? "-" : ""}${wholeText}${sep}${frac.toString().padStart(exp, "0")}`;
}

export interface SignedLine { amountMinor: bigint }
export function proofTotals(lines: readonly SignedLine[]) {
  let debit = 0n;
  let credit = 0n;
  for (const line of lines) {
    if (line.amountMinor > 0n) debit += line.amountMinor;
    else if (line.amountMinor < 0n) credit += -line.amountMinor;
  }
  return { debit, credit, difference: debit - credit, balanced: debit === credit && debit !== 0n };
}
