// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { isPlaygroundHash, isSection, sectionFromHash, sectionTitle } from "./section-titles";
describe("section titles", () => {
  it("English and Urdu", () => {
    expect(sectionTitle("bank", "en-AU")).toBe("Bank");
    expect(sectionTitle("bank", "ur-PK")).toBe("بینک");
    expect(sectionTitle("unknown", "en-AU")).toBe("unknown");
  });
  it("only exact known hashes name a section", () => {
    expect(sectionFromHash("#/bank")).toBe("bank");
    expect(sectionFromHash("#/accounts")).toBe("accounts");
    expect(sectionFromHash("#/unknown")).toBe("dashboard");
    expect(sectionFromHash("#/bank/extra")).toBe("dashboard");
    expect(sectionFromHash("#/bank?x=1")).toBe("dashboard");
    expect(sectionFromHash("#main")).toBe("dashboard");
    expect(sectionFromHash("")).toBe("dashboard");
    expect(sectionFromHash("#/playground")).toBe("dashboard");
    expect(isSection("tax")).toBe(true);
    expect(isSection("playground")).toBe(false);
    expect(isPlaygroundHash("#/playground")).toBe(true);
    expect(isPlaygroundHash("#/journal-playground")).toBe(false);
  });
});
import { quantityMilli } from "./inventory";
import { normaliseDigits, CURRENCY_EXPONENTS } from "./money";
describe("core helpers", () => {
  it("quantity and digits", () => {
    expect(quantityMilli(1.5)).toBe(1500n);
    expect(normaliseDigits("۱۲۳")).toBe("123");
    expect(CURRENCY_EXPONENTS.PKR).toBe(2);
  });
});
import { roleForCode } from "./chart-import";
import { DEFAULT_COMPANY } from "./companies";
describe("chart roles", () => {
  it("role by first digit", () => {
    expect(roleForCode("1000")).toBe("cash");
    expect(roleForCode("1500")).toBe("fixed_asset");
    expect(roleForCode("4000")).toBe("revenue");
    expect(DEFAULT_COMPANY).toBe("My books");
  });
});
import { GENESIS_HASH, sha256Hex } from "./ledger";
describe("ledger hash helpers", () => {
  it("genesis and sha", async () => {
    expect(GENESIS_HASH).toHaveLength(64);
    expect(await sha256Hex("ledgink")).toHaveLength(64);
  });
});
import { PALETTE_COMMANDS } from "./palette";
import { STORAGE_KEY } from "./storage";
describe("palette and storage keys", () => {
  it("commands exist", () => {
    expect(PALETTE_COMMANDS.length).toBeGreaterThan(10);
    expect(STORAGE_KEY).toContain("ledgink");
  });
});
import { ACCOUNT_ROLE_LABELS } from "./accounts";
import { urduLoanwords } from "../i18n/catalog";
import { ease } from "../motion/tokens";
describe("labels and tokens", () => {
  it("exist", () => {
    expect(ACCOUNT_ROLE_LABELS.cash).toBe("Cash");
    expect(urduLoanwords.bank).toBe("بینک");
    expect(ease.out).toHaveLength(4);
  });
});
import { isDue } from "./recurring";
describe("recurring due", () => {
  it("due by date", () => {
    const r = { id: "1", contact: "A", amountMinor: 100n, taxCode: "GST18", frequency: "monthly", nextDate: "2026-12-31", account: "4000 Sales" } as never;
    expect(isDue(r, "2026-12-31")).toBe(true);
    expect(isDue(r, "2026-12-30")).toBe(false);
  });
});

import screenPanels from "../features/journal/ScreenPanels.tsx?raw";
import screenPanelsMore from "../features/journal/screen-panels-more.tsx?raw";
describe("panel order", () => {
  it("settings: company before roles; tax worksheet before e-invoice panels", () => {
    expect(screenPanels.indexOf("CompanySettingsPanel")).toBeLessThan(screenPanels.indexOf("<RolesPanel"));
    expect(screenPanelsMore.indexOf("<TaxWorksheetPanel")).toBeLessThan(screenPanelsMore.indexOf("<UblPanel"));
  });
});
