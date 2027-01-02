// SPDX-License-Identifier: Apache-2.0
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import { ErrorBoundary } from "./app/ErrorBoundary";
import "./design/fonts.css";
import "./design/tokens.css";

// Main app animation is CSS; Motion lives only in the lazy playground chunk.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary><App /></ErrorBoundary>
  </StrictMode>,
);

// Offline shell: cache-first service worker, updates apply on next launch,
// never a forced reload over unsaved work.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => { /* offline shell is progressive */ });
    navigator.storage?.persist?.().catch(() => { /* export remains the backup */ });
  }, { once: true });
}
