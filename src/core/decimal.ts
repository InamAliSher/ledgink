// SPDX-License-Identifier: Apache-2.0
import { numberFormat } from "./intl-cache";
// Shared parser for non-money decimal inputs (quantities, hours,
// rates, counts). Money keeps its own exact parser in money.ts;
// this one accepts the digits and separators people actually type
// in every interface language: Urdu/Arabic-Indic/Devanagari digits,
// the Arabic decimal separator, grouping spaces, and a decimal
// comma. Stored values stay canonical (Latin digits, dot decimal),
// so nothing downstream changes shape.
import { localeMeta } from "../i18n/locales";

const DIGIT_RANGES = [
  0x0660, // Arabic-Indic
  0x06f0, // Eastern Arabic (Urdu)
  0x0966, // Devanagari
  0x09e6, // Bengali
  0xff10, // Fullwidth
];

/** Fold non-Latin decimal digits to Latin, leaving the rest alone. */
export function normaliseDecimalDigits(input: string): string {
  let out = "";
  for (const ch of input) {
    const code = ch.codePointAt(0)!;
    const range = DIGIT_RANGES.find((start) => code >= start && code <= start + 9);
    out += range === undefined ? ch : String(code - range);
  }
  return out;
}

function localeDecimalSeparator(locale: string): string {
  try {
    const intl = localeMeta(locale).code === locale ? localeMeta(locale).intl : locale;
    return numberFormat(intl).formatToParts(1.1)
      .find((part) => part.type === "decimal")?.value ?? ".";
  } catch {
    return ".";
  }
}

/**
 * Canonical decimal text ("-1234.50") or null when unreadable.
 * Ambiguity is resolved by the interface locale first: in a
 * decimal-comma locale "1,500" is one and a half and "1.500" is
 * fifteen hundred; in a decimal-point locale the reverse. A lone
 * comma that cannot be grouping ("1,5", "12,50") reads as a
 * decimal comma in every locale, and when both separators appear
 * the last one is the decimal separator ("1.234,56" and
 * "1,234.56" both parse), matching spreadsheet exports.
 */
export function canonicalDecimal(input: string, locale = "en-AU"): string | null {
  let text = normaliseDecimalDigits(input)
    .replace(/[\u200e\u200f\u061c]/g, "")
    .replace(/\u066b/g, ".") // Arabic decimal separator
    .replace(/\u066c/g, "") // Arabic thousands separator
    .replace(/[\u2212\u2013\u2014]/g, "-")
    .replace(/[\s\u00a0\u202f']/g, "") // grouping spaces / apostrophes
    .trim();
  if (!text) return null;
  const commaDecimal = localeDecimalSeparator(locale) === ",";
  const hasDot = text.includes(".");
  const hasComma = text.includes(",");
  if (hasDot && hasComma) {
    const decimal = text.lastIndexOf(",") > text.lastIndexOf(".") ? "," : ".";
    const grouping = decimal === "," ? "." : ",";
    text = text.split(grouping).join("").replace(decimal, ".");
  } else if (hasComma) {
    const groupingOnly = /^[+-]?\d{1,3}(,\d{3})+$/.test(text);
    text = groupingOnly && !commaDecimal
      ? text.split(",").join("")
      : text.replace(",", ".");
  } else if (hasDot && commaDecimal && /^[+-]?\d{1,3}(\.\d{3})+$/.test(text)) {
    text = text.split(".").join("");
  }
  const match = text.match(/^([+-]?)(\d*)(?:\.(\d*))?$/);
  if (!match || (!match[2] && !match[3])) return null;
  const whole = (match[2] ?? "").replace(/^0+(?=\d)/, "") || "0";
  const fraction = match[3];
  const sign = match[1] === "-" && !/^0*$/.test(whole + (fraction ?? "")) ? "-" : "";
  return fraction === undefined ? `${sign}${whole}` : `${sign}${whole}.${fraction}`;
}

/** Parse a non-money decimal input; null when unreadable. */
export function parseDecimal(input: string, locale = "en-AU"): number | null {
  const canonical = canonicalDecimal(input, locale);
  if (canonical === null) return null;
  const value = Number(canonical);
  return Number.isFinite(value) ? value : null;
}

/** Exact rational for inputs that feed money (FX rates, hours,
 *  kilometres): no float ever touches the amount. */
export function parseDecimalRational(
  input: string, locale = "en-AU",
): { num: bigint; den: bigint } | null {
  const canonical = canonicalDecimal(input, locale);
  if (canonical === null) return null;
  const negative = canonical.startsWith("-");
  const [whole, fraction = ""] = canonical.replace("-", "").split(".");
  const den = 10n ** BigInt(fraction.length);
  const num = BigInt(whole || "0") * den + BigInt(fraction || "0");
  return { num: negative ? -num : num, den };
}
