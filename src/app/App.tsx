// SPDX-License-Identifier: Apache-2.0
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { I18nProvider } from "react-aria-components";
const JournalScreen = lazy(() => import("../features/journal/JournalScreen").then((m) => ({ default: m.JournalScreen })));
import { fill, makeL, t } from "../i18n/catalog";
import { AriaSelect } from "../ui/AriaSelect";
import { TrapDialog } from "../ui/TrapDialog";
import { isPlaygroundHash, isSection, sectionFromHash, sectionTitle } from "../core/section-titles";
import { pluralText } from "../i18n/plurals";
import { isKnownLocale, isRtlLocale } from "../i18n/locales";
import { loadDictionaryWithRetry } from "../i18n/dictionaries";
import { storeLocalisedManifest } from "../core/pwa-manifest";
import { filterCommands } from "../core/palette";
import { hasSharedContent } from "../core/share-feedback";
import { parsePrefs, parseTheme, readStored, writeStored } from "../core/prefs";
import { deleteDatabase, ledginkStorageKeys } from "../core/demo-reset";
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
  const [route, setRoute] = useState<Route>(isPlaygroundHash(location.hash) ? "playground" : "journal");
  const [section, setSectionState] = useState<string>(() => hasSharedContent(location.search) ? "settings" : sectionFromHash(location.hash));
  const params = new URLSearchParams(location.search);
  const savedPrefs = parsePrefs(readStored("ledgink.prefs"));
  const [locale, setLocale] = useState<string>(() => {
    const wanted = params.get("locale") ?? savedPrefs.locale;
    return isKnownLocale(wanted) ? wanted : "en-AU";
  });
  const [dictionaryTick, setDictionaryTick] = useState(0);
  const [dictionaryFailed, setDictionaryFailed] = useState(false);
  useEffect(() => {
    let live = true;
    setDictionaryFailed(false);
    void loadDictionaryWithRetry(locale)
      .then((loaded) => {
        if (!live) return;
        if (loaded) setDictionaryTick((v) => v + 1);
        else setDictionaryFailed(true);
      })
      .catch(() => { if (live) setDictionaryFailed(true); });
    return () => { live = false; };
  }, [locale]);
  useEffect(() => {
    void storeLocalisedManifest(locale);
  }, [locale, dictionaryTick]);
  const setSection = (next: string) => { if (!isSection(next)) return; setSectionState(next); location.hash = `/${next}`; };
  useEffect(() => {
    document.title = `Ledgink · ${sectionTitle(section, locale)}`;
    const description = makeL(locale)("Double-entry books in permanent ink. Local-first open-source accounting for small books.");
    document.querySelector('meta[name="description"]')?.setAttribute("content", `Ledgink — ${description}`);
    document.querySelector('meta[property="og:description"]')?.setAttribute("content", description);
    document.querySelector("details[data-create-menu]")?.removeAttribute("open");
    window.scrollTo({ top: 0 });
  }, [section, locale]);
  useEffect(() => {
    const onHash = () => {
      if (isPlaygroundHash(location.hash)) { setRoute("playground"); return; }
      // Unknown hashes keep the current section instead of opening
      // a phantom section with no panels.
      const next = sectionFromHash(location.hash, "dashboard");
      if (location.hash === `#/${next}`) { setRoute("journal"); setSectionState(next); }
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const [theme, setTheme] = useState<"system" | "light" | "dark">(() => {
    const q = params.get("theme");
    if (q === "dark" || q === "light") return q;
    return parseTheme(readStored("ledgink.theme"));
  });
  const [density, setDensity] = useState<"compact" | "comfortable">(savedPrefs.density);
  const [motion, setMotion] = useState<"system" | "reduced" | "full">(savedPrefs.motion);
  const [privacy, setPrivacy] = useState(savedPrefs.privacy);
  const [folded, setFolded] = useState(savedPrefs.folded);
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
  const L = makeL(locale);
  const paletteCommands = filterCommands(paletteQuery, L);
  const paletteVisible = paletteCommands.slice(0, 200);

  useEffect(() => {
    // A failed font chunk keeps the fallback fonts; it must never
    // surface as an unhandled rejection.
    if (locale === "ur-PK") void import("../design/fonts-urdu.css").catch(() => {});
  }, [locale]);
  useEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.dataset.theme = theme === "system"
      ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : theme;
    writeStored("ledgink.theme", theme);
    root.dataset.density = density;
    root.dir = dir;
    root.lang = locale;
    root.classList.toggle("privacy-blur", privacy);
    root.classList.toggle("motion-reduced", motion === "reduced");
    writeStored("ledgink.prefs", JSON.stringify({ locale, density, motion, privacy, folded }));
  }, [theme, density, dir, locale, privacy, motion, folded]);


  return (
    <>
    <I18nProvider locale={locale}>
      <div className="flex min-h-screen flex-col bg-paper text-ink md:flex-row">
        <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }}
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-paper-raised focus:px-3 focus:py-2">{L("Skip to content")}</a>
        {dictionaryFailed && <p role="status" className="bg-paper-raised px-3 py-2 text-sm text-proof-bad md:fixed md:bottom-3 md:end-3 md:z-50 md:rounded-lg md:border md:border-hairline">{L("Language could not be loaded. English is shown for now; reload to try again.")}</p>}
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
          <p className="hidden max-w-44 text-xs leading-snug text-[var(--sidebar-muted)] [text-wrap:balance] sm:block">{t(locale, "tagline")}</p>
          <button aria-label={folded ? L("Expand sidebar") : L("Fold sidebar")} aria-expanded={!folded} onClick={() => setFolded((v) => !v)} className="mt-2 hidden self-start rounded px-2 py-1 text-start text-xs text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover)] md:block">{folded ? "»" : `« ${L("Fold")}`}</button>
          <nav className="mt-5 hidden text-sm md:block" aria-label={L("Primary")}>
            {([
              [L("Home"), [["dashboard", L("Dashboard")], ["journal", t(locale, "journal")]]],
              [L("Banking"), [["bank", L("Bank")]]],
              [L("Sales"), [["invoices", L("Invoices")], ["orders", L("Quotes & orders")], ["contacts", L("Contacts")]]],
              [L("Purchases"), [["bills", L("Bills")], ["inventory", L("Inventory")]]],
              [L("Books"), [["accounts", L("Chart of accounts")], ["reports", L("Reports")], ["tax", L("Tax & e-invoice")], ["payroll", L("Payroll")], ["assets", L("Assets & loans")], ["settings", L("Settings")]]],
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
              <AriaSelect locale={locale} dark label={t(locale, "theme")} value={theme} onChange={(value) => setTheme(value as typeof theme)} options={[{ value: "system", label: t(locale, "system") }, { value: "light", label: t(locale, "light") }, { value: "dark", label: t(locale, "dark") }]} /></label>
            <label className="flex items-center justify-between gap-2">{t(locale, "density")}
              <AriaSelect locale={locale} dark label={t(locale, "density")} value={density} onChange={(value) => setDensity(value as typeof density)} options={[{ value: "compact", label: L("Compact") }, { value: "comfortable", label: L("Comfortable") }]} /></label>
            <label className="flex items-center justify-between gap-2">{t(locale, "motion")}
              <AriaSelect locale={locale} dark label={t(locale, "motion")} value={motion} onChange={(value) => setMotion(value as typeof motion)} options={[{ value: "system", label: t(locale, "system") }, { value: "reduced", label: L("Reduced") }, { value: "full", label: L("Full") }]} /></label>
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
              <Search aria-hidden size={15} /> {L("Commands")} <kbd className="text-xs">Ctrl K</kbd>
            </button>
            <details data-create-menu className="relative" onKeyDown={(e) => { if (e.key === "Escape") e.currentTarget.removeAttribute("open"); }}>
              <summary className="flex cursor-pointer list-none items-center gap-1 rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-on-accent">
                <Plus aria-hidden size={15} /> {L("Create")}
              </summary>
              <div className="absolute end-0 z-40 mt-1 flex w-44 flex-col gap-1 rounded-lg border border-hairline bg-paper-raised p-2 shadow-lg">
                {([["journal", L("Journal entry")], ["invoices", L("Invoice")], ["bills", L("Bill")], ["orders", L("Quote or order")], ["contacts", L("Contact")], ["bank", L("Bank import")], ["inventory", L("Inventory item")], ["payroll", L("Payroll")], ["assets", L("Asset or loan")]] as const).map(([id, label]) => (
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
              <span className="truncate">{L("Demo only, synthetic data. Ledgink is local-first: run your own copy locally or self-host for real books.")}{import.meta.env.VITE_COMMIT ? ` · ${String(import.meta.env.VITE_COMMIT).slice(0, 7)}` : ""}</span>
              <button className="rounded-md bg-white/15 px-3 py-1 underline"
                onClick={async () => {
                  if (!window.confirm(L("Reset demo data? This clears Ledgink data in this browser and reloads synthetic books."))) return;
                  try { ledginkStorageKeys(Object.keys(localStorage)).forEach((k) => localStorage.removeItem(k)); } catch { /* storage unavailable */ }
                  try { ledginkStorageKeys(Object.keys(sessionStorage)).forEach((k) => sessionStorage.removeItem(k)); } catch { /* storage unavailable */ }
                  // Wait for deletion (or a blocked timeout) so the
                  // reload cannot read the old books back from IDB.
                  await deleteDatabase("ledgink");
                  await deleteDatabase("ledgink-attachments");
                  try {
                    const keys = await caches.keys();
                    await Promise.all(keys.filter((k) => k.startsWith("ledgink-")).map((k) => caches.delete(k)));
                  } catch { /* Cache Storage unavailable */ }
                  location.href = `${location.pathname}?demo=1`;
                }}>{L("Reset demo data")}</button>
            </div>
          )}
          {route === "journal" ? <Suspense fallback={<p className="p-6 text-sm">{L("Loading…")}</p>}><JournalScreen locale={locale} section={section} /></Suspense> : <Suspense fallback={<p className="p-6 text-sm">{L("Loading…")}</p>}><Playground dir={dir} locale={locale} /></Suspense>}
        
      {paletteOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 pt-24"
          onClick={() => setPaletteOpen(false)}>
          <TrapDialog label={L("Command palette")} onClose={() => setPaletteOpen(false)}
            className="w-[min(28rem,calc(100vw-2rem))] rounded-lg border border-hairline bg-paper-raised p-3 shadow-xl">
            <input maxLength={200} type="search" autoComplete="off" autoFocus aria-label={L("Command search")} placeholder={L("Commands… (Esc closes)")}
              value={paletteQuery} onChange={(e) => { setPaletteQuery(e.target.value); setPaletteIndex(0); }}
              onKeyDown={(e) => {
                const commands = paletteCommands;
                if (e.key === "ArrowDown") { e.preventDefault(); setPaletteIndex((i) => Math.min(i + 1, commands.length - 1)); }
                if (e.key === "ArrowUp") { e.preventDefault(); setPaletteIndex((i) => Math.max(i - 1, 0)); }
                if (e.key === "Enter") {
                  const chosen = commands[paletteIndex] ?? commands[0];
                  if (chosen) runCommand(chosen.id);
                }
              }}
              className="w-full rounded-md border border-hairline bg-paper-raised px-3 py-2 text-sm" />
            <ul role="listbox" aria-label={L("Commands")} className="mt-2 max-h-72 overflow-auto">
              {paletteVisible.map((c, index) => (
                <li key={c.id} role="option" aria-selected={index === paletteIndex}>
                  <button className={`flex w-full gap-x-3 rounded-md px-3 py-2 text-start text-sm hover:bg-paper ${index === paletteIndex ? "bg-accent-soft font-medium" : ""}`}
                    onMouseEnter={() => setPaletteIndex(index)} onClick={() => runCommand(c.id)}>
                    <span>{L(c.label)}</span>
                    <span className="ms-auto text-ink-muted">{L(c.hint)}</span>
                  </button>
                </li>
              ))}
              {paletteCommands.length === 0 && (
                <li className="px-3 py-2 text-sm text-ink-muted">{L("No command matches.")}</li>
              )}
            </ul>
            <p className="mt-1 px-3 text-xs text-ink-muted">
              {fill(L("{commands} · arrow keys and Enter, scroll for more"), { commands: pluralText(locale, paletteCommands.length, "commandsCount") })}
            </p>
          </TrapDialog>
        </div>
      )}
</main>
        <nav aria-label={L("Mobile")} className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-[var(--hairline)] bg-[var(--sidebar)] pb-[env(safe-area-inset-bottom)] pt-2 text-[var(--sidebar-muted)] md:hidden">
          {([["dashboard", L("Home")], ["journal", L("Journal")], ["invoices", L("Invoices")], ["bank", L("Bank")], ["settings", L("Settings")]] as const).map(([id, label]) => {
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
            {L("All")}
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
          <nav aria-label={L("All sections")} className="fixed inset-x-3 bottom-20 z-50 grid grid-cols-3 gap-2 rounded-2xl border border-hairline bg-paper-raised p-3 shadow-xl md:hidden">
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
