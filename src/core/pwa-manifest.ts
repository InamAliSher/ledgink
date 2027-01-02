// SPDX-License-Identifier: Apache-2.0
import { makeL } from "../i18n/catalog";
import { localeMeta } from "../i18n/locales";

/** Cache the app writes the localised manifest into; the hand
 *  service worker serves it for manifest requests, so the installed
 *  app name, description and shortcuts follow the selected
 *  interface language. The static manifest.webmanifest stays the
 *  English fallback before first run / without a service worker.
 *  The cache name avoids the ledgink- prefix the worker's activate
 *  step prunes, so a worker update never drops it. */
export const MANIFEST_CACHE = "manifest-localised";
export const MANIFEST_KEY = "./manifest.webmanifest?localised=1";

/** Localised web app manifest. Same identity, icons and colours as
 *  the static manifest; description, lang, dir, shortcut names and
 *  screenshot labels resolve through the catalog. */
export function buildManifest(locale: string): Record<string, unknown> {
  const L = makeL(locale);
  const meta = localeMeta(locale);
  return {
    id: "./",
    name: "Ledgink",
    short_name: "Ledgink",
    description: L("Double-entry books in permanent ink. Local-first open-source accounting for small books."),
    lang: meta.code,
    dir: meta.dir,
    start_url: "./",
    scope: "./",
    display: "standalone",
    background_color: "#f7f3ea",
    theme_color: "#f7f3ea",
    categories: ["finance", "productivity", "business"],
    icons: [
      { src: "icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    share_target: {
      action: "./#/settings",
      method: "GET",
      params: { title: "title", text: "text", url: "url" },
    },
    screenshots: [
      { src: "screenshots/dashboard-light.png", sizes: "1280x900", type: "image/png", form_factor: "wide", label: L("Ledgink dashboard, light theme") },
      { src: "screenshots/dashboard-dark.png", sizes: "1280x800", type: "image/png", form_factor: "wide", label: L("Ledgink dashboard, dark theme") },
    ],
    shortcuts: [
      { name: L("New journal entry"), url: "./#/journal" },
      { name: L("Banking"), url: "./#/bank" },
      { name: L("Reports"), url: "./#/reports" },
    ],
  };
}

/** Store the localised manifest where the service worker serves
 *  it. Progressive: without Cache Storage the static manifest
 *  simply stays in effect. */
export async function storeLocalisedManifest(locale: string): Promise<void> {
  try {
    if (typeof caches === "undefined") return;
    const cache = await caches.open(MANIFEST_CACHE);
    await cache.put(MANIFEST_KEY, new Response(JSON.stringify(buildManifest(locale)), {
      headers: { "Content-Type": "application/manifest+json" },
    }));
  } catch {
    // Static manifest fallback stands.
  }
}
