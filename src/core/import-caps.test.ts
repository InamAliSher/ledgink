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
