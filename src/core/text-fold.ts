// SPDX-License-Identifier: Apache-2.0
// Unicode fold for search and matching: the text a user types
// finds the row they see, whatever script or accents either side
// carries. Stored values are never rewritten — folding happens
// only at compare time, on both sides equally.
import { normaliseDecimalDigits } from "./decimal";

// Letters NFKD does not decompose but searchers type interchangeably.
const LETTER_FOLDS: Record<string, string> = {
  ß: "ss", æ: "ae", œ: "oe", ø: "o", đ: "d", ð: "d", ł: "l", þ: "th",
  // Arabic-script variants: Arabic keyboard forms fold to the
  // Urdu forms the interface uses, and hamza carriers to their base.
  ي: "ی", ى: "ی", ئ: "ی", ك: "ک", ة: "ہ", ه: "ہ", آ: "ا", أ: "ا", إ: "ا", ؤ: "و",
};

/**
 * Fold text for comparison: compatibility-normalise, strip Latin
 * and Arabic combining marks (accents, harakat, tatweel), fold
 * letter variants and non-Latin digits, lower-case, and collapse
 * every run of punctuation or space to one space. Indic vowel
 * signs are meaningful and stay.
 */
// Combining-mark ranges stripped at fold time: Latin/Greek/Cyrillic
// diacritics and Arabic harakat/tatweel. Indic signs are not listed.
const MARK_RANGES: [number, number][] = [
  [0x0300, 0x036f], [0x1ab0, 0x1abf], [0x1dc0, 0x1dff],
  [0x20d0, 0x20ff], [0xfe20, 0xfe2f],
  [0x064b, 0x065f], [0x0670, 0x0670], [0x0640, 0x0640], [0x06d6, 0x06ed],
];
const isStrippedMark = (ch: string) => {
  const code = ch.codePointAt(0)!;
  return MARK_RANGES.some(([lo, hi]) => code >= lo && code <= hi);
};

export function foldText(text: string): string {
  const folded = [...normaliseDecimalDigits(text).normalize("NFKD")]
    .filter((ch) => !isStrippedMark(ch)).join("")
    .toLowerCase()
    .replace(/[ßæœøđðłþيىئكةهآأإؤ]/g, (ch) => LETTER_FOLDS[ch] ?? ch);
  return folded.replace(/[^\p{L}\p{N}\p{M}]+/gu, " ").trim();
}

/** True when the folded query appears in the folded text, spaced
 *  ("bank main") or squashed ("bankmain", "inv0001"). An empty
 *  query matches everything. */
export function includesFolded(text: string, query: string): boolean {
  const q = foldText(query);
  if (!q) return true;
  const haystack = foldText(text);
  return haystack.includes(q)
    || haystack.replace(/ /g, "").includes(q.replace(/ /g, ""));
}
