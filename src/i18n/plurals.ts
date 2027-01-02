// SPDX-License-Identifier: Apache-2.0
// Plural messages selected with Intl.PluralRules, so each language
// uses its own categories (Arabic zero/one/two/few/many/other,
// Indonesian/Malay other only) instead of an English one/other
// ternary at the call site. Forms are templates with a {count}
// hole filled by the locale-formatted count. Translations are in
// review; native review is never claimed before it happens.
import { fill, intlLocale } from "./catalog";
export type PluralCategory = "zero" | "one" | "two" | "few" | "many" | "other";
type Forms = Partial<Record<PluralCategory, string>> & { other: string };
export const pluralMessages = {
 "attachments": {
  "en-AU": {
   "one": "{count} attachment",
   "other": "{count} attachments"
  },
  "ur-PK": {
   "one": "{count} منسلکہ",
   "other": "{count} منسلکات"
  },
  "ar-AE": {
   "zero": "لا مرفقات",
   "one": "مرفق واحد",
   "two": "مرفقان",
   "few": "{count} مرفقات",
   "many": "{count} مرفقاً",
   "other": "{count} مرفق"
  },
  "hi-IN": {
   "one": "{count} संलग्नक",
   "other": "{count} संलग्नक"
  },
  "id-ID": {
   "other": "{count} lampiran"
  },
  "ms-MY": {
   "other": "{count} lampiran"
  },
  "es-ES": {
   "one": "{count} archivo adjunto",
   "many": "{count} archivos adjuntos",
   "other": "{count} archivos adjuntos"
  },
  "fr-FR": {
   "one": "{count} pièce jointe",
   "many": "{count} pièces jointes",
   "other": "{count} pièces jointes"
  },
  "de-DE": {
   "one": "{count} Anhang",
   "other": "{count} Anhänge"
  },
  "pt-BR": {
   "one": "{count} anexo",
   "many": "{count} anexos",
   "other": "{count} anexos"
  }
 },
 "lines": {
  "en-AU": {
   "one": "{count} line",
   "other": "{count} lines"
  },
  "ur-PK": {
   "one": "{count} لائن",
   "other": "{count} لائنز"
  },
  "ar-AE": {
   "zero": "لا بنود",
   "one": "بند واحد",
   "two": "بندان",
   "few": "{count} بنود",
   "many": "{count} بنداً",
   "other": "{count} بند"
  },
  "hi-IN": {
   "one": "{count} पंक्ति",
   "other": "{count} पंक्तियाँ"
  },
  "id-ID": {
   "other": "{count} baris"
  },
  "ms-MY": {
   "other": "{count} baris"
  },
  "es-ES": {
   "one": "{count} línea",
   "many": "{count} líneas",
   "other": "{count} líneas"
  },
  "fr-FR": {
   "one": "{count} ligne",
   "many": "{count} lignes",
   "other": "{count} lignes"
  },
  "de-DE": {
   "one": "{count} Zeile",
   "other": "{count} Zeilen"
  },
  "pt-BR": {
   "one": "{count} linha",
   "many": "{count} linhas",
   "other": "{count} linhas"
  }
 },
 "draftsRemain": {
  "en-AU": {
   "one": "{count} draft remains",
   "other": "{count} drafts remain"
  },
  "ur-PK": {
   "one": "{count} مسودہ باقی ہے",
   "other": "{count} مسودے باقی ہیں"
  },
  "ar-AE": {
   "zero": "لا مسودات متبقية",
   "one": "تبقى مسودة واحدة",
   "two": "تبقى مسودتان",
   "few": "تبقى {count} مسودات",
   "many": "تبقى {count} مسودة",
   "other": "تبقى {count} مسودة"
  },
  "hi-IN": {
   "one": "{count} मसौदा बाकी है",
   "other": "{count} मसौदे बाकी हैं"
  },
  "id-ID": {
   "other": "{count} draf tersisa"
  },
  "ms-MY": {
   "other": "{count} draf berbaki"
  },
  "es-ES": {
   "one": "Queda {count} borrador",
   "many": "Quedan {count} borradores",
   "other": "Quedan {count} borradores"
  },
  "fr-FR": {
   "one": "Il reste {count} brouillon",
   "many": "Il reste {count} brouillons",
   "other": "Il reste {count} brouillons"
  },
  "de-DE": {
   "one": "{count} Entwurf verbleibt",
   "other": "{count} Entwürfe verbleiben"
  },
  "pt-BR": {
   "one": "Resta {count} rascunho",
   "many": "Restam {count} rascunhos",
   "other": "Restam {count} rascunhos"
  }
 },
 "unmatched": {
  "en-AU": {
   "one": "{count} unmatched",
   "other": "{count} unmatched"
  },
  "ur-PK": {
   "one": "{count} غیر ملا",
   "other": "{count} غیر ملے"
  },
  "ar-AE": {
   "zero": "لا غير مطابق",
   "one": "{count} غير مطابق",
   "two": "{count} غير مطابقان",
   "few": "{count} غير مطابقة",
   "many": "{count} غير مطابقاً",
   "other": "{count} غير مطابق"
  },
  "hi-IN": {
   "one": "{count} बेमेल",
   "other": "{count} बेमेल"
  },
  "id-ID": {
   "other": "{count} tidak cocok"
  },
  "ms-MY": {
   "other": "{count} tidak sepadan"
  },
  "es-ES": {
   "one": "{count} sin conciliar",
   "many": "{count} sin conciliar",
   "other": "{count} sin conciliar"
  },
  "fr-FR": {
   "one": "{count} non rapproché",
   "many": "{count} non rapprochés",
   "other": "{count} non rapprochés"
  },
  "de-DE": {
   "one": "{count} nicht abgeglichen",
   "other": "{count} nicht abgeglichen"
  },
  "pt-BR": {
   "one": "{count} não conciliado",
   "many": "{count} não conciliados",
   "other": "{count} não conciliados"
  }
 },
 "overdue": {
  "en-AU": {
   "one": "{count} overdue",
   "other": "{count} overdue"
  },
  "ur-PK": {
   "one": "{count} زائد المیعاد",
   "other": "{count} زائد المیعاد"
  },
  "ar-AE": {
   "zero": "لا متأخر",
   "one": "{count} متأخر",
   "two": "{count} متأخران",
   "few": "{count} متأخرة",
   "many": "{count} متأخراً",
   "other": "{count} متأخر"
  },
  "hi-IN": {
   "one": "{count} अतिदेय",
   "other": "{count} अतिदेय"
  },
  "id-ID": {
   "other": "{count} lewat jatuh tempo"
  },
  "ms-MY": {
   "other": "{count} tertunggak"
  },
  "es-ES": {
   "one": "{count} vencido",
   "many": "{count} vencidos",
   "other": "{count} vencidos"
  },
  "fr-FR": {
   "one": "{count} en retard",
   "many": "{count} en retard",
   "other": "{count} en retard"
  },
  "de-DE": {
   "one": "{count} überfällig",
   "other": "{count} überfällig"
  },
  "pt-BR": {
   "one": "{count} vencido",
   "many": "{count} vencidos",
   "other": "{count} vencidos"
  }
 },
 "payments": {
  "en-AU": {
   "one": "{count} payment · total",
   "other": "{count} payments · total"
  },
  "ur-PK": {
   "one": "{count} ادائیگی · کل",
   "other": "{count} ادائیگیاں · کل"
  },
  "ar-AE": {
   "zero": "لا دفعات · الإجمالي",
   "one": "دفعة واحدة · الإجمالي",
   "two": "دفعتان · الإجمالي",
   "few": "{count} دفعات · الإجمالي",
   "many": "{count} دفعة · الإجمالي",
   "other": "{count} دفعة · الإجمالي"
  },
  "hi-IN": {
   "one": "{count} भुगतान · कुल",
   "other": "{count} भुगतान · कुल"
  },
  "id-ID": {
   "other": "{count} pembayaran · total"
  },
  "ms-MY": {
   "other": "{count} pembayaran · jumlah"
  },
  "es-ES": {
   "one": "{count} pago · total",
   "many": "{count} pagos · total",
   "other": "{count} pagos · total"
  },
  "fr-FR": {
   "one": "{count} paiement · total",
   "many": "{count} paiements · total",
   "other": "{count} paiements · total"
  },
  "de-DE": {
   "one": "{count} Zahlung · gesamt",
   "other": "{count} Zahlungen · gesamt"
  },
  "pt-BR": {
   "one": "{count} pagamento · total",
   "many": "{count} pagamentos · total",
   "other": "{count} pagamentos · total"
  }
 },
 "auditEntries": {
  "en-AU": {
   "one": "Download audit CSV ({count} entry)",
   "other": "Download audit CSV ({count} entries)"
  },
  "ur-PK": {
   "one": "آڈٹ CSV ڈاؤن لوڈ کریں ({count} اندراج)",
   "other": "آڈٹ CSV ڈاؤن لوڈ کریں ({count} اندراجات)"
  },
  "ar-AE": {
   "zero": "تنزيل CSV للتدقيق (لا قيود)",
   "one": "تنزيل CSV للتدقيق (قيد واحد)",
   "two": "تنزيل CSV للتدقيق (قيدان)",
   "few": "تنزيل CSV للتدقيق ({count} قيود)",
   "many": "تنزيل CSV للتدقيق ({count} قيداً)",
   "other": "تنزيل CSV للتدقيق ({count} قيد)"
  },
  "hi-IN": {
   "one": "ऑडिट CSV डाउनलोड करें ({count} प्रविष्टि)",
   "other": "ऑडिट CSV डाउनलोड करें ({count} प्रविष्टियाँ)"
  },
  "id-ID": {
   "other": "Unduh CSV audit ({count} entri)"
  },
  "ms-MY": {
   "other": "Muat turun CSV audit ({count} catatan)"
  },
  "es-ES": {
   "one": "Descargar CSV de auditoría ({count} asiento)",
   "many": "Descargar CSV de auditoría ({count} asientos)",
   "other": "Descargar CSV de auditoría ({count} asientos)"
  },
  "fr-FR": {
   "one": "Télécharger le CSV d'audit ({count} entrée)",
   "many": "Télécharger le CSV d'audit ({count} entrées)",
   "other": "Télécharger le CSV d'audit ({count} entrées)"
  },
  "de-DE": {
   "one": "Audit-CSV herunterladen ({count} Eintrag)",
   "other": "Audit-CSV herunterladen ({count} Einträge)"
  },
  "pt-BR": {
   "one": "Baixar CSV de auditoria ({count} lançamento)",
   "many": "Baixar CSV de auditoria ({count} lançamentos)",
   "other": "Baixar CSV de auditoria ({count} lançamentos)"
  }
 },
 "activityEvents": {
  "en-AU": {
   "one": "Download activity CSV ({count} event)",
   "other": "Download activity CSV ({count} events)"
  },
  "ur-PK": {
   "one": "سرگرمی CSV ڈاؤن لوڈ کریں ({count} واقعہ)",
   "other": "سرگرمی CSV ڈاؤن لوڈ کریں ({count} واقعات)"
  },
  "ar-AE": {
   "zero": "تنزيل CSV للنشاط (لا أحداث)",
   "one": "تنزيل CSV للنشاط (حدث واحد)",
   "two": "تنزيل CSV للنشاط (حدثان)",
   "few": "تنزيل CSV للنشاط ({count} أحداث)",
   "many": "تنزيل CSV للنشاط ({count} حدثاً)",
   "other": "تنزيل CSV للنشاط ({count} حدث)"
  },
  "hi-IN": {
   "one": "गतिविधि CSV डाउनलोड करें ({count} घटना)",
   "other": "गतिविधि CSV डाउनलोड करें ({count} घटनाएँ)"
  },
  "id-ID": {
   "other": "Unduh CSV aktivitas ({count} peristiwa)"
  },
  "ms-MY": {
   "other": "Muat turun CSV aktiviti ({count} peristiwa)"
  },
  "es-ES": {
   "one": "Descargar CSV de actividad ({count} evento)",
   "many": "Descargar CSV de actividad ({count} eventos)",
   "other": "Descargar CSV de actividad ({count} eventos)"
  },
  "fr-FR": {
   "one": "Télécharger le CSV d'activité ({count} événement)",
   "many": "Télécharger le CSV d'activité ({count} événements)",
   "other": "Télécharger le CSV d'activité ({count} événements)"
  },
  "de-DE": {
   "one": "Aktivitäts-CSV herunterladen ({count} Ereignis)",
   "other": "Aktivitäts-CSV herunterladen ({count} Ereignisse)"
  },
  "pt-BR": {
   "one": "Baixar CSV de atividades ({count} evento)",
   "many": "Baixar CSV de atividades ({count} eventos)",
   "other": "Baixar CSV de atividades ({count} eventos)"
  }
 },
 "cellErrors": {
  "en-AU": {
   "one": "{count} cell error, shown below. Nothing applies until you confirm.",
   "other": "{count} cell errors, shown below. Nothing applies until you confirm."
  },
  "ur-PK": {
   "one": "{count} سیل خرابی، نیچے دکھائی گئی ہے۔ تصدیق تک کچھ لاگو نہیں ہوگا۔",
   "other": "{count} سیل خرابیاں، نیچے دکھائی گئی ہیں۔ تصدیق تک کچھ لاگو نہیں ہوگا۔"
  },
  "ar-AE": {
   "zero": "لا أخطاء في الخلايا.",
   "one": "خطأ واحد في خلية، موضح أدناه. لن يُطبَّق أي شيء حتى تؤكد.",
   "two": "خطآن في الخلايا، موضحان أدناه. لن يُطبَّق أي شيء حتى تؤكد.",
   "few": "{count} أخطاء في الخلايا، موضحة أدناه. لن يُطبَّق أي شيء حتى تؤكد.",
   "many": "{count} خطأ في الخلايا، موضح أدناه. لن يُطبَّق أي شيء حتى تؤكد.",
   "other": "{count} خطأ في الخلايا، موضح أدناه. لن يُطبَّق أي شيء حتى تؤكد."
  },
  "hi-IN": {
   "one": "{count} सेल त्रुटि, नीचे दिखाई गई है। आपके पुष्टि करने तक कुछ भी लागू नहीं होगा।",
   "other": "{count} सेल त्रुटियाँ, नीचे दिखाई गई हैं। आपके पुष्टि करने तक कुछ भी लागू नहीं होगा।"
  },
  "id-ID": {
   "other": "{count} kesalahan sel, ditampilkan di bawah. Tidak ada yang diterapkan sampai Anda mengonfirmasi."
  },
  "ms-MY": {
   "other": "{count} ralat sel, ditunjukkan di bawah. Tiada apa-apa yang digunakan sehingga anda mengesahkan."
  },
  "es-ES": {
   "one": "{count} error en celdas, mostrado a continuación. Nada se aplica hasta que confirme.",
   "many": "{count} errores en celdas, mostrados a continuación. Nada se aplica hasta que confirme.",
   "other": "{count} errores en celdas, mostrados a continuación. Nada se aplica hasta que confirme."
  },
  "fr-FR": {
   "one": "{count} erreur de cellule, affichée ci-dessous. Rien ne s’applique avant votre confirmation.",
   "many": "{count} erreurs de cellules, affichées ci-dessous. Rien ne s’applique avant votre confirmation.",
   "other": "{count} erreurs de cellules, affichées ci-dessous. Rien ne s’applique avant votre confirmation."
  },
  "de-DE": {
   "one": "{count} Zellfehler, unten angezeigt. Nichts wird übernommen, bis Sie bestätigen.",
   "other": "{count} Zellfehler, unten angezeigt. Nichts wird übernommen, bis Sie bestätigen."
  },
  "pt-BR": {
   "one": "{count} erro de célula, mostrado abaixo. Nada é aplicado até você confirmar.",
   "many": "{count} erros de célula, mostrados abaixo. Nada é aplicado até você confirmar.",
   "other": "{count} erros de célula, mostrados abaixo. Nada é aplicado até você confirmar."
  }
 },
 "unmatchedReview": {
  "en-AU": {
   "one": "{count} unmatched line needs review. Difference is ledger bank minus this statement total, so opening balance and entries outside the statement period sit in it.",
   "other": "{count} unmatched lines need review. Difference is ledger bank minus this statement total, so opening balance and entries outside the statement period sit in it."
  },
  "ur-PK": {
   "one": "{count} غیر ملی لائن کو جائزہ چاہیے۔ فرق لیجر بینک منفی اس اسٹیٹمنٹ کل ہے، اس لیے ابتدائی بیلنس اور اسٹیٹمنٹ مدت سے باہر اندراجات اسی میں ہیں۔",
   "other": "{count} غیر ملی لائنز کو جائزہ چاہیے۔ فرق لیجر بینک منفی اس اسٹیٹمنٹ کل ہے، اس لیے ابتدائی بیلنس اور اسٹیٹمنٹ مدت سے باہر اندراجات اسی میں ہیں۔"
  },
  "ar-AE": {
   "zero": "لا أسطر غير مطابقة تحتاج إلى مراجعة. الفرق هو رصيد البنك في دفتر الأستاذ ناقص إجمالي هذا الكشف، لذا يشمل الرصيد الافتتاحي والقيود خارج فترة الكشف.",
   "one": "سطر واحد غير مطابق يحتاج إلى مراجعة. الفرق هو رصيد البنك في دفتر الأستاذ ناقص إجمالي هذا الكشف، لذا يشمل الرصيد الافتتاحي والقيود خارج فترة الكشف.",
   "two": "سطران غير مطابقان يحتاجان إلى مراجعة. الفرق هو رصيد البنك في دفتر الأستاذ ناقص إجمالي هذا الكشف، لذا يشمل الرصيد الافتتاحي والقيود خارج فترة الكشف.",
   "few": "{count} أسطر غير مطابقة تحتاج إلى مراجعة. الفرق هو رصيد البنك في دفتر الأستاذ ناقص إجمالي هذا الكشف، لذا يشمل الرصيد الافتتاحي والقيود خارج فترة الكشف.",
   "many": "{count} سطراً غير مطابق يحتاج إلى مراجعة. الفرق هو رصيد البنك في دفتر الأستاذ ناقص إجمالي هذا الكشف، لذا يشمل الرصيد الافتتاحي والقيود خارج فترة الكشف.",
   "other": "{count} سطر غير مطابق يحتاج إلى مراجعة. الفرق هو رصيد البنك في دفتر الأستاذ ناقص إجمالي هذا الكشف، لذا يشمل الرصيد الافتتاحي والقيود خارج فترة الكشف."
  },
  "hi-IN": {
   "one": "{count} बेमेल लाइन की समीक्षा आवश्यक है। अंतर खाता-बही के बैंक शेष में से इस विवरण का कुल घटाकर है, इसलिए इसमें प्रारंभिक शेष और विवरण अवधि से बाहर की प्रविष्टियाँ शामिल हैं।",
   "other": "{count} बेमेल लाइनों की समीक्षा आवश्यक है। अंतर खाता-बही के बैंक शेष में से इस विवरण का कुल घटाकर है, इसलिए इसमें प्रारंभिक शेष और विवरण अवधि से बाहर की प्रविष्टियाँ शामिल हैं।"
  },
  "id-ID": {
   "other": "{count} baris yang tidak cocok perlu ditinjau. Selisih adalah bank di buku besar dikurangi total rekening koran ini, jadi saldo awal dan entri di luar periode rekening koran termasuk di dalamnya."
  },
  "ms-MY": {
   "other": "{count} baris tidak sepadan perlu disemak. Perbezaan ialah bank lejar ditolak jumlah penyata ini, jadi baki pembuka dan catatan di luar tempoh penyata termasuk dalamnya."
  },
  "es-ES": {
   "one": "{count} línea sin conciliar necesita revisión. La diferencia es el banco según el mayor menos el total de este extracto, por lo que incluye el saldo inicial y los asientos fuera del periodo del extracto.",
   "many": "{count} líneas sin conciliar necesitan revisión. La diferencia es el banco según el mayor menos el total de este extracto, por lo que incluye el saldo inicial y los asientos fuera del periodo del extracto.",
   "other": "{count} líneas sin conciliar necesitan revisión. La diferencia es el banco según el mayor menos el total de este extracto, por lo que incluye el saldo inicial y los asientos fuera del periodo del extracto."
  },
  "fr-FR": {
   "one": "{count} ligne non rapprochée à vérifier. La différence correspond au solde bancaire du grand livre moins le total de ce relevé ; le solde d'ouverture et les écritures hors de la période du relevé y sont donc inclus.",
   "many": "{count} lignes non rapprochées à vérifier. La différence correspond au solde bancaire du grand livre moins le total de ce relevé ; le solde d'ouverture et les écritures hors de la période du relevé y sont donc inclus.",
   "other": "{count} lignes non rapprochées à vérifier. La différence correspond au solde bancaire du grand livre moins le total de ce relevé ; le solde d'ouverture et les écritures hors de la période du relevé y sont donc inclus."
  },
  "de-DE": {
   "one": "{count} nicht zugeordnete Zeile muss geprüft werden. Die Differenz entspricht dem Bankkonto laut Hauptbuch abzüglich der Gesamtsumme dieses Auszugs; Eröffnungssaldo und Buchungen außerhalb des Auszugszeitraums sind daher darin enthalten.",
   "other": "{count} nicht zugeordnete Zeilen müssen geprüft werden. Die Differenz entspricht dem Bankkonto laut Hauptbuch abzüglich der Gesamtsumme dieses Auszugs; Eröffnungssaldo und Buchungen außerhalb des Auszugszeitraums sind daher darin enthalten."
  },
  "pt-BR": {
   "one": "{count} linha não conciliada precisa de revisão. A diferença é o banco no razão menos o total deste extrato, portanto inclui o saldo inicial e os lançamentos fora do período do extrato.",
   "many": "{count} linhas não conciliadas precisam de revisão. A diferença é o banco no razão menos o total deste extrato, portanto inclui o saldo inicial e os lançamentos fora do período do extrato.",
   "other": "{count} linhas não conciliadas precisam de revisão. A diferença é o banco no razão menos o total deste extrato, portanto inclui o saldo inicial e os lançamentos fora do período do extrato."
  }
 }
} as const satisfies Record<string, Record<string, Forms>>;

export type PluralId = keyof typeof pluralMessages;
const rules = new Map<string, Intl.PluralRules>();
export function pluralCategory(locale: string, count: number): PluralCategory {
  let rule = rules.get(locale);
  if (!rule) { rule = new Intl.PluralRules(intlLocale(locale)); rules.set(locale, rule); }
  return rule.select(count) as PluralCategory;
}
/** Count message in the interface language's plural form. */
export function pluralText(locale: string, count: number, id: PluralId, vars: Record<string, string | number> = {}): string {
  const byLocale = pluralMessages[id] as Record<string, Forms>;
  const forms = byLocale[locale] ?? byLocale["en-AU"]!;
  const template = forms[pluralCategory(locale, count)] ?? forms.other;
  const formatted = new Intl.NumberFormat(intlLocale(locale)).format(count);
  return fill(template, { count: formatted, ...vars });
}
