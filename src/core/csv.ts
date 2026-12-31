// SPDX-License-Identifier: Apache-2.0
/** One CSV cell for every exporter: quote always, neutralise formula
 *  leaders (= + - @ tab CR) so spreadsheets never evaluate imported text. */
export function csvCell(v: string | number | bigint): string {
  const t = String(v);
  const safe = /^\s*[=+\-@\t\r|%]/.test(t) ? `'${t}` : t;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** RFC 4180 rows: quoted fields may contain commas, quotes and newlines. */
export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cell = ""; let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === "," || ch === "\t") { row.push(cell.trim()); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell.trim()); cell = "";
      if (row.some((c) => c)) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell.trim());
  if (row.some((c) => c)) rows.push(row);
  return rows;
}
