// SPDX-License-Identifier: Apache-2.0
/** One CSV cell for every exporter: quote always, neutralise formula
 *  leaders (= + - @ tab CR) so spreadsheets never evaluate imported text. */
export function csvCell(v: string | number | bigint): string {
  const t = String(v);
  const safe = /^\s*[=+\-@\t\r|%]/.test(t) ? `'${t}` : t;
  return `"${safe.replaceAll('"', '""')}"`;
}
