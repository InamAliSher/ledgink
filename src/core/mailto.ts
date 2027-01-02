// SPDX-License-Identifier: Apache-2.0
import { truncateText } from "./share-feedback";

/** Bounds for a mailto draft: mail clients and browsers drop or
 *  truncate very long URLs, so the draft stays a usable size and
 *  totals (kept at the end of the body by callers) survive. */
export const MAX_MAILTO_SUBJECT_CHARS = 200;
export const MAX_MAILTO_BODY_CHARS = 8_000;

/** Replace lone surrogates (corrupt stored text) with U+FFFD:
 *  encodeURIComponent throws URIError on them, which would crash
 *  the render that builds the email-draft link. Valid pairs and
 *  all other text pass through unchanged. */
export function sanitizeMailText(value: string): string {
  let out = "";
  for (let i = 0; i < value.length; i++) {
    const c = value.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) {
      const next = value.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) { out += value[i]! + value[i + 1]!; i++; }
      else out += "�";
    } else if (c >= 0xdc00 && c <= 0xdfff) out += "�";
    else out += value[i]!;
  }
  return out;
}

/** Encoded mailto with bounded, surrogate-safe subject and body.
 *  Truncation never splits a surrogate pair. */
export function buildMailto(subject: string, body: string): string {
  const s = sanitizeMailText(truncateText(subject, MAX_MAILTO_SUBJECT_CHARS));
  const b = sanitizeMailText(truncateText(body, MAX_MAILTO_BODY_CHARS));
  return `mailto:?subject=${encodeURIComponent(s)}&body=${encodeURIComponent(b)}`;
}
