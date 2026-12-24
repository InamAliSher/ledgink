// SPDX-License-Identifier: Apache-2.0
import { lazy, Suspense, useEffect, useState } from "react";
import { I18nProvider } from "react-aria-components";
import { MotionConfig } from "motion/react";
import { JournalScreen } from "../features/journal/JournalScreen";
import { t } from "../i18n/catalog";
import { filterCommands } from "../core/palette";
const Playground = lazy(() => import("../features/motion-playground/Playground").then((m) => ({ default: m.Playground })));

type Route = "journal" | "playground";

export function App() {
  const [route, setRoute] = useState<Route>(location.hash.includes("playground") ? "playground" : "journal");
  const params = new URLSearchParams(location.search);
  const [theme, setTheme] = useState<"system" | "light" | "dark">(() => {
    const q = params.get("theme");
    if (q === "dark" || q === "light") return q;
    const saved = localStorage.getItem("ledgink.theme");
    return saved === "dark" || saved === "light" || saved === "system" ? saved : "system";
  });
  const [locale, setLocale] = useState<"en-AU" | "ur-PK">(params.get("locale") === "ur-PK" ? "ur-PK" : "en-AU");
  const [density, setDensity] = useState<"compact" | "comfortable">("compact");
  const [motion, setMotion] = useState<"system" | "reduced" | "full">("system");
  const [privacy, setPrivacy] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");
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
    requestAnimationFrame(() => {
      const el = id === "journal"
        ? document.querySelector("h1")
        : document.querySelector(`section[aria-label="${id}"]`);
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };
  const dir = locale === "ur-PK" ? "rtl" : "ltr";

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme === "system"
      ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : theme;
    localStorage.setItem("ledgink.theme", theme);
    root.dataset.density = density;
    root.dir = dir;
    root.lang = locale;
    root.classList.toggle("privacy-blur", privacy);
  }, [theme, density, dir, locale, privacy]);

  const go = (next: Route) => {
    const apply = () => { setRoute(next); location.hash = `/${next}`; };
    // View Transitions for route swaps, with a plain fallback.
    if (document.startViewTransition) document.startViewTransition(apply);
    else apply();
  };

  return (
    <MotionConfig reducedMotion={motion === "system" ? "user" : motion === "reduced" ? "always" : "never"}>
    <I18nProvider locale={locale}>
      <div className="flex min-h-screen flex-col bg-paper text-ink md:flex-row">
        <aside className="flex shrink-0 flex-col border-b border-hairline bg-paper-sunken p-4 md:w-52 md:border-b-0 md:border-e">
          <p className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <svg aria-hidden width="22" height="22" viewBox="0 0 32 32">
            <path d="M6 3h4v18h16v3H6z" fill="currentColor" />
            <path d="M13 8h11v3H13zM13 13h6v3h-6z" fill="currentColor" />
            <circle cx="24" cy="14.5" r="2.4" fill="#8A5A10" />
            <path d="M6 27h13v2H6z" fill="#8A5A10" />
          </svg>
          Ledgink
        </p>
          <p className="text-xs text-ink-muted">{t(locale, "tagline")}</p>
          <nav className="mt-4 flex gap-1 text-sm md:mt-6 md:block md:space-y-1" aria-label="Primary">
            {([["journal", t(locale, "journal")], ["playground", t(locale, "playground")]] as const).map(([r, label]) => (
              <button key={r} onClick={() => go(r)} aria-current={route === r ? "page" : undefined}
                className={`block w-full rounded-md px-3 py-1.5 text-start transition-colors ${route === r ? "bg-accent-soft font-medium" : "hover:bg-accent-soft/60"}`}>
                {label}
              </button>
            ))}
            <p className="hidden px-3 pt-3 text-xs text-ink-muted md:block">Journal, invoices, bills, bank and reports. Local first.</p>
          </nav>
          <div className="mt-4 flex flex-wrap gap-3 text-xs md:mt-auto md:block md:space-y-2">
            <label className="flex items-center justify-between gap-2">{t(locale, "theme")}
              <select aria-label={t(locale, "theme")} value={theme} onChange={(e) => setTheme(e.target.value as typeof theme)} className="rounded border border-hairline bg-paper-raised px-1 py-0.5">
                <option value="system">{t(locale, "system")}</option><option value="light">{t(locale, "light")}</option><option value="dark">{t(locale, "dark")}</option>
              </select></label>
            <label className="flex items-center justify-between gap-2">{t(locale, "locale")}
              <select aria-label={t(locale, "locale")} value={locale} onChange={(e) => setLocale(e.target.value as typeof locale)} className="rounded border border-hairline bg-paper-raised px-1 py-0.5">
                <option value="en-AU">English (AU)</option><option value="ur-PK">اردو (ur-PK) · {t(locale, "urduReview")}</option>
              </select></label>
            <label className="flex items-center justify-between gap-2">{t(locale, "density")}
              <select aria-label={t(locale, "density")} value={density} onChange={(e) => setDensity(e.target.value as typeof density)} className="rounded border border-hairline bg-paper-raised px-1 py-0.5">
                <option value="compact">32px</option><option value="comfortable">40px</option>
              </select></label>
            <label className="flex items-center justify-between gap-2">{t(locale, "motion")}
              <select aria-label={t(locale, "motion")} value={motion} onChange={(e) => setMotion(e.target.value as typeof motion)} className="rounded border border-hairline bg-paper-raised px-1 py-0.5">
                <option value="system">System</option><option value="reduced">Reduced</option><option value="full">Full</option>
              </select></label>
            <label className="flex items-center justify-between gap-2">{t(locale, "privacy")}
              <input type="checkbox" aria-label={t(locale, "privacy")} checked={privacy}
                onChange={(e) => setPrivacy(e.target.checked)} className="size-4 accent-[var(--accent)]" />
            </label>
          </div>
        </aside>
        <main className="min-w-0 flex-1">
          {route === "journal" ? <JournalScreen locale={locale} /> : <Suspense fallback={<p className="p-6 text-sm">Loading…</p>}><Playground dir={dir} /></Suspense>}
        
      {paletteOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 pt-24"
          role="dialog" aria-modal="true" aria-label="Command palette"
          onClick={() => setPaletteOpen(false)}>
          <div className="w-[min(28rem,calc(100vw-2rem))] rounded-lg border border-hairline bg-paper-raised p-3 shadow-xl"
            onClick={(e) => e.stopPropagation()}>
            <input autoFocus aria-label="Command search" placeholder="Jump to… (Esc closes)"
              value={paletteQuery} onChange={(e) => setPaletteQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const first = filterCommands(paletteQuery)[0];
                  if (first) runCommand(first.id);
                }
              }}
              className="w-full rounded-md border border-hairline bg-paper-raised px-3 py-2 text-sm" />
            <ul className="mt-2 max-h-72 overflow-auto">
              {filterCommands(paletteQuery).map((c) => (
                <li key={c.id}>
                  <button className="flex w-full gap-x-3 rounded-md px-3 py-2 text-start text-sm hover:bg-paper"
                    onClick={() => runCommand(c.id)}>
                    <span>{c.label}</span>
                    <span className="ms-auto text-ink-muted">{c.hint}</span>
                  </button>
                </li>
              ))}
              {filterCommands(paletteQuery).length === 0 && (
                <li className="px-3 py-2 text-sm text-ink-muted">No command matches.</li>
              )}
            </ul>
          </div>
        </div>
      )}
</main>
      </div>
    </I18nProvider>
    </MotionConfig>
  );
}
