// SPDX-License-Identifier: Apache-2.0
// Language dictionaries live one file per locale under dict/ and load
// on demand when that language is selected, so the initial bundle
// carries no dictionary the reader did not choose. Loaded strings are
// registered here for the synchronous L() lookup in catalog.ts;
// missing strings fall back to English, never to a blank. Coverage
// grows per language; native review is tracked in the roadmap and
// never claimed before it happens.
export const loadedDictionaries: Record<string, Record<string, string>> = {};

const loaders: Record<string, () => Promise<{ default: Record<string, string> }>> = {
  "ar-AE": () => import("./dict/ar-AE"),
  "hi-IN": () => import("./dict/hi-IN"),
  "id-ID": () => import("./dict/id-ID"),
  "ms-MY": () => import("./dict/ms-MY"),
  "es-ES": () => import("./dict/es-ES"),
  "fr-FR": () => import("./dict/fr-FR"),
  "de-DE": () => import("./dict/de-DE"),
  "pt-BR": () => import("./dict/pt-BR"),
};

export const dictionaryLocales = Object.keys(loaders);

/** Load and register one locale dictionary. English and Urdu are
 *  built in; unknown locales resolve to an empty dictionary. */
export async function loadDictionary(locale: string): Promise<Record<string, string>> {
  const existing = loadedDictionaries[locale];
  if (existing) return existing;
  const loader = loaders[locale];
  if (!loader) return {};
  const dictionary = (await loader()).default;
  loadedDictionaries[locale] = dictionary;
  return dictionary;
}
