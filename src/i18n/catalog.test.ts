// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { catalog, errorAnnouncement, fill, intlLocale, isCataloguedMessage, joinLocalised, localiseMessage, t } from "./catalog";
import { pluralMessages } from "./plurals";
import { messageTemplates } from "./message-templates";
import { urduMessages } from "./messages";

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
import messagesRaw from "./messages.ts?raw";
import documentsPanel from "../features/journal/panel-documents.tsx?raw";
describe("urdu banking and documents surfaces", () => {
  it("core labels translated, no bare English headings", () => {
    for (const s of ["بینک ملان", "اسٹیٹمنٹ درآمد کریں", "کوڈ کر کے پوسٹ کریں", "غیر ملا"]) expect(messagesRaw).toContain(s);
    for (const s of ["شامل کریں", "وصولی درج کریں", "کوئی ٹیکس نہیں", "دستاویزات تلاش"]) expect(messagesRaw).toContain(s);
    expect(bankPanel).not.toContain(">Import statement</button>");
    expect(documentsPanel).not.toContain(">Record receipt");
  });
});

import workQueuePanel from "../features/journal/panel-work-queue.tsx?raw";
import reportsPanel from "../features/journal/panel-reports.tsx?raw";
import reportPackPanel from "../features/journal/panel-report-pack-panel.tsx?raw";
describe("urdu home and reports surfaces", () => {
  it("core labels translated, no bare English headings", () => {
    for (const s of ["کام کی قطار", "نقدی کی حرکت", "حالیہ سرگرمی", "جائزے کے لیے تیار"]) expect(messagesRaw).toContain(s);
    for (const s of ["مدت بندش چیک لسٹ", "آمدنی", "اخراجات", "پرانے قابلِ ادائیگی", "ٹیکس خلاصہ"]) expect(messagesRaw).toContain(s);
    for (const s of ["رپورٹ پیک", "پیک دیکھیں", "پرنٹ / PDF محفوظ کریں"]) expect(messagesRaw).toContain(s);
    expect(messagesRaw).toContain("نقد بہاؤ پیش گوئی");
    expect(workQueuePanel).not.toContain(">Cash movement</h2>");
    expect(reportsPanel).not.toContain(">Period close checklist</h2>");
    expect(reportPackPanel).not.toContain(">Preview pack</button>");
  });
});

import syncPanel from "../features/settings/SyncPanel.tsx?raw";
import workflowPanel from "../features/settings/WorkflowPanel.tsx?raw";
import setupToolsPanel from "../features/settings/SetupToolsPanel.tsx?raw";
describe("urdu settings surface", () => {
  it("core labels translated, no bare English headings", () => {
    for (const s of ["خفیہ سنک فائل", "خفیہ کھاتے برآمد کریں", "ریلے پر بھیجیں"]) expect(messagesRaw).toContain(s);
    for (const s of ["منظوریاں اور دستاویز ان باکس", "منظوری کے لیے قطار", "درج شدہ نشان لگائیں"]) expect(messagesRaw).toContain(s);
    for (const s of ["سیٹ اپ وزرڈ اور ٹولز", "رائے محفوظ کریں"]) expect(messagesRaw).toContain(s);
    expect(messagesRaw).toContain("مقامی کردار");
    expect(messagesRaw).toContain("کمپنی شامل کریں");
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
    for (const s of ["انوینٹری", "آئٹم شامل کریں", "کم اسٹاک", "ایڈجسٹمنٹ تاریخ"]) expect(messagesRaw).toContain(s);
    for (const s of ["پے رول درآمد", "تنخواہ کی مدت", "پے رول جرنل پوسٹ کریں"]) expect(messagesRaw).toContain(s);
    for (const s of ["مقررہ اثاثے", "اثاثہ شامل کریں", "فرسودگی پوسٹ کریں", "بک ویلیو"]) expect(messagesRaw).toContain(s);
    for (const s of ["قابلِ ٹیکس فروخت", "تمام تاریخیں"]) expect(messagesRaw).toContain(s);
    expect(messagesRaw).toContain("FBR سیلز ٹیکس خلاصہ");
    for (const s of ["رابطہ شامل کریں", "رابطے تلاش کریں", "اکاؤنٹ شامل کریں", "گاہک"]) expect(messagesRaw).toContain(s);
    expect(inventoryPanel).not.toContain(">Add item");
    expect(payrollPanel).not.toContain(">Post payroll journal</button>");
    expect(assetsPanel).not.toContain(">Add asset");
    expect(taxPanel).not.toContain(">All dates</button>");
    expect(contactsPanel).not.toContain(">Add contact</button>");
  });
});

import { makeL } from "./catalog";
describe("urdu catalog coverage", () => {
  it("makeL resolves catalog, falls back to source, no inline pairs needed", () => {
    expect(makeL("ur-PK")("Settings")).toBe(urduMessages["Settings"]);
    expect(makeL("en-AU")("Settings")).toBe("Settings");
    expect(makeL("ur-PK")("Untranslated string")).toBe("Untranslated string");
    expect(Object.keys(urduMessages).length).toBeGreaterThan(350);
  });
  it("bidi audit: no letter-spacing hazards or control characters in catalog", () => {
    for (const [en, ur] of Object.entries(urduMessages)) {
      expect(ur, en).not.toMatch(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/);
      expect(ur.trim(), en).toBeTruthy();
    }
  });
});

// @ts-expect-error node types are not bundled; vitest runs this in node
import { readdirSync, readFileSync } from "node:fs";
describe("urdu catalog completeness", () => {
  it("every L() literal in src has an Urdu catalog entry", () => {
    const missing: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(path);
        else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith(".test.ts")
          && !path.startsWith("src/i18n/")) {
          const source = readFileSync(path, "utf8");
          for (const match of source.matchAll(/\bL\("((?:[^"\\]|\\.)*)"\)/g)) {
            const key = JSON.parse(`"${match[1]}"`) as string;
            if (!(key in urduMessages)) missing.push(`${path}: ${key}`);
          }
        }
      }
    };
    walk("src");
    expect(missing).toEqual([]);
    expect(Object.keys(urduMessages).length).toBeGreaterThan(600);
  });
});

import arAE from "./dict/ar-AE";
import hiIN from "./dict/hi-IN";
import idID from "./dict/id-ID";
import msMY from "./dict/ms-MY";
import esES from "./dict/es-ES";
import frFR from "./dict/fr-FR";
import deDE from "./dict/de-DE";
import ptBR from "./dict/pt-BR";
const dictionaries: Record<string, Record<string, string>> = {
  "ar-AE": arAE, "hi-IN": hiIN, "id-ID": idID, "ms-MY": msMY,
  "es-ES": esES, "fr-FR": frFR, "de-DE": deDE, "pt-BR": ptBR,
};
describe("dictionary coverage", () => {
  it("every locale covers every interface string, no orphan keys", async () => {
    const literals = new Set<string>();
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(path);
        else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith(".test.ts")
          && !path.startsWith("src/i18n/")) {
          const source = readFileSync(path, "utf8");
          for (const match of source.matchAll(/\bL\("((?:[^"\\]|\\.)*)"\)/g)) {
            literals.add(JSON.parse(`"${match[1]}"`) as string);
          }
          for (const match of source.matchAll(/\bmakeL\(locale\)\("((?:[^"\\]|\\.)*)"\)/g)) {
            literals.add(JSON.parse(`"${match[1]}"`) as string);
          }
        }
      }
    };
    walk("src");
    // Shell strings that resolve dynamically by English source:
    // catalog values behind t(), panel headings behind panelTitle(),
    // and command palette labels/hints.
    for (const value of Object.values(catalog["en-AU"])) literals.add(value);
    for (const heading of Object.keys(panelHeadings)) literals.add(heading);
    // Announcements and core errors resolve through localiseMessage().
    for (const template of messageTemplates) literals.add(template);
    // BYO-AI proposal reasons resolve dynamically through L().
    for (const reason of ["word rent", "payroll word", "default, review required"]) literals.add(reason);
    // Peppol readiness labels/hints are core label lists rendered
    // through L(c.label) / L(c.hint), so they are dictionary keys too.
    const peppol = readFileSync("src/core/peppol.ts", "utf8");
    for (const match of peppol.matchAll(/(?:label|hint): "((?:[^"\\]|\\.)*)"/g)) {
      literals.add(JSON.parse(`"${match[1]}"`) as string);
    }
    // Country tax-pack/tax-number labels resolve through
    // localiseTaxPackLabel/localiseTaxNumberLabel by English source.
    const { COUNTRY_META } = await import("../core/company-profile");
    for (const meta of COUNTRY_META) {
      literals.add(meta.taxPackLabel);
      literals.add(meta.taxNumberLabel);
    }
    // Leave types render through L(t) / L(b.type) from the panel's
    // option list, and payroll contribution/tax terms through
    // L(terms.*) / L(payrollTerms(...).contribution) from core.
    const leavePanel = readFileSync("src/features/journal/panel-leave-panel.tsx", "utf8");
    expect(leavePanel).toContain('["Annual", "Personal", "Sick", "Long service"]');
    for (const type of ["Annual", "Personal", "Sick", "Long service"]) literals.add(type);
    const payroll = readFileSync("src/core/payroll.ts", "utf8");
    for (const match of payroll.matchAll(/(?:contribution|tax): "((?:[^"\\]|\\.)*)"/g)) {
      literals.add(JSON.parse(`"${match[1]}"`) as string);
    }
    const palette = readFileSync("src/core/palette.ts", "utf8");
    for (const match of palette.matchAll(/(?:label|hint): "((?:[^"\\]|\\.)*)"/g)) {
      literals.add(JSON.parse(`"${match[1]}"`) as string);
    }
    // Section titles resolve through dictionaries by English title;
    // the Urdu title map in the same file is not a dictionary key.
    const titles = readFileSync("src/core/section-titles.ts", "utf8");
    for (const match of titles.matchAll(/: "((?:[^"\\]|\\.)*)"/g)) {
      const title = JSON.parse(`"${match[1]}"`) as string;
      if (!/[\u0600-\u06ff]/.test(title)) literals.add(title);
    }
    // Help-dialog action descriptors render through L(v) from the
    // key/action pair list, so they are dictionary keys too.
    const help = readFileSync("src/features/journal/panel-help-dialog.tsx", "utf8");
    for (const match of help.matchAll(/, "((?:[^"\\]|\\.)*)"\]/g)) {
      literals.add(JSON.parse(`"${match[1]}"`) as string);
    }
    expect(Object.keys(dictionaries).sort()).toEqual(
      ["ar-AE", "de-DE", "es-ES", "fr-FR", "hi-IN", "id-ID", "ms-MY", "pt-BR"]);
    for (const [code, strings] of Object.entries(dictionaries)) {
      expect(Object.keys(strings).length, code).toBeGreaterThanOrEqual(1000);
      // Exact parity with the Urdu catalog: a string added for one
      // language must land in every language in the same leg, and
      // a stale key removed from Urdu must leave every dictionary.
      expect(Object.keys(strings).sort(), `${code} parity with ur-PK`)
        .toEqual(Object.keys(urduMessages).sort());
      for (const literal of literals) {
        expect(literal in strings, `${code} missing: ${literal}`).toBe(true);
      }
      for (const [key, value] of Object.entries(strings)) {
        expect(literals.has(key), `${code} orphan: ${key}`).toBe(true);
        expect(value.trim(), `${code}: ${key}`).toBeTruthy();
        const holes = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
        expect(holes(value), `${code} placeholders: ${key}`).toEqual(holes(key));
      }
    }
  });
});

describe("no Urdu-or-English string ternaries", () => {
  it("no source file chooses display text by ur/rtl/locale ternary", () => {
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(path);
        else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith(".test.ts")
          && path !== "src/i18n/catalog.ts"
          // money.ts picks an Intl locale tag, not display text.
          && path !== "src/core/money.ts") {
          const source = readFileSync(path, "utf8");
          // Genuine locale logic is allowed (toggle target, font
          // loading, column direction rtl ? -1 : 1); choosing display
          // text by Urdu-or-English is not.
          if (/\b(?:ur|rtl) \?\s*["`]|!ur \?|locale === "ur-PK" \?\s*["`]/.test(source)) {
            offenders.push(path);
          }
        }
      }
    };
    walk("src");
    expect(offenders).toEqual([]);
  });
});

describe("localised announcements and core errors", () => {
  it("every message template has an Urdu entry", () => {
    for (const template of messageTemplates) {
      expect(urduMessages[template]?.trim(), template).toBeTruthy();
    }
  });
  it("resolves exact and templated messages, passes names through", () => {
    expect(localiseMessage("ur-PK", "Journal is unbalanced")).toBe(urduMessages["Journal is unbalanced"]);
    // Embedded ISO dates and quantities format for the locale at
    // render, so stored English activity/announcement text never
    // shows a raw ISO date or decimal point in a comma locale.
    expect(localiseMessage("ur-PK", "Period locked to 2026-12-31"))
      .toBe(urduMessages["Period locked to {value}"]!.replace("{value}",
        new Intl.DateTimeFormat(intlLocale("ur-PK"), {
          day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
        }).format(new Date(Date.UTC(2026, 11, 31)))));
    expect(localiseMessage("en-AU", "Period locked to 2026-12-31"))
      .toBe("Period locked to 31 Dec 2026");
    // Early years: Date.UTC(99, ...) would render 1999.
    expect(localiseMessage("en-AU", "Period locked to 0099-01-15"))
      .toBe("Period locked to 15 Jan 99");
    expect(localiseMessage("de-DE", "Aisha Annual: 7.5 hours remaining"))
      .toContain("7,5");
    expect(localiseMessage("de-DE", "FX revaluation @ 0.0066, entry #3"))
      .toContain("0,0066");
    expect(localiseMessage("de-DE", "Stock +5.5 SKU-1, entry #3"))
      .toContain("+5,5");
    // Identifiers stay raw: tax-pack versions are not quantities.
    expect(localiseMessage("de-DE", "GST18 tax AU 2026.1")).toContain("2026.1");
    // Paste compound errors localise label and core error together.
    expect(localiseMessage("ur-PK",
      "Debit: Too precise for PKR (2 decimal places). Nothing was rounded."))
      .toContain(urduMessages["Debit"]!);
    expect(localiseMessage("ur-PK",
      "Debit: Too precise for PKR (2 decimal places). Nothing was rounded."))
      .not.toContain("Too precise");
    expect(localiseMessage("ur-PK", "Unknown tax code: GST99"))
      .toContain("GST99");
    expect(localiseMessage("ur-PK", "Unknown tax code: GST99"))
      .not.toContain("Unknown tax code");
    expect(localiseMessage("ur-PK", "Acme Traders")).toBe("Acme Traders");
    expect(localiseMessage("en-AU", "Journal is unbalanced")).toBe("Journal is unbalanced");
    // Compound refusals localise part by part, never as English whole.
    expect(localiseMessage("ur-PK", "Posting failed: Journal is unbalanced; Amount is zero"))
      .toBe(`${urduMessages["Posting failed: {value}"]!.replace("{value}",
        joinLocalised("ur-PK", [urduMessages["Journal is unbalanced"]!, urduMessages["Amount is zero"]!]))}`);
    expect(localiseMessage("ur-PK", "Row 2: unreadable amount; Row 3: missing account"))
      .toContain(urduMessages["Row {value}: unreadable amount"]!.replace("{value}", "2"));
  });
  it("every thrown, validation and announcement message is catalogued", () => {
    // Display text thrown or announced in English must resolve
    // through localiseMessage(), so its normalised form (template
    // holes as {value}/{value1}...) must be a message template.
    const templates = new Set(messageTemplates);
    // Internal control-flow signal, caught in idb.ts, never displayed.
    // Plural ids are keys into pluralMessages (guarded there for
    // every locale/category), and "{value1}. {value2}" composes two
    // already-localised parts (plural announcement + joined errors).
    const internal = new Set(["entries unchanged", "", "draft", "posted",
      "{value1}. {value2}", ...Object.keys(pluralMessages)]);
    const normalise = (raw: string) => {
      const parts = raw.split(/\$\{(?:[^{}]|\{[^{}]*\})*\}/);
      const joined = parts.map((part, i) => (i === 0 ? part
        : `${parts.length === 2 ? "{value}" : `{value${i}}`}${part}`)).join("");
      // Adjacent holes (stock sign + delta) are one displayed value;
      // merge them and renumber the rest.
      let merged = joined;
      while (/\{value\d+\}\{value\d+\}/.test(merged)) {
        merged = merged.replace(/\{value\d+\}\{value\d+\}/, "{value0}");
      }
      let n = 0;
      return merged.replace(/\{value\d+\}/g, () => `{value${++n}}`);
    };
    const offenders: string[] = [];
    const check = (path: string, raw: string) => {
      const text = normalise(raw.replace(/\\"/g, "\""));
      // Proper-noun announcements (country · tax pack · currency)
      // carry no translatable copy.
      if (internal.has(text) || text === "{value1} · {value2} · {value3}") return;
      if (!templates.has(text)) offenders.push(`${path}: ${text}`);
    };
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(path);
        else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith(".test.ts")
          && !path.startsWith("src/i18n/")) {
          const source = readFileSync(path, "utf8");
          for (const match of source.matchAll(
            /(?:throw new Error\(|\.push\(|error: |message: )("(?:[^"\\]|\\.)*"|`[^`]*`)/g)) {
            check(path, match[1]!.slice(1, -1));
          }
          // Announcements and the non-announce status surfaces
          // (sync status, receipt/leave notes, barcode scan note,
          // hash-chain result, feedback status, per-line errors):
          // every literal inside the call, including ternary
          // branches, must be catalogued. setCopied stores a
          // document number, not display text, and stays excluded.
          for (const match of source.matchAll(
            /set(?:Announce|Status|Note|ScanNote|ChainResult|FeedbackStatus|CaptureStatus|FileNote|Errors)\(/g)) {
            let depth = 1; let i = match.index + match[0].length;
            const start = i;
            while (i < source.length && depth > 0) {
              if (source[i] === "(") depth++;
              else if (source[i] === ")") depth--;
              i++;
            }
            const call = source.slice(start, i - 1);
            if (/^\s*(?:L\(|fill\(L\()/.test(call)) continue;
            // Literals already routed through L()/fill(L()) inside
            // the call are catalog keys, not bare display text.
            const bare = call.replace(/\bL\(("(?:[^"\\]|\\.)*")\)/g, "L()");
            for (const literal of bare.matchAll(/("(?:[^"\\]|\\.)*"|`[^`]*`)/g)) {
              const text = literal[1]!.slice(1, -1);
              if (text === "; ") continue;
              check(path, text);
            }
          }
        }
      }
    };
    walk("src");
    expect(offenders).toEqual([]);
  });
  it("every non-literal throw resolves to catalogued or internal text", () => {
    // The literal guard above cannot see throw new Error(CONST),
    // throw new Error() or rethrows. A named constant must hold a
    // catalogued message (it is announced through localiseMessage);
    // empty errors and rethrows are internal control flow whose
    // callers substitute a catalogued message, pinned by count so
    // a new silent throw fails here first.
    const templates = new Set(messageTemplates);
    const offenders: string[] = [];
    let empty = 0; let rethrows = 0; let constants = 0;
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(path);
        else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith(".test.ts")
          && !path.startsWith("src/i18n/")) {
          const source = readFileSync(path, "utf8");
          for (const match of source.matchAll(/throw new Error\(([A-Z][A-Z0-9_]*)\)/g)) {
            constants++;
            const name = match[1]!;
            const decl = new RegExp(`const ${name} = "((?:[^"\\\\]|\\\\.)*)"`).exec(source);
            if (!decl) offenders.push(`${path}: ${name} not a local string constant`);
            else if (!templates.has(decl[1]!) && !(decl[1]! in urduMessages)) {
              offenders.push(`${path}: ${name} = ${decl[1]}`);
            }
          }
          empty += (source.match(/throw new Error\(\)/g) ?? []).length;
          for (const match of source.matchAll(/throw (?!new Error)[A-Za-z_$][\w$]*;/g)) {
            rethrows++;
            if (!/throw err;/.test(match[0])) offenders.push(`${path}: ${match[0]}`);
          }
          // Joined problem lists: each part is catalogued by the
          // literal guard; only the ledger join may throw a variable.
          for (const match of source.matchAll(/throw new Error\((?![\s"`A-Z])[\s\S]*?\)/g)) {
            if (match[0] === "throw new Error()" || match[0].includes("problems.join")) continue;
            // Ternary throws: every branch literal must be catalogued.
            const branches = [...match[0].matchAll(/("(?:[^"\\]|\\.)*"|`[^`]*`)/g)]
              .map((b) => b[1]!.slice(1, -1).replace(/\$\{[^}]*\}/g, "{value}"));
            if (!branches.length || branches.some((b) => !templates.has(b) && !(b in urduMessages))) {
              offenders.push(`${path}: ${match[0].slice(0, 60)}`);
            }
          }
        }
      }
    };
    walk("src");
    expect(constants).toBeGreaterThan(0);
    expect(empty).toBe(2);
    expect(rethrows).toBe(1);
    expect(offenders).toEqual([]);
  });
});

describe("localised confirm dialogs", () => {
  it("every window.confirm resolves through L()", () => {
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(path);
        else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith(".test.ts")) {
          const source = readFileSync(path, "utf8");
          for (const match of source.matchAll(/window\.confirm\((.{0,12})/g)) {
            if (!/^(?:L\(|fill\(L\()/.test(match[1]!)) offenders.push(`${path}: ${match[1]}`);
          }
        }
      }
    };
    walk("src");
    expect(offenders).toEqual([]);
  });
});

describe("generated surfaces and locale formatting", () => {
  it("no locale-less number/date/time formatting or hardcoded html language", () => {
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(path);
        else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith(".test.ts")
          && !path.startsWith("src/i18n/dict/")) {
          const source = readFileSync(path, "utf8");
          if (/\.toLocale(?:String|DateString|TimeString)\(\s*\)/.test(source)) offenders.push(`${path}: bare toLocale`);
          if (/formatMoney\([^;\n]*,\s*(?:currency|"[A-Z]{3}")\s*\)/.test(source)) {
            offenders.push(`${path}: formatMoney without locale`);
          }
          if (/<html lang=\\?"en\\?"/.test(source)) offenders.push(`${path}: hardcoded html lang`);
        }
      }
    };
    walk("src");
    expect(offenders).toEqual([]);
  });
});

describe("hardcoded display text", () => {
  it("aria-label and title never carry a bare English template or string", () => {
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(path);
        else if (entry.name.endsWith(".tsx") && !entry.name.endsWith(".test.ts")) {
          const source = readFileSync(path, "utf8");
          // Display text belongs in the catalog: aria-label/title must
          // resolve through L()/fill(L()), never a literal template.
          if (/(?:aria-label|title)=\{`[A-Za-z]/.test(source)) offenders.push(`${path}: template label`);
          if (/(?:aria-label|title)="[A-Za-z]/.test(source)) offenders.push(`${path}: literal label`);
          if (/title=\{[^}]*\?\s*(?:undefined\s*:\s*)?"[A-Z]/.test(source)) offenders.push(`${path}: literal title`);
        }
      }
    };
    walk("src");
    expect(offenders).toEqual([]);
  });

  it("JSX text never carries bare English display copy", () => {
    const offenders: string[] = [];
    // Keyboard shortcuts are key names, not display copy.
    const allowed = new Set(["Ctrl K", "Alt+Enter", "Alt+T", "Ledgink", "Promise"]);
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(path);
        else if (entry.name.endsWith(".tsx") && !entry.name.endsWith(".test.ts")) {
          const source = readFileSync(path, "utf8");
          for (const match of source.matchAll(/>([^<>{}]+)</g)) {
            const text = match[1]!.trim().replace(/\s+/g, " ");
            // Code between angle brackets carries operators or member
            // access; display copy is words, spaces and punctuation.
            if (/[A-Za-z]{2,}/.test(text) && !/[=!&|();?:]/.test(text)
              && !allowed.has(text)) {
              offenders.push(`${path}: ${text}`);
            }
          }
        }
      }
    };
    walk("src");
    expect(offenders).toEqual([]);
  });
});

describe("localised placeholders and activity log", () => {
  it("placeholder never carries bare English, numeric/date/URL formats aside", () => {
    const offenders: string[] = [];
    // Named format-only placeholders: month, money amount, URL.
    const allowed = new Set(["2026-12", "0.00", "https://…", "https://books.example"]);
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(path);
        else if (entry.name.endsWith(".tsx") && !entry.name.endsWith(".test.ts")) {
          const source = readFileSync(path, "utf8");
          for (const match of source.matchAll(/placeholder=(?:"([^"]*)"|'([^']*)'|\{`([^`]*)`\}|\{"((?:[^"\\]|\\.)*)"\})/g)) {
            const text = match[1] ?? match[2] ?? match[3] ?? match[4] ?? "";
            if (!allowed.has(text)) offenders.push(`${path}: ${text}`);
          }
        }
      }
    };
    walk("src");
    expect(offenders).toEqual([]);
  });

  it("every record() activity literal is catalogued and renders localised", () => {
    const templates = new Set(messageTemplates);
    const offenders: string[] = [];
    const normalise = (raw: string) => {
      // Nested template holes (stock sign ternary) count as one value.
      const parts: string[] = [];
      let depth = 0; let current = "";
      for (let i = 0; i < raw.length; i++) {
        if (raw.startsWith("${", i)) {
          if (depth === 0) { parts.push(current); current = ""; }
          depth++; i++;
        } else if (raw[i] === "}" && depth > 0) depth--;
        else if (depth === 0) current += raw[i];
      }
      parts.push(current);
      const joined = parts.map((part, i) => (i === 0 ? part
        : `${parts.length === 2 ? "{value}" : `{value${i}}`}${part}`)).join("");
      // Adjacent holes (stock sign + delta) are one displayed value;
      // merge them and renumber the rest.
      let merged = joined;
      while (/\{value\d+\}\{value\d+\}/.test(merged)) {
        merged = merged.replace(/\{value\d+\}\{value\d+\}/, "{value0}");
      }
      let n = 0;
      return merged.replace(/\{value\d+\}/g, () => `{value${++n}}`);
    };
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(path);
        else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith(".test.ts")
          && !path.startsWith("src/i18n/")) {
          const source = readFileSync(path, "utf8");
          for (const match of source.matchAll(/\brecord\(\s*("(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)/g)) {
            const text = normalise(match[1]!.slice(1, -1).replace(/\\"/g, '"'));
            if (!templates.has(text)) offenders.push(`${path}: ${text}`);
          }
          // Activity text renders through localiseMessage, never raw.
          if (/\{a\.text\}/.test(source)) offenders.push(`${path}: raw activity text`);
        }
      }
    };
    walk("src");
    expect(offenders).toEqual([]);
    expect(localiseMessage("ur-PK", "Stock +5 SKU-1, entry #3"))
      .toBe(urduMessages["Stock {value1} {value2}, entry #{value3}"]!
        .replace("{value1}", "+5").replace("{value2}", "SKU-1").replace("{value3}", "3"));
  });
});

describe("mixed JSX, ternary display text and core label lists", () => {
  it("no JSX text sits beside an expression in English", () => {
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(path);
        else if (entry.name.endsWith(".tsx") && !entry.name.endsWith(".test.ts")) {
          const source = readFileSync(path, "utf8");
          for (const line of source.split("\n")) {
            // Display copy belongs in one catalog template: English
            // words directly before/after a JSX expression, or a
            // ternary choosing between two English display strings,
            // bypass every dictionary. Announcements routed through
            // localiseMessage (setAnnounce/setNote/setChainResult)
            // and class names are not display literals here.
            if (/set(?:Announce|Note|ChainResult)\(/.test(line)) continue;
            // JSX-anchored patterns only, so code lines never match:
            // English text before an expression, English text after
            // one, a bare lowercase label before {" "}, or a ternary
            // choosing between two English display strings.
            if (/>[A-Z][A-Za-z ]{2,}[:.]? \{/.test(line)
              || /\} [a-z][a-z ]{2,}</.test(line)
              || />[a-z]{2,}\{" "\}</.test(line)
              // Lowercase fragments beside an expression ("margin {x}%"
              // in the price list, "accrued {x}h · taken {y}h" and
              // "{x}h remaining" in leave balances) slipped past the
              // capital-anchored patterns above.
              || />[a-z]{2,} \{/.test(line)
              || /\}[a-z] [a-z]{2,}</.test(line)
              // Option labels and panel headings must resolve through
              // the catalog, never a raw variable or interpolated title
              // ("label: t" leave types, panelTitle(`${term} …`)).
              || /label: t \}\)/.test(line)
              || /panelTitle\(`/.test(line)
              || />\{[^}]*\? *"[A-Z][^"]*" *: *"[A-Z][^"]*"\}</.test(line)
              || />\{[^}]*\? *`[^`]*[A-Za-z]{2,}[^`]*` *: *`[^`]*[A-Za-z]{2,}[^`]*`\}</.test(line)) {
              offenders.push(`${path}: ${line.trim().slice(0, 120)}`);
            }
          }
        }
      }
    };
    walk("src");
    expect(offenders).toEqual([]);
  });

  it("core label lists render through the catalog, skeleton label is explicit", () => {
    const peppolPanel = readFileSync("src/features/journal/panel-peppol-panel.tsx", "utf8");
    expect(peppolPanel).toContain("{L(c.label)}");
    expect(peppolPanel).toContain("{L(c.hint)}");
    const skeleton = readFileSync("src/ui/Skeleton.tsx", "utf8");
    expect(skeleton).not.toContain('label = "Loading');
    const journal = readFileSync("src/features/journal/JournalScreen.tsx", "utf8");
    expect(journal).not.toContain("<Skeleton />");
    expect(journal).toContain('L("Loading…")');
    // Payroll/super terms are catalogued labels, never raw core text.
    const superPanel = readFileSync("src/features/journal/panel-super-panel.tsx", "utf8");
    expect(superPanel).toContain("L(payrollTerms(country).contribution)");
    const payrollPanel = readFileSync("src/features/journal/panel-payroll-panel.tsx", "utf8");
    expect(payrollPanel).toContain("{L(terms.tax)}");
    expect(payrollPanel).toContain("{L(terms.contribution)}");
    const leavePanel = readFileSync("src/features/journal/panel-leave-panel.tsx", "utf8");
    expect(leavePanel).toContain("label: L(t)");
    expect(leavePanel).toContain("{L(b.type)}");
  });
});

describe("generated journal descriptions", () => {
  it("every core/feature description literal is catalogued", () => {
    const templates = new Set(messageTemplates);
    const offenders: string[] = [];
    const normalise = (raw: string) => {
      const parts: string[] = [];
      let depth = 0; let current = "";
      for (let i = 0; i < raw.length; i++) {
        if (raw.startsWith("${", i)) {
          if (depth === 0) { parts.push(current); current = ""; }
          depth++; i++;
        } else if (raw[i] === "}" && depth > 0) depth--;
        else if (depth === 0) current += raw[i];
      }
      parts.push(current);
      return parts.map((part, i) => (i === 0 ? part
        : `${parts.length === 2 ? "{value}" : `{value${i}}`}${part}`)).join("");
    };
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(path);
        else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith(".test.ts")
          && !path.startsWith("src/i18n/")) {
          const source = readFileSync(path, "utf8");
          for (const match of source.matchAll(/\bdescription:\s*("(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)/g)) {
            const text = normalise(match[1]!.slice(1, -1).replace(/\\"/g, '"'));
            // Pure name/number joins carry no English display text.
            if (!/[A-Za-z]{2,}/.test(text.replace(/\{value\d*\}/g, ""))) continue;
            // Tax component input/output and FX gain/loss choose the
            // word inside the hole; both wordings are catalogued.
            const variants = text.includes("{value} payable") || text.includes("{value} expense")
              ? [text]
              : [text,
                "{value1} input on {value2} ({value3} pack {value4})",
                "{value1} output on {value2} ({value3} pack {value4})",
                "Reversal of #{value}", "Reversal of #{value1}: {value2}",
                text.replace("FX {value1} {value2}", "FX gain {value}"),
                text.replace("FX {value1} {value2}", "FX loss {value}")];
            if (!variants.some((v) => templates.has(v))
              && !templates.has(text.replace(/\{value\d+\}/g, "{value}"))) {
              offenders.push(`${path}: ${text}`);
            }
          }
          // Description render sites resolve, never raw stored text.
          if (path.endsWith(".tsx") && /\{(?:row|e\.lines\[0\]\?)\.description\}/.test(source)
            && !path.endsWith("panel-posted-entries.tsx")) {
            offenders.push(`${path}: raw description render`);
          }
        }
      }
    };
    walk("src");
    expect(offenders).toEqual([]);
  });

  it("generated descriptions localise, user-typed pass through", () => {
    expect(localiseMessage("ur-PK", "Payment INV-0001 Acme Design Co"))
      .toBe(urduMessages["Payment {value1} {value2}"]!
        .replace("{value1}", "INV-0001").replace("{value2}", "Acme Design Co"));
    expect(localiseMessage("ur-PK", "Owner capital introduced"))
      .toBe(urduMessages["Owner capital introduced"]);
    expect(localiseMessage("ur-PK", "Year-end close"))
      .toBe(urduMessages["Year-end close"]);
    expect(localiseMessage("ur-PK", "My own note about Acme"))
      .toBe("My own note about Acme");
    expect(localiseMessage("en-AU", "Payment INV-0001 Acme"))
      .toBe("Payment INV-0001 Acme");
  });

  it("seed account labels display-localise, renames pass through", async () => {
    const { localiseAccountLabel } = await import("./catalog");
    expect(localiseAccountLabel("ur-PK", "1010 Bank — Main"))
      .toBe(`1010 ${urduMessages["Bank — Main"]}`);
    expect(localiseAccountLabel("ur-PK", "1010 Operating bank"))
      .toBe("1010 Operating bank");
    expect(localiseAccountLabel("en-AU", "1010 Bank — Main"))
      .toBe("1010 Bank — Main");
  });

  it("cash chart bars sit in a plot area above separate labels", () => {
    const source = readFileSync("src/features/journal/panel-work-queue.tsx", "utf8");
    expect(source).toContain("data-cash-plot");
    expect(source).toContain("data-cash-zero-line");
    expect(source).toContain('"bottom-1/2 rounded-t"');
    expect(source).toContain('"top-1/2 rounded-b"');
    expect(source).not.toContain("translateY(-50%)");
    expect(source).not.toContain("translateY(50%)");
  });
});

describe("country labels, localised search and name sorting", () => {
  it("country names localise via Intl.DisplayNames, labels via catalog", async () => {
    const { localiseCountryName, localiseTaxPackLabel, localiseTaxNumberLabel,
      compareDisplayNames, matchesLocalisedText } = await import("./catalog");
    const { COUNTRY_META } = await import("../core/company-profile");
    expect(localiseCountryName("en-AU", "AU", "Australia")).toBe("Australia");
    expect(localiseCountryName("de-DE", "AU", "Australia")).toBe("Australien");
    expect(localiseCountryName("ur-PK", "PK", "Pakistan")).toBe("پاکستان");
    expect(localiseCountryName("en-AU", "XX", "Fallback")).toBe("Fallback");
    for (const meta of COUNTRY_META) {
      expect(urduMessages[meta.taxPackLabel]?.trim(), meta.taxPackLabel).toBeTruthy();
      expect(urduMessages[meta.taxNumberLabel]?.trim(), meta.taxNumberLabel).toBeTruthy();
    }
    expect(localiseTaxPackLabel("ur-PK", "PK sales tax")).toBe(urduMessages["PK sales tax"]);
    expect(localiseTaxNumberLabel("ur-PK", "VAT number")).toBe(urduMessages["VAT number"]);
    expect(localiseTaxNumberLabel("ur-PK", "ABN")).toBe("ABN");
    // Search matches the localised display text and the stored source.
    expect(matchesLocalisedText("ur-PK", "بینک", ["1010 Bank — Main", "1010 بینک — مرکزی"])).toBe(true);
    expect(matchesLocalisedText("ur-PK", "bank", ["1010 Bank — Main", "1010 بینک — مرکزی"])).toBe(true);
    expect(matchesLocalisedText("ur-PK", "rent", ["1010 Bank — Main"])).toBe(false);
    expect(matchesLocalisedText("de-DE", "", ["anything"])).toBe(true);
    // Collator: accents fold, numbers sort naturally.
    const de = compareDisplayNames("de-DE");
    expect(["Zebra", "Äpfel", "Birne"].sort(de)).toEqual(["Äpfel", "Birne", "Zebra"]);
    expect(["1010 Bank", "900 Cash", "10000 Equity"].sort(de))
      .toEqual(["900 Cash", "1010 Bank", "10000 Equity"]);
  });

  it("country labels never render raw in the shell or settings", () => {
    const header = readFileSync("src/features/journal/panel-journal-header.tsx", "utf8");
    expect(header).toContain("localiseCountryName(locale, country");
    expect(header).toContain("localiseTaxPackLabel(locale,");
    expect(header).not.toContain("{countryMeta(country).name}");
    const settings = readFileSync("src/features/journal/panel-company-settings.tsx", "utf8");
    expect(settings).toContain("localiseTaxNumberLabel(locale, meta.taxNumberLabel)");
    expect(settings).toContain("compareDisplayNames(locale)");
    expect(settings).not.toContain("label: `${c.name}");
    const tail = readFileSync("src/features/journal/screen-panels-tail.tsx", "utf8");
    expect(tail).not.toContain("country: pack.country");
  });
});

describe("interpolated counts, backdate warning and unit suffixes", () => {
  it("no interpolated two-argument L() or bare unit suffix in display code", () => {
    const files = readdirSync("src", { recursive: true }) as string[];
    for (const file of files.filter((f) => /\.(ts|tsx)$/.test(f) && !f.startsWith("i18n"))) {
      const source = readFileSync(`src/${file}`, "utf8");
      // Interpolated English/Urdu pairs bypass the eight dictionaries;
      // counts must go through fill(L(template)) like every other string.
      expect(source, file).not.toMatch(/\bL\(`/);
      expect(source, file).not.toMatch(/\}\s*KB</);
    }
    const notices = readFileSync("src/features/journal/panel-journal-notices.tsx", "utf8");
    expect(notices).toContain('fill(L("Backdated: latest posted entry is {latest}');
    expect(notices).toContain('formatUnit(storageKb, "kilobyte", locale)');
    expect(notices).toContain('formatUnit(Math.max(1, Math.round(a.size / 1024)), "kilobyte", locale)');
    expect(notices).not.toContain("backdateWarning(entries");
    const sync = readFileSync("src/features/settings/SyncPanel.tsx", "utf8");
    expect(sync).toContain('pluralText(locale, outbox.length, "outboxBuilt")');
    expect(sync).toContain('pluralText(locale, accepted.length, "commandsAccepted")');
    // The core-generated backdate string is catalogued as a template too.
    expect(messageTemplates).toContain(
      "Backdated: latest posted entry is {value1}, this journal is {value2}");
    expect(localiseMessage("ur-PK",
      "Backdated: latest posted entry is 2026-12-23, this journal is 2026-12-01"))
      .not.toContain("2026-12-23");
    expect(localiseMessage("ur-PK",
      "Backdated: latest posted entry is 2026-12-23, this journal is 2026-12-01"))
      .not.toContain("Backdated");
  });
});

describe("timesheet handler localisation", () => {
  it("announces through the catalog, never raw English", () => {
    const tail = readFileSync("src/features/journal/screen-panels-tail.tsx", "utf8");
    const handler = tail.slice(tail.indexOf("<TimesheetPanel"), tail.indexOf('section === "assets"'));
    expect(handler).toContain('L("Timesheet needs contact and rows")');
    expect(handler).toContain('fill(L("Skipped: {value}")');
    expect(handler).toContain("joinMessages(locale, errors)");
    expect(handler).not.toMatch(/setAnnounce\((?:"|`)/);
    expect(handler).toContain("minorToDecimal(amount, currency)");
  });
});

describe("announcement localisation audit", () => {
  it("every setAnnounce literal resolves through the catalog", () => {
    const templates = new Set(messageTemplates);
    const normalise = (raw: string) => {
      const parts: string[] = [];
      let depth = 0; let current = "";
      for (let i = 0; i < raw.length; i++) {
        if (raw.startsWith("${", i)) {
          if (depth === 0) { parts.push(current); current = ""; }
          depth++; i++;
        } else if (raw[i] === "}" && depth > 0) depth--;
        else if (depth === 0) current += raw[i];
      }
      parts.push(current);
      return parts.map((part, i) => (i === 0 ? part
        : `${parts.length === 2 ? "{value}" : `{value${i}}`}${part}`)).join("");
    };
    // Balanced extraction of the setAnnounce(...) argument, so
    // multi-line ternaries and nested template holes are audited,
    // not just the first line. Literals already wrapped in L()
    // are localised at the call site; every other English literal
    // must normalise to a catalogued message template (rendered
    // through localiseMessage in JournalScreen) or an exact
    // catalog string. Variable arguments (err.message, refusal,
    // joined row errors) are covered by the throw/push guard.
    const extractArg = (source: string, open: number) => {
      let depth = 0; let quote = "";
      for (let i = open; i < source.length; i++) {
        const c = source[i]!;
        if (quote) {
          if (c === "\\") { i++; continue; }
          if (quote === "`" && source.startsWith("${", i)) {
            let braces = 1; i += 2;
            while (i < source.length && braces > 0) {
              if (source[i] === "{") braces++;
              else if (source[i] === "}") braces--;
              i++;
            }
            i--; continue;
          }
          if (c === quote) quote = "";
          continue;
        }
        if (c === '"' || c === "'" || c === "`") quote = c;
        else if (c === "(") depth++;
        else if (c === ")") { depth--; if (depth === 0) return source.slice(open + 1, i); }
      }
      return source.slice(open + 1);
    };
    const offenders: string[] = [];
    let sites = 0;
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(path);
        else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith(".test.ts")
          && !path.startsWith("src/i18n/")) {
          const source = readFileSync(path, "utf8");
          for (const match of source.matchAll(/\bsetAnnounce\(/g)) {
            sites++;
            const arg = extractArg(source, match.index + match[0].length - 1);
            // Announcements composed from pluralText/joinMessages are
            // localised at the call site; the throw/announcement guard
            // above still audits every other literal in the call.
            if (arg.includes("pluralText(") || arg.includes("joinMessages(")) continue;
            for (const lit of arg.matchAll(/("(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)/g)) {
              const before = arg.slice(Math.max(0, lit.index - 6), lit.index);
              if (before.endsWith("L(") || before.endsWith("fill(L(")) continue;
              // Comparison operands (role enums) are not display text.
              if (/[!=]==\s*$/.test(before)) continue;
              // Intl.ListFormat type argument, not display text.
              if (lit[1] === '"unit"') continue;
              // Intl unit names for formatUnit, not display text.
              if (/^"(?:hour|year|month|week|day|kilobyte|megabyte)"$/.test(lit[1]!)) continue;
              const text = normalise(lit[1]!.slice(1, -1).replace(/\\"/g, '"'));
              if (!/[A-Za-z]{2,}/.test(text.replace(/\{value\d*\}/g, ""))) continue;
              const generic = text.replace(/\{value\d+\}/g, "{value}");
              if (!templates.has(text) && !(text in urduMessages)
                && !templates.has(generic) && !(generic in urduMessages)) {
                offenders.push(`${path}: ${text}`);
              }
            }
          }
        }
      }
    };
    walk("src");
    expect(sites).toBeGreaterThan(150);
    expect(offenders).toEqual([]);
    // Holes carrying seed account labels, role enums, country
    // names and months/dates localise too, never raw English.
    expect(localiseMessage("ur-PK", "Coded bank line to 1010 Bank — Main, entry #3"))
      .toContain(urduMessages["Bank — Main"]);
    expect(localiseMessage("ur-PK", "Coded bank line to 1010 Bank — Main, entry #3"))
      .not.toContain("Bank — Main");
    const panels = readFileSync("src/features/journal/ScreenPanels.tsx", "utf8");
    expect(panels).toContain('L("Viewer (read-only)")');
    expect(panels).not.toContain("{ role: r }");
    expect(panels).toContain('fill(L("Period locked to {date}")');
    const tail = readFileSync("src/features/journal/screen-panels-tail.tsx", "utf8");
    expect(tail).toContain("formatMonth(month, locale)");
    expect(tail).toContain("formatNumber(row.month, locale)");
    const journal = readFileSync("src/features/journal/JournalScreen.tsx", "utf8");
    expect(journal).toContain("localiseCountryName(locale, country");
    // Resolution, not just cataloguing: instantiate every template
    // with sentinel hole values and prove localiseMessage picks
    // that template's own Urdu translation (a generic template
    // swallowing a specific one, or a pattern that never matches,
    // would leave English on screen despite being catalogued).
    const unresolved: string[] = [];
    for (const template of messageTemplates) {
      const vars: Record<string, string> = {};
      const source = template.replace(/\{(value\d*)\}/g, (_m, name: string) => {
        vars[name] = `Zsentinel${name}Z`;
        return vars[name]!;
      });
      const expected = fill(urduMessages[template]!, vars);
      if (localiseMessage("ur-PK", source) !== expected) unresolved.push(`${template} => ${localiseMessage("ur-PK", source)} != ${expected}`);
    }
    expect(unresolved).toEqual([]);
    // Impossible embedded dates stay visible, never roll over.
    expect(localiseMessage("en-AU", "Period locked to 2027-02-31"))
      .toBe("Period locked to 2027-02-31");
    const backup = readFileSync("src/features/journal/use-backup-actions.ts", "utf8");
    expect(backup).toContain('pluralText(locale, b.entries, "postedEntriesCount")');
    expect(backup).toContain("formatTimestamp(b.savedAt, locale)");
  });
});

describe("status surface localisation", () => {
  it("every role=status surface renders localised text", () => {
    const offenders: string[] = [];
    let sites = 0;
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(path);
        else if (entry.name.endsWith(".tsx")) {
          const source = readFileSync(path, "utf8");
          for (const match of source.matchAll(/role="status"/g)) {
            sites++;
            // Skeleton takes a required localised label prop; every
            // other status surface must render through L() or
            // localiseMessage() in the following markup.
            if (path.endsWith("Skeleton.tsx")) continue;
            const after = source.slice(match.index, match.index + 600);
            if (!/localiseMessage\(|\bL\(|fill\(L\(|pluralText\(|joinMessages\(/.test(after)) {
              offenders.push(path);
            }
          }
        }
      }
    };
    walk("src");
    expect(sites).toBeGreaterThan(5);
    expect(offenders).toEqual([]);
  });
});

describe("currency names and localised manifest", () => {
  it("currency names localise via Intl.DisplayNames, code stays first", async () => {
    const { localiseCurrencyName, currencyLabel } = await import("./catalog");
    expect(localiseCurrencyName("en-AU", "PKR")).toBe("Pakistani Rupee");
    expect(currencyLabel("en-AU", "PKR")).toBe("PKR \u00b7 Pakistani Rupee");
    expect(currencyLabel("de-DE", "EUR")).toContain("EUR \u00b7 ");
    expect(currencyLabel("de-DE", "EUR")).not.toBe("EUR");
    expect(localiseCurrencyName("en-AU", "ZZZ")).toBe("ZZZ");
    const settings = readFileSync("src/features/journal/panel-company-settings.tsx", "utf8");
    expect(settings).toContain("label: currencyLabel(locale, c)");
    expect(settings).not.toContain("label: c }");
  });

  it("manifest follows the interface language, identity unchanged", async () => {
    const { buildManifest, MANIFEST_CACHE, MANIFEST_KEY } = await import("../core/pwa-manifest");
    const en = buildManifest("en-AU");
    expect(en.lang).toBe("en-AU");
    expect(en.dir).toBe("ltr");
    expect(en.name).toBe("Ledgink");
    const ur = buildManifest("ur-PK");
    expect(ur.lang).toBe("ur-PK");
    expect(ur.dir).toBe("rtl");
    expect(ur.description).toBe(urduMessages["Double-entry books in permanent ink. Local-first open-source accounting for small books."]);
    const shortcuts = ur.shortcuts as { name: string; url: string }[];
    expect(shortcuts.map((x) => x.url)).toEqual(["./#/journal", "./#/bank", "./#/reports"]);
    expect(shortcuts[0]!.name).toBe(urduMessages["New journal entry"]);
    expect(shortcuts[1]!.name).toBe(urduMessages["Banking"]);
    // Static fallback and worker agree on the cache key the app writes.
    const sw = readFileSync("public/sw.js", "utf8");
    expect(sw).toContain(MANIFEST_KEY);
    expect(MANIFEST_CACHE.startsWith("ledgink-")).toBe(false);
    const app = readFileSync("src/app/App.tsx", "utf8");
    expect(app).toContain("storeLocalisedManifest(locale)");
  });
});

describe("error announcement localisation", () => {
  it("catalogued errors pass, raw error text becomes the fallback", () => {
    expect(errorAnnouncement(new Error("Journal is unbalanced")))
      .toBe("Journal is unbalanced");
    expect(errorAnnouncement(new Error("Period locked to 2026-12-31")))
      .toBe("Period locked to 2026-12-31");
    expect(errorAnnouncement(new Error("QuotaExceededError: DOM Exception 22")))
      .toBe("Something went wrong. Nothing was changed; try again.");
    expect(errorAnnouncement(new Error("Failed to fetch"), "Stock refused"))
      .toBe("Stock refused");
    expect(errorAnnouncement("nope")).toBe(
      "Something went wrong. Nothing was changed; try again.");
    expect(isCataloguedMessage("Journal is unbalanced; Amount is zero")).toBe(true);
    expect(isCataloguedMessage("Journal is unbalanced; Failed to fetch")).toBe(false);
    // The fallback itself localises in every language.
    expect(localiseMessage("ur-PK",
      "Something went wrong. Nothing was changed; try again."))
      .not.toContain("Something went wrong");
  });

  it("no status setter receives raw err.message", () => {
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(path);
        else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith(".test.ts")) {
          const source = readFileSync(path, "utf8");
          for (const match of source.matchAll(
            /\bset(?:Announce|Status|Note|CaptureStatus|FileNote|ScanNote|ChainResult|FeedbackStatus)\(([^;]*?)\)/g)) {
            if (/\.message\b/.test(match[1]!) && !/\.message ===/.test(match[1]!)) offenders.push(`${path}: ${match[0]}`);
          }
          if (/setAnnounce\(`[^`]*\$\{err\.message\}/.test(source)) {
            offenders.push(`${path}: template err.message`);
          }
        }
      }
    };
    walk("src");
    expect(offenders).toEqual([]);
  });
});
