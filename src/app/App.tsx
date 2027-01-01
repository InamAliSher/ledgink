// SPDX-License-Identifier: Apache-2.0
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { I18nProvider } from "react-aria-components";
const JournalScreen = lazy(() => import("../features/journal/JournalScreen").then((m) => ({ default: m.JournalScreen })));
import { makeL, t } from "../i18n/catalog";
import { AriaSelect } from "../ui/AriaSelect";
import { TrapDialog } from "../ui/TrapDialog";
import { sectionTitle } from "../core/section-titles";
import { isKnownLocale, isRtlLocale } from "../i18n/locales";
import { loadDictionary } from "../i18n/dictionaries";
import { filterCommands } from "../core/palette";
import {
  LayoutDashboard, BookOpen, FileText, ClipboardList, Users, Receipt, Landmark,
  Package, Wallet, Building2, BarChart3, Scale, Settings, Search, Plus,
} from "../ui/icons";
const NAV_ICONS: Record<string, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard, journal: BookOpen, invoices: FileText, orders: ClipboardList,
  contacts: Users, bills: Receipt, bank: Landmark, inventory: Package, payroll: Wallet,
  assets: Building2, reports: BarChart3, tax: Scale, settings: Settings,
};
const Playground = lazy(() => import("../features/motion-playground/Playground").then((m) => ({ default: m.Playground })));

type Route = "journal" | "playground";

export function App() {
  const [route, setRoute] = useState<Route>(location.hash.includes("playground") ? "playground" : "journal");
  const [section, setSectionState] = useState(() => location.hash.replace("#/", "") || "dashboard");
  const params = new URLSearchParams(location.search);
  const savedPrefs = (() => { try { return JSON.parse(localStorage.getItem("ledgink.prefs") ?? "{}") as Record<string, unknown>; } catch { return {}; } })();
  const [locale, setLocale] = useState<string>(() => {
    const wanted = params.get("locale") ?? (typeof savedPrefs.locale === "string" ? savedPrefs.locale : "");
    return isKnownLocale(wanted) ? wanted : "en-AU";
  });
  const [, setDictionaryTick] = useState(0);
  useEffect(() => {
    let live = true;
    void loadDictionary(locale).then(() => { if (live) setDictionaryTick((v) => v + 1); });
    return () => { live = false; };
  }, [locale]);
  const setSection = (next: string) => { setSectionState(next); location.hash = `/${next}`; };
  useEffect(() => {
    document.title = `Ledgink · ${sectionTitle(section, locale)}`;
    document.querySelector("details[data-create-menu]")?.removeAttribute("open");
    window.scrollTo({ top: 0 });
  }, [section, locale]);
  useEffect(() => {
    const known = new Set(["dashboard","journal","invoices","orders","contacts","bills","bank","inventory","payroll","assets","reports","tax","settings","accounts"]);
    const onHash = () => { const next = location.hash.replace("#/", ""); if (known.has(next)) setSectionState(next); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const [theme, setTheme] = useState<"system" | "light" | "dark">(() => {
    const q = params.get("theme");
    if (q === "dark" || q === "light") return q;
    const saved = localStorage.getItem("ledgink.theme");
    return saved === "dark" || saved === "light" || saved === "system" ? saved : "system";
  });
  const [density, setDensity] = useState<"compact" | "comfortable">(savedPrefs.density === "comfortable" ? "comfortable" : "compact");
  const [motion, setMotion] = useState<"system" | "reduced" | "full">(savedPrefs.motion === "reduced" || savedPrefs.motion === "full" ? savedPrefs.motion : "system");
  const [privacy, setPrivacy] = useState(savedPrefs.privacy === true);
  const [folded, setFolded] = useState(savedPrefs.folded === true);
  const [moreOpen, setMoreOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");
  const [paletteIndex, setPaletteIndex] = useState(0);
  const paletteWasOpen = useRef(false);
  useEffect(() => {
    if (paletteOpen) paletteWasOpen.current = true;
    else if (paletteWasOpen.current) {
      paletteWasOpen.current = false;
      document.querySelector<HTMLElement>("[data-commands-trigger]")?.focus({ preventScroll: true });
    }
  }, [paletteOpen]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.code === "KeyK") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        setPaletteQuery("");
      }
      if (e.code === "Escape") setPaletteOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const runCommand = (id: string) => {
    setPaletteOpen(false);
    if (id === "dark") { setTheme((v) => v === "dark" ? "light" : "dark"); return; }
    if (id === "urdu") { setLocale((v) => v === "ur-PK" ? "en-AU" : "ur-PK"); return; }
    setRoute("journal");
    const map: Record<string, string> = {
      dashboard: "dashboard", journal: "journal", orders: "orders", invoices: "invoices", bank: "bank", tax: "tax",
      contacts: "contacts", bills: "bills", payroll: "payroll",
      assets: "assets", settings: "settings",
      Documents: "invoices", "Bank reconciliation": "bank",
      Reports: "reports", Inventory: "inventory", "Price list": "inventory",
      "Barcode SKU search": "inventory", "BAS worksheet (AU)": "tax",
      "E-invoice UBL export": "tax", "Receipt OCR draft": "bills",
    };
    setSection(map[id] ?? "dashboard");
  };
  useEffect(() => {
    const onLocale = (e: Event) => { const v = (e as CustomEvent<string>).detail; if (isKnownLocale(v)) setLocale(v); };
    window.addEventListener("ledgink:locale", onLocale);
    return () => window.removeEventListener("ledgink:locale", onLocale);
  }, []);
  const dir = isRtlLocale(locale) ? "rtl" : "ltr";

  useEffect(() => { if (locale === "ur-PK") void import("../design/fonts-urdu.css"); }, [locale]);
  useEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.dataset.theme = theme === "system"
      ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : theme;
    localStorage.setItem("ledgink.theme", theme);
    root.dataset.density = density;
    root.dir = dir;
    root.lang = locale;
    root.classList.toggle("privacy-blur", privacy);
    root.classList.toggle("motion-reduced", motion === "reduced");
    try { localStorage.setItem("ledgink.prefs", JSON.stringify({ locale, density, motion, privacy, folded })); } catch { /* private mode */ }
  }, [theme, density, dir, locale, privacy, motion, folded]);


  return (
    <>
    <I18nProvider locale={locale}>
      <div className="flex min-h-screen flex-col bg-paper text-ink md:flex-row">
        <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }}
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-paper-raised focus:px-3 focus:py-2">{locale === "ur-PK" ? "مواد پر جائیں" : "Skip to content"}</a>
        <aside className={`flex shrink-0 flex-col bg-[var(--sidebar)] p-3 sm:p-4 text-[var(--sidebar-text)] md:sticky md:top-0 md:h-screen ${folded ? "md:w-16" : "md:w-60"} md:overflow-y-auto`}>
          <p className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <svg aria-hidden width="22" height="22" viewBox="0 0 32 32">
            <path d="M6 3h4v18h16v3H6z" fill="currentColor" />
            <path d="M13 8h11v3H13zM13 13h6v3h-6z" fill="currentColor" />
            <circle cx="24" cy="14.5" r="2.4" fill="var(--brass)" />
            <path d="M6 27h13v2H6z" fill="var(--brass)" />
          </svg>
          Ledgink
        </p>
          <p className="hidden text-xs text-[var(--sidebar-muted)] sm:block">{t(locale, "tagline")}</p>
          <button aria-label={folded ? "Expand sidebar" : "Fold sidebar"} aria-expanded={!folded} onClick={() => setFolded((v) => !v)} className="mt-2 hidden rounded px-2 py-1 text-xs text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover)] md:block">{folded ? "»" : "« Fold"}</button>
          <nav className="mt-5 hidden text-sm md:block" aria-label={locale === "ur-PK" ? "اہم" : "Primary"}>
            {([
              [locale === "ur-PK" ? "گھر" : "Home", [["dashboard", locale === "ur-PK" ? "ڈیش بورڈ" : "Dashboard"], ["journal", t(locale, "journal")]]],
              [locale === "ur-PK" ? "بینکنگ" : "Banking", [["bank", "Bank"]]],
              [locale === "ur-PK" ? "فروخت" : "Sales", [["invoices", "Invoices"], ["orders", "Quotes & orders"], ["contacts", "Contacts"]]],
              [locale === "ur-PK" ? "خریداری" : "Purchases", [["bills", "Bills"], ["inventory", "Inventory"]]],
              [locale === "ur-PK" ? "کھاتے" : "Books", [["accounts", "Chart of accounts"], ["reports", "Reports"], ["tax", "Tax & e-invoice"], ["payroll", "Payroll"], ["assets", "Assets & loans"], ["settings", "Settings"]]],
            ] as const).map(([group, items]) => (
              <div key={group} className="shrink-0 md:mb-3">
                <p className={`${folded ? "sr-only" : "hidden md:block"} px-3 pb-1 text-[11px] font-semibold uppercase tracking-widest text-[var(--sidebar-muted)]`}>{group}</p>
                {items.map(([id, label]) => (
                  <button key={id} aria-current={route === "journal" && section === id ? "page" : undefined}
                    onClick={(event) => { setRoute("journal"); setSection(id); event.currentTarget.blur(); }}
                    className={`nav-item block w-full whitespace-nowrap rounded-lg px-3 py-2 text-start ${route === "journal" && section === id ? "nav-active bg-[var(--sidebar-active)] font-semibold text-[var(--sidebar-text)]" : "text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover)] hover:text-[var(--sidebar-text)]"}`}>
                    {(() => { const Icon = NAV_ICONS[id] ?? LayoutDashboard;
                      return <Icon aria-hidden size={16} strokeWidth={1.8} className="me-2 inline align-[-3px] text-[var(--brass)]" />; })()}
                    <span className={folded ? "sr-only" : ""}>{sectionTitle(id, locale) || label}</span>
                  </button>
                ))}
              </div>
            ))}
          </nav>
          <div className={`mt-4 text-xs md:mt-auto md:space-y-2 ${section === "settings" ? "block space-y-2" : "hidden"}`}>
            <label className="flex items-center justify-between gap-2">{t(locale, "theme")}
              <AriaSelect dark label={t(locale, "theme")} value={theme} onChange={(value) => setTheme(value as typeof theme)} options={[{ value: "system", label: t(locale, "system") }, { value: "light", label: t(locale, "light") }, { value: "dark", label: t(locale, "dark") }]} /></label>
            <label className="flex items-center justify-between gap-2">{t(locale, "density")}
              <AriaSelect dark label={t(locale, "density")} value={density} onChange={(value) => setDensity(value as typeof density)} options={[{ value: "compact", label: locale === "ur-PK" ? "کم جگہ" : "Compact" }, { value: "comfortable", label: locale === "ur-PK" ? "آرام دہ" : "Comfortable" }]} /></label>
            <label className="flex items-center justify-between gap-2">{t(locale, "motion")}
              <AriaSelect dark label={t(locale, "motion")} value={motion} onChange={(value) => setMotion(value as typeof motion)} options={[{ value: "system", label: t(locale, "system") }, { value: "reduced", label: locale === "ur-PK" ? "کم" : "Reduced" }, { value: "full", label: locale === "ur-PK" ? "مکمل" : "Full" }]} /></label>
            <label className="flex items-center justify-between gap-2">{t(locale, "privacy")}
              <input type="checkbox" aria-label={t(locale, "privacy")} checked={privacy}
                onChange={(e) => setPrivacy(e.target.checked)} className="size-4 accent-[var(--accent)]" />
            </label>
          </div>
        </aside>
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 pb-16 md:pb-0">
          <div className="sticky top-0 z-30 flex h-[52px] items-center gap-3 border-b border-hairline bg-paper/95 px-4 backdrop-blur">
            <button onClick={() => { document.querySelectorAll("details[open]").forEach((d) => d.removeAttribute("open")); setPaletteOpen(true); }}
              data-commands-trigger className="ms-auto flex min-w-0 items-center gap-2 rounded-md border border-hairline px-3 py-1.5 text-sm text-ink-muted hover:bg-paper-raised">
              <Search aria-hidden size={15} /> {locale === "ur-PK" ? "احکامات" : "Commands"} <kbd className="text-xs">Ctrl K</kbd>
            </button>
            <details data-create-menu className="relative" onKeyDown={(e) => { if (e.key === "Escape") e.currentTarget.removeAttribute("open"); }}>
              <summary className="flex cursor-pointer list-none items-center gap-1 rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-on-accent">
                <Plus aria-hidden size={15} /> {locale === "ur-PK" ? "بنائیں" : "Create"}
              </summary>
              <div className="absolute end-0 z-40 mt-1 flex w-44 flex-col gap-1 rounded-lg border border-hairline bg-paper-raised p-2 shadow-lg">
                {(locale === "ur-PK" ? [["journal", "جرنل اندراج"], ["invoices", "انوائس"], ["bills", "بل"], ["orders", "کوٹ یا آرڈر"], ["contacts", "رابطہ"], ["bank", "بینک درآمد"], ["inventory", "انوینٹری"], ["payroll", "پے رول"], ["assets", "اثاثہ یا قرض"]] : [["journal", "Journal entry"], ["invoices", "Invoice"], ["bills", "Bill"], ["orders", "Quote or order"], ["contacts", "Contact"], ["bank", "Bank import"], ["inventory", "Inventory item"], ["payroll", "Payroll"], ["assets", "Asset or loan"]] as const).map(([id, label]) => (
                  <button key={id} className="rounded px-2 py-1.5 text-start text-sm hover:bg-accent-soft"
                    onClick={(event) => {
                      setRoute("journal"); setSection(id);
                      event.currentTarget.closest("details")?.removeAttribute("open");
                    }}>{(() => { const Icon = NAV_ICONS[id] ?? LayoutDashboard;
                      return <Icon aria-hidden size={15} strokeWidth={1.8} className="me-2 inline align-[-2px] text-[var(--brass)]" />; })()}{label}</button>
                ))}
              </div>
            </details>
          </div>
          {(location.hostname.endsWith(".pages.dev") || params.get("demo") === "1") && (
            <div role="note" className="flex flex-wrap items-center gap-3 bg-[var(--demo)] px-4 py-2 text-sm font-medium text-[var(--on-demo)]">
              <span className="truncate">{locale === "ur-PK" ? "صرف ڈیمو، فرضی ڈیٹا۔ اصل کھاتوں کے لیے اپنی کاپی مقامی طور پر چلائیں یا خود ہوسٹ کریں۔" : "Demo only, synthetic data. Ledgink is local-first: run your own copy locally or self-host for real books."}{import.meta.env.VITE_COMMIT ? ` · ${String(import.meta.env.VITE_COMMIT).slice(0, 7)}` : ""}</span>
              <button className="rounded-md bg-white/15 px-3 py-1 underline"
                onClick={async () => {
                  if (!window.confirm(locale === "ur-PK" ? "ڈیمو ڈیٹا دوبارہ ترتیب دیں؟ یہ اس براؤزر میں Ledgink ڈیٹا صاف کر کے فرضی کھاتے دوبارہ لوڈ کرے گا۔" : "Reset demo data? This clears Ledgink data in this browser and reloads synthetic books.")) return;
                  Object.keys(localStorage).filter((k) => k.startsWith("ledgink")).forEach((k) => localStorage.removeItem(k));
                  indexedDB.deleteDatabase("ledgink"); indexedDB.deleteDatabase("ledgink-attachments");
                  const keys = await caches?.keys() ?? [];
                  await Promise.all(keys.filter((k) => k.startsWith("ledgink-")).map((k) => caches.delete(k)));
                  location.href = `${location.pathname}?demo=1`;
                }}>{locale === "ur-PK" ? "ڈیمو ڈیٹا دوبارہ ترتیب دیں" : "Reset demo data"}</button>
            </div>
          )}
          {route === "journal" ? <Suspense fallback={<p className="p-6 text-sm">Loading…</p>}><JournalScreen locale={locale} section={section} /></Suspense> : <Suspense fallback={<p className="p-6 text-sm">Loading…</p>}><Playground dir={dir} /></Suspense>}
        
      {paletteOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 pt-24"
          onClick={() => setPaletteOpen(false)}>
          <TrapDialog label={locale === "ur-PK" ? "احکامات" : "Command palette"} onClose={() => setPaletteOpen(false)}
            className="w-[min(28rem,calc(100vw-2rem))] rounded-lg border border-hairline bg-paper-raised p-3 shadow-xl">
            <input autoFocus aria-label={locale === "ur-PK" ? "احکامات تلاش" : "Command search"} placeholder={locale === "ur-PK" ? "احکامات… (Esc بند کرتا ہے)" : "Commands… (Esc closes)"}
              value={paletteQuery} onChange={(e) => { setPaletteQuery(e.target.value); setPaletteIndex(0); }}
              onKeyDown={(e) => {
                const commands = filterCommands(paletteQuery);
                if (e.key === "ArrowDown") { e.preventDefault(); setPaletteIndex((i) => Math.min(i + 1, commands.length - 1)); }
                if (e.key === "ArrowUp") { e.preventDefault(); setPaletteIndex((i) => Math.max(i - 1, 0)); }
                if (e.key === "Enter") {
                  const chosen = commands[paletteIndex] ?? commands[0];
                  if (chosen) runCommand(chosen.id);
                }
              }}
              className="w-full rounded-md border border-hairline bg-paper-raised px-3 py-2 text-sm" />
            <ul role="listbox" aria-label={locale === "ur-PK" ? "احکامات" : "Commands"} className="mt-2 max-h-72 overflow-auto">
              {filterCommands(paletteQuery).map((c, index) => (
                <li key={c.id} role="option" aria-selected={index === paletteIndex}>
                  <button className={`flex w-full gap-x-3 rounded-md px-3 py-2 text-start text-sm hover:bg-paper ${index === paletteIndex ? "bg-accent-soft font-medium" : ""}`}
                    onMouseEnter={() => setPaletteIndex(index)} onClick={() => runCommand(c.id)}>
                    <span>{c.label}</span>
                    <span className="ms-auto text-ink-muted">{c.hint}</span>
                  </button>
                </li>
              ))}
              {filterCommands(paletteQuery).length === 0 && (
                <li className="px-3 py-2 text-sm text-ink-muted">{locale === "ur-PK" ? "کوئی حکم نہیں ملا۔" : "No command matches."}</li>
              )}
            </ul>
            <p className="mt-1 px-3 text-xs text-ink-muted">
              {filterCommands(paletteQuery).length} {locale === "ur-PK" ? "احکامات · تیر والی کلیدیں اور Enter" : "commands · arrow keys and Enter, scroll for more"}
            </p>
          </TrapDialog>
        </div>
      )}
</main>
        <nav aria-label={makeL(locale)("Mobile")} className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-[var(--hairline)] bg-[var(--sidebar)] pb-[env(safe-area-inset-bottom)] pt-2 text-[var(--sidebar-muted)] md:hidden">
          {([["dashboard", locale === "ur-PK" ? "گھر" : "Home"], ["journal", locale === "ur-PK" ? "جرنل" : "Journal"], ["invoices", locale === "ur-PK" ? "انوائس" : "Invoices"], ["bank", locale === "ur-PK" ? "بینک" : "Bank"], ["settings", locale === "ur-PK" ? "ترتیبات" : "Settings"]] as const).map(([id, label]) => {
            const Icon = NAV_ICONS[id] ?? LayoutDashboard;
            return (
              <button key={id} aria-current={section === id ? "page" : undefined}
                onClick={() => { setRoute("journal"); setSection(id); }}
                className={`flex min-h-11 min-w-14 flex-col items-center gap-0.5 text-[11px] ${section === id ? "font-semibold text-[var(--sidebar-text)]" : ""}`}>
                <Icon aria-hidden size={19} strokeWidth={1.8} className={section === id ? "text-[var(--brass)]" : ""} />
                {label}
              </button>
            );
          })}
          <button aria-expanded={moreOpen} onClick={() => setMoreOpen((v) => !v)}
            className="flex min-h-11 min-w-14 flex-col items-center gap-0.5 text-[11px]">
            <Search aria-hidden size={19} strokeWidth={1.8} />
            {locale === "ur-PK" ? "سب" : "All"}
          </button>
          {!["dashboard", "journal", "invoices", "bank", "settings"].includes(section) && (
            <button aria-current="page" onClick={() => { document.querySelectorAll("details[open]").forEach((d) => d.removeAttribute("open")); setPaletteOpen(true); }}
              className="flex min-h-11 min-w-14 flex-col items-center gap-0.5 text-[11px] font-semibold text-[var(--sidebar-text)]">
              <Search aria-hidden size={19} strokeWidth={1.8} className="text-[var(--brass)]" />
              <span className="max-w-14 truncate">{sectionTitle(section, locale)}</span>
            </button>
          )}
        </nav>
        {moreOpen && (
          <nav aria-label={locale === "ur-PK" ? "تمام حصے" : "All sections"} className="fixed inset-x-3 bottom-20 z-50 grid grid-cols-3 gap-2 rounded-2xl border border-hairline bg-paper-raised p-3 shadow-xl md:hidden">
            {["dashboard","journal","invoices","orders","contacts","bills","bank","inventory","payroll","assets","accounts","reports","tax","settings"].map((id) => (
              <button key={id} aria-current={section === id ? "page" : undefined}
                onClick={() => { setRoute("journal"); setSection(id); setMoreOpen(false); }}
                className={`rounded-lg px-2 py-2 text-sm ${section === id ? "bg-accent-soft font-semibold" : ""}`}>
                {sectionTitle(id, locale)}
              </button>
            ))}
          </nav>
        )}
      </div>
    </I18nProvider>
    </>
  );
}
