// SPDX-License-Identifier: Apache-2.0
// Locale registry: adding a language is data, not code. Each entry
// carries direction and the Intl locale used for number, date and
// currency formatting. Dictionaries live one file per locale under dict/ and load on demand; strings
// without a translation fall back to English, never to a blank.
export interface LocaleMeta {
  code: string; label: string; englishName: string;
  dir: "ltr" | "rtl"; intl: string;
}
export const LOCALES: LocaleMeta[] = [
  { code: "en-AU", label: "English (AU)", englishName: "English", dir: "ltr", intl: "en-AU" },
  { code: "ur-PK", label: "اردو (PK)", englishName: "Urdu", dir: "rtl", intl: "ur-PK-u-nu-latn" },
  { code: "ar-AE", label: "العربية (AE)", englishName: "Arabic", dir: "rtl", intl: "ar-AE-u-nu-latn" },
  { code: "hi-IN", label: "हिन्दी (IN)", englishName: "Hindi", dir: "ltr", intl: "hi-IN" },
  { code: "id-ID", label: "Bahasa Indonesia", englishName: "Indonesian", dir: "ltr", intl: "id-ID" },
  { code: "ms-MY", label: "Bahasa Melayu", englishName: "Malay", dir: "ltr", intl: "ms-MY" },
  { code: "es-ES", label: "Español", englishName: "Spanish", dir: "ltr", intl: "es-ES" },
  { code: "fr-FR", label: "Français", englishName: "French", dir: "ltr", intl: "fr-FR" },
  { code: "de-DE", label: "Deutsch", englishName: "German", dir: "ltr", intl: "de-DE" },
  { code: "pt-BR", label: "Português (BR)", englishName: "Portuguese", dir: "ltr", intl: "pt-BR" },
];
export const localeMeta = (code: string): LocaleMeta =>
  LOCALES.find((l) => l.code === code) ?? LOCALES[0]!;
export const isRtlLocale = (code: string) => localeMeta(code).dir === "rtl";
export const isKnownLocale = (code: string) => LOCALES.some((l) => l.code === code);
