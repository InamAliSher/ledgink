// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { catalog, intlLocale, t } from "./catalog";

describe("i18n catalog", () => {
  it("ur-PK covers every en-AU key, no empty strings", () => {
    for (const key of Object.keys(catalog["en-AU"]) as (keyof typeof catalog["en-AU"])[]) {
      expect(catalog["ur-PK"][key], key).toBeTruthy();
      expect(t("ur-PK", key)).toBe(catalog["ur-PK"][key]);
    }
  });
  it("loanword register, traps avoided", () => {
    expect(t("ur-PK", "debit")).toBe("ڈیبٹ");
    expect(t("ur-PK", "credit")).toBe("کریڈٹ");
    expect(t("ur-PK", "bank")).toContain("ملان");
    expect(t("ur-PK", "bank")).not.toContain("مصالحت");
    expect(t("ur-PK", "draftLocal")).toContain("مسودہ");
  });
  it("digits pinned latn", () => {
    expect(intlLocale("ur-PK")).toBe("ur-PK-u-nu-latn");
    expect(new Intl.NumberFormat(intlLocale("ur-PK")).format(1234567)).toBe("1,234,567");
  });
});

import { panelHeadings } from "./catalog";
describe("panel headings urdu", () => {
  it("covers main panels, loanword register", () => {
    expect(Object.keys(panelHeadings).length).toBeGreaterThan(35);
    expect(panelHeadings["Invoices and bills"]).toContain("انوائس");
    expect(panelHeadings["Bank reconciliation"]).toContain("ملان");
  });
});

import bankPanel from "../features/journal/panel-bank-panel.tsx?raw";
import documentsPanel from "../features/journal/panel-documents.tsx?raw";
describe("urdu banking and documents surfaces", () => {
  it("core labels translated, no bare English headings", () => {
    for (const s of ["بینک ملان", "اسٹیٹمنٹ درآمد کریں", "کوڈ کر کے پوسٹ کریں", "غیر ملا"]) expect(bankPanel).toContain(s);
    for (const s of ["شامل کریں", "وصولی درج کریں", "کوئی ٹیکس نہیں", "دستاویزات تلاش"]) expect(documentsPanel).toContain(s);
    expect(bankPanel).not.toContain(">Import statement</button>");
    expect(documentsPanel).not.toContain(">Record receipt");
  });
});

import workQueuePanel from "../features/journal/panel-work-queue.tsx?raw";
import reportsPanel from "../features/journal/panel-reports.tsx?raw";
import reportPackPanel from "../features/journal/panel-report-pack-panel.tsx?raw";
import cashflowPanel from "../features/journal/panel-cashflow-panel.tsx?raw";
describe("urdu home and reports surfaces", () => {
  it("core labels translated, no bare English headings", () => {
    for (const s of ["کام کی قطار", "نقدی کی حرکت", "حالیہ سرگرمی", "جائزے کے لیے تیار"]) expect(workQueuePanel).toContain(s);
    for (const s of ["مدت بندش چیک لسٹ", "آمدنی", "اخراجات", "پرانے قابلِ ادائیگی", "ٹیکس خلاصہ"]) expect(reportsPanel).toContain(s);
    for (const s of ["رپورٹ پیک", "پیک دیکھیں", "پرنٹ / PDF محفوظ کریں"]) expect(reportPackPanel).toContain(s);
    expect(cashflowPanel).toContain("نقد بہاؤ پیش گوئی");
    expect(workQueuePanel).not.toContain(">Cash movement</h2>");
    expect(reportsPanel).not.toContain(">Period close checklist</h2>");
    expect(reportPackPanel).not.toContain(">Preview pack</button>");
  });
});

import syncPanel from "../features/settings/SyncPanel.tsx?raw";
import workflowPanel from "../features/settings/WorkflowPanel.tsx?raw";
import setupToolsPanel from "../features/settings/SetupToolsPanel.tsx?raw";
import rolesPanel from "../features/journal/panel-roles-panel.tsx?raw";
import companiesPanel from "../features/journal/panel-companies-panel.tsx?raw";
describe("urdu settings surface", () => {
  it("core labels translated, no bare English headings", () => {
    for (const s of ["خفیہ سنک فائل", "خفیہ کھاتے برآمد کریں", "ریلے پر بھیجیں"]) expect(syncPanel).toContain(s);
    for (const s of ["منظوریاں اور دستاویز ان باکس", "منظوری کے لیے قطار", "درج شدہ نشان لگائیں"]) expect(workflowPanel).toContain(s);
    for (const s of ["سیٹ اپ وزرڈ اور ٹولز", "رائے محفوظ کریں"]) expect(setupToolsPanel).toContain(s);
    expect(rolesPanel).toContain("مقامی کردار");
    expect(companiesPanel).toContain("کمپنی شامل کریں");
    expect(syncPanel).not.toContain(">Encrypted sync file</h2>");
    expect(workflowPanel).not.toContain(">Approvals and document inbox</h2>");
    expect(setupToolsPanel).not.toContain(">Setup wizard and tools</h2>");
  });
});

import inventoryPanel from "../features/journal/panel-inventory-panel.tsx?raw";
import payrollPanel from "../features/journal/panel-payroll-panel.tsx?raw";
import assetsPanel from "../features/journal/panel-assets-panel.tsx?raw";
import taxPanel from "../features/journal/panel-tax-worksheet-panel.tsx?raw";
import contactsPanel from "../features/journal/panel-contacts-chart.tsx?raw";
describe("urdu inventory payroll assets tax contacts panels", () => {
  it("core labels translated, no bare English headings", () => {
    for (const s of ["انوینٹری", "آئٹم شامل کریں", "کم اسٹاک", "ایڈجسٹمنٹ تاریخ"]) expect(inventoryPanel).toContain(s);
    for (const s of ["پے رول درآمد", "تنخواہ کی مدت", "پے رول جرنل پوسٹ کریں"]) expect(payrollPanel).toContain(s);
    for (const s of ["مقررہ اثاثے", "اثاثہ شامل کریں", "فرسودگی پوسٹ کریں", "کتابی قدر"]) expect(assetsPanel).toContain(s);
    for (const s of ["FBR سیلز ٹیکس خلاصہ", "قابلِ ٹیکس فروخت", "تمام تاریخیں"]) expect(taxPanel).toContain(s);
    for (const s of ["رابطہ شامل کریں", "رابطے تلاش کریں", "اکاؤنٹ شامل کریں", "گاہک"]) expect(contactsPanel).toContain(s);
    expect(inventoryPanel).not.toContain(">Add item");
    expect(payrollPanel).not.toContain(">Post payroll journal</button>");
    expect(assetsPanel).not.toContain(">Add asset");
    expect(taxPanel).not.toContain(">All dates</button>");
    expect(contactsPanel).not.toContain(">Add contact</button>");
  });
});
