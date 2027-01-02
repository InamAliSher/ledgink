// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import {
  csvCell, csvDelimiterForLocale, csvRaw, detectCsvDelimiter,
  parseCsvRows, serializeCsv,
} from "./csv";
import { parseBankCsv } from "./bank";
import { parseJournalCsv } from "./import-journal";
import { parsePaste } from "./paste";
import { parsePayrollCsv } from "./payroll";
import { parseChartCsv } from "./chart-import";
import { parseTimesheet } from "./timesheet";
import { migrationPreview } from "./setup-tools";
import { reportCsv } from "./reports";
import { auditCsv } from "./audit-export";
import { loadDictionary } from "../i18n/dictionaries";
import bankSource from "./bank.ts?raw";
import journalSource from "./import-journal.ts?raw";
import pasteSource from "./paste.ts?raw";
import payrollSource from "./payroll.ts?raw";
import chartSource from "./chart-import.ts?raw";
import timesheetSource from "./timesheet.ts?raw";
import setupSource from "./setup-tools.ts?raw";

describe("csv parser", () => {
  it("strips a BOM and detects comma, semicolon and tab", () => {
    expect(parseCsvRows("\uFEFFDate,Description,Amount\n2027-01-02,Sale,10.00"))
      .toEqual([["Date", "Description", "Amount"], ["2027-01-02", "Sale", "10.00"]]);
    expect(detectCsvDelimiter("Datum;Beschreibung;Betrag\n02.01.2027;Verkauf;1.234,56")).toBe(";");
    expect(detectCsvDelimiter("Account\tDescription\tDebit")).toBe("\t");
    expect(detectCsvDelimiter("Date,Description,Amount\n2027-01-02,\"Rent; December\",10.00")).toBe(",");
  });

  it("only opens a quoted field at the start of a field", () => {
    expect(parseCsvRows('a,O"Brien,5" pipe\nb,"quoted, cell","say ""hi"""'))
      .toEqual([["a", 'O"Brien', '5" pipe'], ["b", "quoted, cell", 'say "hi"']]);
    expect(parseCsvRows('a, " spaced ",b')).toEqual([["a", " spaced ", "b"]]);
    expect(parseCsvRows('"line one\nline two";1.234,56')).toEqual([["line one\nline two", "1.234,56"]]);
  });

  it("keeps one parser: no importer splits CSV by hand", () => {
    for (const source of [bankSource, journalSource, pasteSource, payrollSource,
      chartSource, timesheetSource, setupSource]) {
      expect(source).not.toContain("splitCsvLine");
      expect(source).not.toMatch(/\.split\(\/\[,\\t\]\/\)/);
      expect(source).toContain("parseCsvRows");
    }
  });
});

describe("european csv imports", () => {
  it("bank: semicolon, dotted date, decimal comma exact", () => {
    let n = 0;
    const { lines, errors } = parseBankCsv(
      "\uFEFFDatum;Beschreibung;Betrag\n02.01.2027;Verkauf;1.234,56\n03.01.2027;Miete;-850,00",
      "EUR", () => `b-${++n}`);
    expect(errors).toEqual([]);
    expect(lines.map((l) => [l.date, l.amountMinor]))
      .toEqual([["2027-01-02", 123456n], ["2027-01-03", -85000n]]);
  });

  it("journal: localised semicolon header and decimal commas", () => {
    const r = parseJournalCsv(
      "Datum;Konto;Beschreibung;Soll;Haben\n02.01.2027;5000 Miete;Büro;1.234,56;\n02.01.2027;1010 Bank;;;1.234,56",
      "EUR", () => "x");
    expect(r.errors).toEqual([]);
    expect(r.date).toBe("2027-01-02");
    expect(r.lines.map((l) => l.amountMinor)).toEqual([123456n, -123456n]);
  });

  it("paste, payroll, chart, timesheet and migration read semicolons", () => {
    const paste = parsePaste("Konto;Beschreibung;Soll;Haben\n5000 Miete;Büro;100,50;\n1010 Bank;;;100,50", "EUR");
    expect(paste.errorCount).toBe(0);
    expect(paste.rows.map((r) => [r.debit, r.credit])).toEqual([[10050n, 0n], [0n, 10050n]]);

    const payroll = parsePayrollCsv(
      "Mitarbeiter;Brutto;Steuer;Beitrag;Netto\nAda;2.000,00;300,00;240,00;1.700,00", "EUR");
    expect(payroll.errors).toEqual([]);
    expect(payroll.rows[0]?.grossMinor).toBe(200000n);

    const chart = parseChartCsv("Code;Name;Role\n6100;\"Miete; Büro\";expense", []);
    expect(chart.errors).toEqual([]);
    expect(chart.accounts[0]?.name).toBe("Miete; Büro");

    const sheet = parseTimesheet("Beschreibung;Stunden;Satz\nBuchhaltung;7,5;20,00");
    expect(sheet.errors).toEqual([]);
    expect(sheet.rows).toEqual([{ description: "Buchhaltung", hours: "7.5", rate: "20.00" }]);

    expect(migrationPreview("xero", "Date;Description;Amount\n2027-01-02;Sale;10,00"))
      .toMatchObject({ rows: 1, ready: true });
  });

  it("rejects dates that are not real calendar dates in both importers", () => {
    let n = 0;
    const bank = parseBankCsv(
      "Date,Description,Amount\n31/04/2027,Rent,10.00\n2027-02-31,Sale,10.00\n29/02/2028,Leap,10.00",
      "EUR", () => `b-${++n}`);
    expect(bank.lines.map((l) => l.date)).toEqual(["2028-02-29"]);
    expect(bank.errors).toHaveLength(2);

    const journal = parseJournalCsv(
      "Date,Account,Description,Debit,Credit\n31/04/2027,5000 Rent,Rent,10.00,\n2027-02-31,1010 Bank,, ,10.00",
      "EUR", () => "x");
    expect(journal.lines).toEqual([]);
    expect(journal.errors).toHaveLength(2);
    expect(journal.date).toBeNull();
  });
});

describe("csv exports", () => {
  it("negative bigint and raw numbers stay plain, plain strings neutralise", () => {
    expect(csvCell(-100n)).toBe("-100");
    expect(csvCell("-100")).toBe(`"'-100"`);
    expect(csvCell(csvRaw("-1,23"))).toBe("-1,23");
    expect(csvCell("=cmd")).toBe(`"'=cmd"`);
  });

  it("delimiter follows the locale decimal separator", () => {
    expect(csvDelimiterForLocale("de-DE")).toBe(";");
    expect(csvDelimiterForLocale("es-ES")).toBe(";");
    expect(csvDelimiterForLocale("fr-FR")).toBe(";");
    expect(csvDelimiterForLocale("pt-BR")).toBe(";");
    expect(csvDelimiterForLocale("id-ID")).toBe(";");
    expect(csvDelimiterForLocale("en-AU")).toBe(",");
    expect(csvDelimiterForLocale("ur-PK")).toBe(",");
    expect(serializeCsv([["Konto", "Betrag"], ["5000 Miete", csvRaw("-850,00")]], "de-DE"))
      .toBe('"Konto";"Betrag"\n"5000 Miete";-850,00\n');
  });

  it("trial balance round-trips through the parser in both conventions", () => {
    const rows = [{ account: "5000 Rent; Office", amount: -123456n },
      { account: "1010 Bank", amount: 123456n }];
    const european = reportCsv(rows, 2, ["Konto", "Betrag"], "de-DE");
    expect(european).toContain("-1.234,56".replace("1.234", "1234"));
    expect(parseCsvRows(european)).toEqual([
      ["Konto", "Betrag"], ["5000 Rent; Office", "-1234,56"], ["1010 Bank", "1234,56"]]);
    const english = reportCsv(rows, 2, ["Account", "Amount"], "en-AU");
    expect(parseCsvRows(english)).toEqual([
      ["Account", "Amount"], ["5000 Rent; Office", "-1234.56"], ["1010 Bank", "1234.56"]]);
  });

  it("audit export round-trips: semicolons, plain negative amount_minor", async () => {
    await loadDictionary("de-DE");
    const entries = [{ seq: 7, date: "2027-01-02", currency: "EUR", hash: "abc123",
      prevHash: "0".repeat(64), reversesSeq: null,
      lines: [{ account: "5000 Miete", description: "Miete, Büro", amountMinor: -100n }] }] as never[];
    const csv = auditCsv(entries, "de-DE");
    expect(csv).toContain(";-100;");
    expect(csv).not.toContain("'-100");
    const parsed = parseCsvRows(csv);
    expect(parsed[1]).toContain("-100");
    expect(parsed[1]).toContain("Miete, Büro");
    expect(parsed[0]!.length).toBe(11);
    expect(parsed[0]).not.toContain("Sequence"); // German headers
  });
});
