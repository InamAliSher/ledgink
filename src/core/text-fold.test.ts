// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { foldText, includesFolded } from "./text-fold";
import { rankAccounts, SEED_ACCOUNTS } from "./accounts";
import { searchSku } from "./sku-search";
import { filterCommands } from "./palette";
import { suggestAccount } from "./bank-rules";
import { suggestCategory } from "./categorise";
import { dedupeBankLines, matchBankLines, type BankLine } from "./bank";
import { matchesLocalisedText } from "../i18n/catalog";

// @ts-expect-error node types are not bundled; vitest runs this in node
import { readFileSync } from "node:fs";

describe("unicode fold for search and matching", () => {
  it("folds accents, ligatures and special letters", () => {
    expect(foldText("Café ﬁle")).toBe("cafe file");
    expect(foldText("Straße")).toBe("strasse");
    expect(foldText("İstanbul")).toBe("istanbul");
    expect(foldText("Bank — Main")).toBe("bank main");
    expect(includesFolded("INV-0001", "inv0001")).toBe(true);
    expect(includesFolded("Café rent", "cafe")).toBe(true);
    expect(includesFolded("Café rent", "tea")).toBe(false);
  });

  it("folds Arabic-script variants, marks and digits, keeps Indic signs", () => {
    // Arabic keyboard ي/ك and harakat find the Urdu ی/ک spelling.
    expect(foldText("كِرَايَة")).toBe(foldText("کرایہ"));
    expect(includesFolded("دفتر کرایہ", "كرايه")).toBe(true);
    expect(foldText("۱۰۱۰ بینک")).toBe("1010 بینک");
    expect(foldText("किराया")).toBe("किराया");
  });

  it("every search surface matches folded text", () => {
    expect(rankAccounts(SEED_ACCOUNTS, "۱۰۱۰")[0]?.code).toBe("1010");
    expect(rankAccounts(
      [{ code: "6100", name: "Café supplies", role: "expense" }], "cafe")[0]?.code,
    ).toBe("6100");
    const items = [{ id: "1", sku: "ABC-123", name: "Café widget", quantity: 1, unitCostMinor: 100n }];
    expect(searchSku(items, "abc123")).toHaveLength(1);
    expect(searchSku(items, "cafe")).toHaveLength(1);
    expect(filterCommands("bank reconciliation").length).toBeGreaterThan(0);
    expect(matchesLocalisedText("ur-PK", "بينك", ["1010 بینک — مرکزی"])).toBe(true);
    expect(matchesLocalisedText("de-DE", "strasse", ["Straße 5"])).toBe(true);

    const line: BankLine = {
      id: "1", date: "2027-01-01", description: "CAFÉ RENT", amountMinor: -100n,
      matchedEntrySeq: null,
    };
    expect(suggestAccount(line, [{ id: "r", contains: "cafe", account: "5000 Rent" }]))
      .toBe("5000 Rent");
    expect(dedupeBankLines([line], [{ ...line, id: "2", description: "cafe rent" }]))
      .toEqual([]);
    const entries = [{
      seq: 1, date: "2027-01-01",
      lines: [{ account: "1010 Bank — Main", description: "Café rent", amountMinor: -100n }],
    }] as never;
    expect(matchBankLines([line], entries, "1010 Bank — Main")[0]?.matchedEntrySeq).toBe(1);
    const history = [{
      lines: [{ account: "5000 Rent", description: "Café rent", amountMinor: 1n }],
    }] as never;
    expect(suggestCategory(history, "CAFE RENT")?.matchedWords).toContain("cafe");
  });

  it("guard: search surfaces fold instead of lower-casing", () => {
    for (const file of [
      "src/core/accounts.ts", "src/core/sku-search.ts", "src/core/palette.ts",
      "src/core/bank-rules.ts", "src/core/categorise.ts", "src/core/bank.ts",
      "src/core/setup-tools.ts", "src/core/import-journal.ts", "src/core/paste.ts",
      "src/i18n/catalog.ts",
    ]) {
      const source = readFileSync(file, "utf8");
      expect(source, file).toMatch(/foldText|includesFolded/);
      expect(source, file).not.toMatch(/\.to(?:Locale)?LowerCase\(\)/);
    }
  });
});
