// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { MAX_PAYROLL_EMPLOYEE_CHARS, MAX_PAYROLL_ERRORS, parsePayrollCsv } from "./payroll";
import { MAX_TIMESHEET_DESCRIPTION_CHARS, MAX_TIMESHEET_ERRORS, parseTimesheet } from "./timesheet";
import { deserializeState, MAX_BACKUP_FILE_BYTES } from "./storage";
import payrollPanel from "../features/journal/panel-payroll-panel.tsx?raw";
import timesheetPanel from "../features/journal/panel-timesheet-panel.tsx?raw";
import receiptPanel from "../features/journal/panel-receipt-panel.tsx?raw";
import companyPanel from "../features/journal/panel-company-settings.tsx?raw";
import server from "../../server/index.mjs?raw";
import { attachmentName } from "../features/journal/use-attach";
import useAttachSource from "../features/journal/use-attach.ts?raw";
import { MAX_ATTACHMENT_NAME_CHARS, MAX_ATTACHMENTS_PER_LIST } from "./ledger";
import { MAX_COMPANIES_RAW_CHARS, parseCompanies } from "./companies";
import { MAX_PREFS_RAW_CHARS, parsePrefs, DEFAULT_PREFS } from "./prefs";
import { MAX_SNAPSHOT_RAW_CHARS, parseSnapshot } from "./snapshot";
import { MAX_FEEDBACK_RAW_CHARS, parseFeedback } from "./share-feedback";
import { MAX_ASSERTIONS_RAW_CHARS, parseAssertions } from "./storage";
import { MAX_LOCKED_PAYLOAD_CHARS, parseLockedPayload } from "./at-rest";

describe("payroll/timesheet import caps", () => {
  it("payroll caps rows, employee length and errors, reporting truncation", () => {
    const many = Array.from({ length: 10_005 }, (_, i) => `E${i},100,10,5,90`).join("\n");
    const capped = parsePayrollCsv(many, "AUD");
    expect(capped.rows.length).toBeLessThanOrEqual(10_001);
    expect(capped.errors.join(" ")).toContain("Payroll import stopped at 10000 rows");
    const long = parsePayrollCsv(`${"x".repeat(500)},100,10,5,90`, "AUD");
    expect(long.rows[0]!.employee.length).toBe(MAX_PAYROLL_EMPLOYEE_CHARS);
    const bad = parsePayrollCsv(Array.from({ length: 500 }, () => "bad").join("\n"), "AUD");
    expect(bad.errors.length).toBeLessThanOrEqual(MAX_PAYROLL_ERRORS + 1);
    expect(parsePayrollCsv("Ada,2000,300,240,1700", "AUD").rows).toHaveLength(1);
  });
  it("timesheet caps rows, description length and errors", () => {
    const many = Array.from({ length: 10_005 }, () => "Work,1,10").join("\n");
    const capped = parseTimesheet(many);
    expect(capped.rows.length).toBeLessThanOrEqual(10_001);
    expect(capped.errors.join(" ")).toContain("Timesheet import stopped at 10000 rows");
    const long = parseTimesheet(`${"x".repeat(2000)},1,10`);
    expect(long.rows[0]!.description.length).toBe(MAX_TIMESHEET_DESCRIPTION_CHARS);
    const bad = parseTimesheet(Array.from({ length: 500 }, () => "bad").join("\n"));
    expect(bad.errors.length).toBeLessThanOrEqual(MAX_TIMESHEET_ERRORS + 1);
    expect(parseTimesheet("Work,7.5,2000").rows).toHaveLength(1);
  });
  it("panels bound their textareas", () => {
    expect(payrollPanel).toContain("maxLength={MAX_PAYROLL_IMPORT_CHARS}");
    expect(timesheetPanel).toContain("maxLength={MAX_TIMESHEET_IMPORT_CHARS}");
    expect(receiptPanel).toContain("maxLength={MAX_RECEIPT_TEXT_CHARS}");
  });
});

describe("logo/profile border", () => {
  it("type-checked, error-announced, sanitised, field-capped", () => {
    expect(companyPanel).toContain("LOGO_MIME_TYPES");
    expect(companyPanel).toContain("reader.onerror");
    expect(companyPanel).toContain("sanitizeProfile({ ...profile, logoDataUrl:");
    expect(companyPanel).toContain("maxLength={MAX_PROFILE_FIELD_CHARS}");
  });
});

describe("backup/server borders", () => {
  it("restore refuses oversize bundles before parsing", () => {
    expect(deserializeState("x".repeat(MAX_BACKUP_FILE_BYTES + 1))).toBeNull();
  });
  it("server streams bodies with a byte cap and validates documents", () => {
    expect(server).toContain("async function readJson");
    expect(server).toContain("reader.cancel()");
    expect(server).not.toContain("c.req.json()");
    expect(server).toContain("function validateDocument");
    expect(server.match(/validateDocument\(/g)?.length).toBeGreaterThanOrEqual(3);
  });
});

import {
  MAX_COMMAND_LOG_CHARS, MAX_SYNC_COMMANDS, mergeSyncLogs, parseCommandLog,
  reviewCommands, type SyncCommand,
} from "./sync";
import { checkAncestry, enqueueCommand } from "./outbox";
// @ts-expect-error node types are not bundled; vitest runs this in node
import { readdirSync, readFileSync } from "node:fs";

describe("sync command-log caps", () => {
  const cmd = (id: string): SyncCommand =>
    ({ id, device: "d", clock: 1, kind: "note", payload: "x" });
  it("refuses oversize log text before parsing, normal log unchanged", () => {
    expect(() => parseCommandLog("x".repeat(MAX_COMMAND_LOG_CHARS + 1)))
      .toThrow("Command log is too large");
    expect(parseCommandLog(JSON.stringify([cmd("1")]))).toHaveLength(1);
  });
  it("merge/review/enqueue/ancestry refuse past the command cap", () => {
    const many = Array.from({ length: MAX_SYNC_COMMANDS + 1 }, (_, i) => cmd(String(i)));
    expect(() => mergeSyncLogs(many, [])).toThrow("Command log is too large");
    expect(() => reviewCommands([], many)).toThrow("Command log is too large");
    expect(() => checkAncestry(new Set(), many)).toThrow("Command log is too large");
    expect(() => enqueueCommand(many.slice(0, MAX_SYNC_COMMANDS), cmd("new")))
      .toThrow("Command log is too large");
    // Duplicate at cap is a no-op, not an error.
    expect(enqueueCommand(many.slice(0, MAX_SYNC_COMMANDS), cmd("0")))
      .toHaveLength(MAX_SYNC_COMMANDS);
  });
});

function inputTags(): { file: string; tag: string }[] {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir, { withFileTypes: true })) {
      const path = `${dir}/${name.name}`;
      if (name.isDirectory()) walk(path);
      else if (name.name.endsWith(".tsx")) files.push(path);
    }
  };
  walk("src");
  expect(files.length).toBeGreaterThan(20);
  const tags: { file: string; tag: string }[] = [];
  for (const file of files) {
    const text = readFileSync(file, "utf8") as string;
    for (const match of text.matchAll(/<(input|textarea)\b/g)) {
      // Scan to the tag end, respecting quotes and brace depth.
      let j = match.index; let depth = 0; let quote = "";
      while (j < text.length) {
        const ch = text[j]!;
        if (quote) { if (ch === quote) quote = ""; }
        else if (ch === '"' || ch === "'") quote = ch;
        else if (ch === "{") depth++;
        else if (ch === "}") depth--;
        else if (ch === ">" && depth === 0) break;
        j++;
      }
      tags.push({ file, tag: text.slice(match.index, j + 1) });
    }
  }
  return tags;
}

describe("panel input maxLength sweep", () => {
  it("every text input and textarea carries a maxLength", () => {
    const offenders = inputTags()
      .filter(({ tag }) => !/type="(file|checkbox|radio|date|month|color|hidden)"/.test(tag))
      .filter(({ tag }) => !tag.includes("maxLength"))
      .map(({ file, tag }) => `${file}: ${tag.slice(0, 80)}`);
    expect(offenders).toEqual([]);
  });
  it("decimal inputs align at 64 chars and search inputs at 200 with type search", () => {
    const offenders: string[] = [];
    for (const { file, tag } of inputTags()) {
      const max = /maxLength=\{(\d+)\}/.exec(tag);
      if (tag.includes('inputMode="decimal"') && (!max || Number(max[1]) > 64)) {
        offenders.push(`${file}: decimal ${tag.slice(0, 80)}`);
      }
      const label = /aria-label=\{[^}]*"([^"]*)"/.exec(tag)?.[1] ?? "";
      if (/amount|rate|balance|quantity|price|gross|withheld|earnings|principal|kilometres/i.test(label)
        && !/search/i.test(label) && !tag.includes('inputMode="decimal"')) {
        offenders.push(`${file}: decimal label without inputMode ${tag.slice(0, 80)}`);
      }
      if (/search|filter/i.test(label)
        && (!tag.includes('type="search"') || !max || Number(max[1]) !== 200)) {
        offenders.push(`${file}: search ${tag.slice(0, 80)}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});

describe("input bounds guard", () => {
  it("every input bound is sane: caps, file accept, password autocomplete", () => {
    const offenders: string[] = [];
    for (const { file, tag } of inputTags()) {
      const numeric = /maxLength=\{([0-9_]+)\}/.exec(tag);
      // A numeric cap above the relay-token bound is a typo, not a
      // bound; larger text areas use a named import cap instead.
      if (numeric && Number(numeric[1]!.replace(/_/g, "")) > 4096) {
        offenders.push(`${file}: oversize maxLength ${tag.slice(0, 80)}`);
      }
      if (tag.includes('type="file"') && !tag.includes("accept=")
        && !tag.includes('aria-label={L("Attach file")}')) {
        offenders.push(`${file}: file input without accept ${tag.slice(0, 80)}`);
      }
      if (tag.includes('type="password"') && !tag.includes("autoComplete=")) {
        offenders.push(`${file}: password without autoComplete ${tag.slice(0, 80)}`);
      }
      if (tag.includes('type="number"')) {
        offenders.push(`${file}: native number input bypasses decimal parsing ${tag.slice(0, 80)}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});

describe("attachment append border", () => {
  it("name is bounded and control-free, cap and reader errors wired", () => {
    expect(attachmentName("  receipt\u0000\n.pdf  ")).toBe("receipt.pdf");
    expect(attachmentName("x".repeat(500))).toHaveLength(MAX_ATTACHMENT_NAME_CHARS);
    expect(attachmentName("\u0001\u0002")).toBe("attachment");
    expect(MAX_ATTACHMENTS_PER_LIST).toBe(20);
    expect(useAttachSource).toContain("count >= MAX_ATTACHMENTS_PER_LIST");
    expect(useAttachSource).toContain("prev.length >= MAX_ATTACHMENTS_PER_LIST");
    expect(useAttachSource).toContain("reader.onerror");
    expect(useAttachSource).toContain("reader.onabort");
    expect(useAttachSource).toContain("Attachment could not be read:");
    expect(useAttachSource).toContain("Too many attachments:");
  });
});

describe("stored-record pre-parse caps", () => {
  it("oversize stored records refuse before JSON.parse, normal records unchanged", () => {
    expect(parseCompanies("x".repeat(MAX_COMPANIES_RAW_CHARS + 1), null).companies)
      .toEqual(["My books"]);
    expect(parseCompanies(JSON.stringify(["Acme"]), "Acme").active).toBe("Acme");
    expect(parsePrefs("x".repeat(MAX_PREFS_RAW_CHARS + 1))).toEqual(DEFAULT_PREFS);
    expect(parsePrefs(JSON.stringify({ locale: "x".repeat(100) })).locale).toBe("");
    expect(parsePrefs(JSON.stringify({ locale: "ur-PK" })).locale).toBe("ur-PK");
    expect(parseSnapshot("x".repeat(MAX_SNAPSHOT_RAW_CHARS + 1))).toBeNull();
    expect(parseSnapshot(JSON.stringify({ at: 1, json: "{}" }))).toEqual({ at: 1, json: "{}" });
    expect(parseFeedback("x".repeat(MAX_FEEDBACK_RAW_CHARS + 1))).toEqual([]);
    expect(parseFeedback(JSON.stringify(["note"]))).toEqual(["note"]);
    expect(parseAssertions("x".repeat(MAX_ASSERTIONS_RAW_CHARS + 1))).toEqual([]);
    expect(parseAssertions(JSON.stringify([
      { account: "1010 Bank", date: "2027-01-01", expectedMinor: "100" },
    ]))).toHaveLength(1);
    expect(parseLockedPayload("x".repeat(MAX_LOCKED_PAYLOAD_CHARS + 1))).toBeNull();
  });
});
