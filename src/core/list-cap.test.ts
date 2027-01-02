// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { MAX_INPUT_DATE, MAX_INPUT_MONTH, MIN_INPUT_DATE, MIN_INPUT_MONTH } from "./dates";
import { appendRow, boundedOptions, boundedSuggestions, capList, windowList, MAX_RENDERED_ROWS } from "./list-cap";
import { pluralText } from "../i18n/plurals";

const tsxSources = import.meta.glob("../**/*.tsx", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;
const sourceOf = (path: string): string => {
  const src = tsxSources[path];
  if (src === undefined) throw new Error(`missing source ${path}`);
  return src;
};

describe("list render caps", () => {
  it("caps at the render bound and reports shown/total/hidden", () => {
    const items = Array.from({ length: MAX_RENDERED_ROWS + 5 }, (_, i) => i);
    const capped = capList(items);
    expect(capped.visible).toHaveLength(MAX_RENDERED_ROWS);
    expect(capped.visible[0]).toBe(0);
    expect(capped).toMatchObject({ shown: MAX_RENDERED_ROWS, total: MAX_RENDERED_ROWS + 5, hidden: 5 });
  });

  it("leaves short lists whole and never mutates the source", () => {
    const items = [1, 2, 3];
    const capped = capList(items);
    expect(capped.visible).toEqual([1, 2, 3]);
    expect(capped.hidden).toBe(0);
    capped.visible.push(4);
    expect(items).toEqual([1, 2, 3]);
  });

  it("falls back to the default bound for a corrupt cap", () => {
    const items = Array.from({ length: MAX_RENDERED_ROWS + 1 }, (_, i) => i);
    for (const bad of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, 2.5]) {
      expect(capList(items, bad).visible).toHaveLength(MAX_RENDERED_ROWS);
    }
    expect(capList([1, 2, 3], 2)).toMatchObject({ shown: 2, total: 3, hidden: 1 });
  });

  it("truncation count localises with shown and total", () => {
    const en = pluralText("en-AU", 1, "hiddenRows", { shown: "200", total: "201" });
    expect(en).toContain("200");
    expect(en).toContain("201");
    expect(en).toContain("1 more row not shown");
    const ur = pluralText("ur-PK", 5, "hiddenRows", { shown: "200", total: "205" });
    expect(ur).toContain("205");
    expect(ur).not.toContain("more rows");
    const ar = pluralText("ar-AE", 2, "hiddenRows", { shown: "200", total: "202" });
    expect(ar).toContain("202");
  });

  it("select options are bounded but search and selection stay reachable", () => {
    const options = Array.from({ length: 500 }, (_, i) => ({ value: `v${i}`, label: `Café ${i}` }));
    const first = boundedOptions(options, "v499");
    expect(first.visible).toHaveLength(MAX_RENDERED_ROWS);
    expect(first.visible.some((o) => o.value === "v499")).toBe(true);
    expect(first).toMatchObject({ total: 500, hidden: 300 });
    const found = boundedOptions(options, "v0", "cafe 499");
    expect(found.visible.map((o) => o.value)).toContain("v499");
    expect(found.total).toBe(1);
    const dup = boundedOptions([{value:"a",label:"A"},{value:"a",label:"Again"}], "a");
    expect(dup.visible).toHaveLength(1);
  });

  it("datalist suggestions follow typed text beyond the first rows", () => {
    const values = Array.from({ length: 500 }, (_, i) => `Contact ${i}`);
    expect(boundedSuggestions(values, "").visible).toHaveLength(MAX_RENDERED_ROWS);
    expect(boundedSuggestions(values, "contact 499").visible).toEqual(["Contact 499"]);
  });

  it("select, datalist and statement preview render through bounded helpers", () => {
    const select = sourceOf("../ui/AriaSelect.tsx");
    expect(select).toContain("boundedOptions(");
    expect(select).toContain("ListCapNote");
    for (const file of ["../features/journal/panel-documents.tsx", "../features/journal/panel-payslip-panel.tsx"]) {
      expect(sourceOf(file), file).toContain("boundedSuggestions(");
    }
    const statement = sourceOf("../features/journal/panel-statement-panel.tsx");
    expect(statement).toContain("capList(s.rows)");
    expect(statement).toContain("money(s.balanceMinor)");
    for (const [file, src] of Object.entries(tsxSources)) {
      for (const m of src.matchAll(/<AriaSelect\b[^>]*>/g)) {
        expect(m[0], file).toContain("locale={locale}");
      }
      expect(src, file).not.toMatch(/<datalist[^>]*>\{\w+\.map\(/);
    }
  });

  it("editable document and opening rows stop at the cap", () => {
    const full = Array.from({ length: MAX_RENDERED_ROWS }, (_, i) => i);
    expect(appendRow(full, 999)).toHaveLength(MAX_RENDERED_ROWS);
    expect(appendRow([1], 2)).toEqual([1, 2]);
    expect(appendRow(full, 999, 0)).toHaveLength(MAX_RENDERED_ROWS);
    const documents = sourceOf("../features/journal/panel-documents.tsx");
    expect(documents).toContain("appendRow(prev, { id: uuidv7(), description:");
    expect(documents).toContain("docLines.length >= MAX_RENDERED_ROWS");
    expect(documents).toContain("capList(docLines)");
    expect(documents).toContain("capList(printing.lines)");
    expect(documents).toContain("money(docTotal(printing, pack))");
    const opening = sourceOf("../features/journal/panel-opening-balances.tsx");
    expect(opening).toContain("appendRow(prev, { id: uuidv7(), account:");
    expect(opening).toContain("rows.length >= MAX_RENDERED_ROWS");
  });

  it("report pack preview caps sections but keeps summaries", () => {
    const pack = sourceOf("../features/journal/panel-report-pack-panel.tsx");
    expect(pack).toContain("const capped = capList(rows)");
    expect(pack).toContain("<ListCapNote capped={capped} locale={locale} />");
    expect(pack).toContain('], ["Net profit", pl.netProfit])');
    expect(pack).toContain('], ["Retained earnings", bs.retainedEarnings])');
    expect(pack).toContain("localiseAccountLabel(locale, label)");
  });

  it("action lists search before the cap so hidden actions stay reachable", () => {
    for (const panel of ["panel-receiving-panel", "panel-ubl-panel", "panel-payment-link-panel",
      "panel-fx-revaluation-panel", "panel-companies-panel"]) {
      const src = sourceOf(`../features/journal/${panel}.tsx`);
      expect(src, panel).toContain("ListSearch");
      expect(src, panel).toContain("matchesLocalisedText(locale, search");
      expect(src, panel).toContain("MAX_RENDERED_ROWS && <ListSearch");
      expect(src, panel).toContain("capped.visible.map");
    }
    const fx = sourceOf("../features/journal/panel-fx-revaluation-panel.tsx");
    expect(fx).toContain("onPost(rows, rate)"); // posting covers every row, not only visible
    const companies = sourceOf("../features/journal/panel-companies-panel.tsx");
    expect(companies).toContain("Number(b === active) - Number(a === active)");
    const reports = sourceOf("../features/journal/panel-reports.tsx");
    expect(reports).toContain("capList(lines.filter");
    expect(reports).toContain("cappedTax.visible.map");
    expect(reports).toContain("cappedLedgerAccounts.visible.map");
    expect(reports).toContain("account === ledgerAccount || matchesLocalisedText");
    const queue = sourceOf("../features/journal/panel-work-queue.tsx");
    expect(queue.match(/cashMovement\(/g)).toHaveLength(1);
    expect(queue).toContain("cashMoves.map");
  });

  it("templates and cash balances search before the cap, balances computed once", () => {
    const notices = sourceOf("../features/journal/panel-journal-notices.tsx");
    expect(notices).toContain("cappedTemplates.visible.map");
    expect(notices).toContain("matchesLocalisedText(locale, templateSearch");
    expect(notices).toContain("templates.length > MAX_RENDERED_ROWS && <ListSearch");
    expect(notices).toContain("<ListCapNote capped={cappedTemplates}");
    expect(notices).not.toContain("{templates.map(");
    const bank = sourceOf("../features/journal/panel-bank-panel.tsx");
    expect(bank).toContain("cappedCash.visible.map");
    expect(bank).toContain("matchesLocalisedText(locale, cashSearch");
    expect(bank).toContain("cashBalances.length > MAX_RENDERED_ROWS && <ListSearch");
    expect(bank).toContain("<ListCapNote capped={cappedCash}");
    expect(bank).not.toContain("{cashBalances.map(");
    const panels = sourceOf("../features/journal/ScreenPanels.tsx");
    expect(panels.match(/balancesOf\(entries\)/g)).toHaveLength(1);
    expect(panels).toContain("cashBalances={cashBalances}");
    const toolbar = sourceOf("../features/journal/panel-journal-toolbar.tsx");
    expect(toolbar).toContain("MAX_TEMPLATE_LINES");
    expect(toolbar).toContain("trimmed to the limit");
  });

  it("journal grid window follows focus page by page", () => {
    const items = Array.from({ length: 450 }, (_, i) => i);
    expect(windowList(items, 0)).toMatchObject({ start: 0, shown: 200, total: 450, hidden: 250 });
    const mid = windowList(items, 250);
    expect(mid).toMatchObject({ start: 200, shown: 200 });
    expect(mid.visible).toContain(250);
    expect(windowList(items, 449)).toMatchObject({ start: 400, shown: 50 });
    expect(windowList(items, 99999).visible).toContain(449);
    expect(windowList(items, -5).start).toBe(0);
    expect(windowList(items, Number.NaN).start).toBe(0);
    expect(windowList([1, 2], 1)).toMatchObject({ start: 0, shown: 2, hidden: 0 });
    const screen = sourceOf("../features/journal/JournalScreen.tsx");
    expect(screen).toContain("windowList(lines, focus.r)");
    const grid = sourceOf("../features/journal/panel-journal-grid.tsx");
    expect(grid).toContain("gridWindow.visible.map");
    expect(grid).not.toContain("{lines.map(");
    expect(grid).toContain("aria-rowcount={lines.length}");
    const reports = sourceOf("../features/journal/panel-reports.tsx");
    expect(reports.match(/accountLedger\(asAtEntries/g)).toHaveLength(1);
    expect(reports.match(/closeChecklist\(entries/g)).toHaveLength(1);
    expect(reports).toContain("keyed(cappedLedger.visible,");
    expect(reports).not.toContain("capList(accountLedger(");
  });

  it("chart, assets, rules, budgets, inventory, projects and recurring search before the cap", () => {
    for (const panel of ["panel-contacts-chart", "panel-assets-panel", "panel-bank-rules-panel",
      "panel-budgets-panel", "panel-inventory-panel", "panel-projects-panel", "panel-recurring-panel"]) {
      const src = sourceOf(`../features/journal/${panel}.tsx`);
      expect(src, panel).toContain("ListSearch");
      expect(src, panel).toContain("matchesLocalisedText(locale,");
      expect(src, panel).toMatch(/MAX_RENDERED_ROWS[^\n]*&& <ListSearch/);
      expect(src, panel).not.toMatch(/\{capList\(\w+\)\.visible\.map\(/);
    }
    const contacts = sourceOf("../features/journal/panel-contacts-chart.tsx");
    expect(contacts).toContain("cappedChart.visible.map");
    expect(contacts.match(/docBalance\(d, pack\)/g)).toHaveLength(1);
    expect(contacts).not.toContain("documents\n    .filter");
    const inventory = sourceOf("../features/journal/panel-inventory-panel.tsx");
    expect(inventory.match(/stockHistory\(activity\)/g)).toHaveLength(1);
  });

  it("every user-data list panel renders through the cap", () => {
    const panels = [
      "panel-posted-entries", "panel-documents", "panel-bank-panel",
      "panel-contacts-chart", "panel-inventory-panel", "panel-trial-balance",
      "panel-reports", "panel-work-queue", "panel-assets-panel",
      "panel-bank-rules-panel", "panel-barcode-search-panel",
      "panel-price-list-panel", "panel-leave-panel", "panel-loan-panel",
      "panel-projects-panel", "panel-budgets-panel", "panel-reminders-panel",
      "panel-recurring-panel", "panel-report-pack-panel",
      "panel-receiving-panel", "panel-ubl-panel", "panel-payment-link-panel",
      "panel-fx-revaluation-panel", "panel-companies-panel",
    ];
    for (const panel of panels) {
      const src = sourceOf(`../features/journal/${panel}.tsx`);
      expect(src, panel).toContain("capList(");
      expect(src, panel).toContain("ListCapNote");
    }
    for (const panel of ["WorkflowPanel", "SyncPanel"]) {
      const src = sourceOf(`../features/settings/${panel}.tsx`);
      expect(src, panel).toContain("capList(");
      expect(src, panel).toContain("ListCapNote");
    }
  });
});

describe("date/month input bounds", () => {
  it("bounds are real, ordered ISO values", () => {
    expect(MIN_INPUT_DATE).toBe("1900-01-01");
    expect(MAX_INPUT_DATE).toBe("9999-12-31");
    expect(MIN_INPUT_MONTH).toBe("1900-01");
    expect(MAX_INPUT_MONTH).toBe("9999-12");
    expect(MIN_INPUT_DATE < MAX_INPUT_DATE).toBe(true);
    expect(MIN_INPUT_MONTH < MAX_INPUT_MONTH).toBe(true);
  });

  it("every native date/month input carries min and max", () => {
    const offenders: string[] = [];
    for (const [file, src] of Object.entries(tsxSources)) {
      for (const m of src.matchAll(/<input[^>]*type="(date|month)"[^>]*>/g)) {
        const tag = m[0];
        const bound = m[1] === "date" ? "INPUT_DATE" : "INPUT_MONTH";
        if (!tag.includes(`min={MIN_${bound}}`) || !tag.includes(`max={MAX_${bound}}`)) {
          offenders.push(`${file}: ${tag.slice(0, 120)}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});

describe("uncapped renders stay capped", () => {
  it("palette, document editor, suggestions and feedback render bounded", () => {
    const all = Object.values(tsxSources).join("\n");
    expect(all).not.toContain("{paletteCommands.map(");
    expect(all).not.toContain("{docLines.map((line");
    expect(all).not.toContain("{suggestions.map(");
    expect(all).not.toContain("{savedFeedback.map(");
    expect(all).toContain("paletteVisible.map(");
    expect(all).toContain("capList(docLines).visible.map(");
    expect(all).toContain("suggestions.slice(0, 8).map(");
  });
});
