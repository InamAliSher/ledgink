// SPDX-License-Identifier: Apache-2.0
(function () {
  try {
    var saved = localStorage.getItem("ledgink.theme");
    var dark = saved === "dark" || ((saved === "system" || !saved) &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  } catch (e) { /* first paint falls back to light */ }
})();

if (window.top !== window.self) { try { window.top.location = window.self.location; } catch { document.documentElement.style.display = "none"; } }
