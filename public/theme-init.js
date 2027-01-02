// SPDX-License-Identifier: Apache-2.0
(function () {
  try {
    var saved = localStorage.getItem("ledgink.theme");
    var dark = saved === "dark" || ((saved === "system" || !saved) &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  } catch (e) { /* first paint falls back to light */ }
  try {
    // Set lang/dir before first paint so a returning reader never
    // sees an English left-to-right shell flash. This table mirrors
    // src/i18n/locales.ts; a guard test keeps the two in parity.
    var dirs = {
      "en-AU": "ltr", "ur-PK": "rtl", "ar-AE": "rtl", "hi-IN": "ltr",
      "id-ID": "ltr", "ms-MY": "ltr", "es-ES": "ltr", "fr-FR": "ltr",
      "de-DE": "ltr", "pt-BR": "ltr"
    };
    var wanted = new URLSearchParams(window.location.search).get("locale");
    if (!wanted) {
      var prefs = JSON.parse(localStorage.getItem("ledgink.prefs") || "{}");
      wanted = typeof prefs.locale === "string" ? prefs.locale : "";
    }
    if (Object.prototype.hasOwnProperty.call(dirs, wanted)) {
      document.documentElement.lang = wanted;
      document.documentElement.dir = dirs[wanted];
    }
  } catch (e) { /* unknown or unreadable locale keeps the defaults */ }
})();

if (window.top !== window.self) { try { window.top.location = window.self.location; } catch { document.documentElement.style.display = "none"; } }
