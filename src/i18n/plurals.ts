// SPDX-License-Identifier: Apache-2.0
import { numberFormat } from "../core/intl-cache";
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
 },
 "pastedRows": {
  "en-AU": {
   "one": "Pasted {count} row",
   "other": "Pasted {count} rows"
  },
  "ur-PK": {
   "one": "{count} قطار پیسٹ کر دی گئی",
   "other": "{count} قطاریں پیسٹ کر دی گئیں"
  },
  "ar-AE": {
   "few": "تم لصق {count} صفوف",
   "many": "تم لصق {count} صفًا",
   "one": "تم لصق صف واحد",
   "other": "تم لصق {count} صف",
   "two": "تم لصق صفين",
   "zero": "لم يتم لصق أي صف"
  },
  "hi-IN": {
   "one": "{count} पंक्ति चिपकाई गई",
   "other": "{count} पंक्तियाँ चिपकाई गईं"
  },
  "id-ID": {
   "other": "{count} baris ditempel"
  },
  "ms-MY": {
   "other": "{count} baris ditampal"
  },
  "es-ES": {
   "many": "Se pegaron {count} filas",
   "one": "Se pegó {count} fila",
   "other": "Se pegaron {count} filas"
  },
  "fr-FR": {
   "many": "{count} lignes collées",
   "one": "{count} ligne collée",
   "other": "{count} lignes collées"
  },
  "de-DE": {
   "one": "{count} Zeile eingefügt",
   "other": "{count} Zeilen eingefügt"
  },
  "pt-BR": {
   "many": "{count} de linhas coladas",
   "one": "{count} linha colada",
   "other": "{count} linhas coladas"
  }
 },
 "bankLinesImported": {
  "en-AU": {
   "one": "Imported {count} bank line ({format})",
   "other": "Imported {count} bank lines ({format})"
  },
  "ur-PK": {
   "one": "{count} بینک لائن درآمد ہوئی ({format})",
   "other": "{count} بینک لائنز درآمد ہوئیں ({format})"
  },
  "ar-AE": {
   "few": "تم استيراد {count} سطور بنكية ({format})",
   "many": "تم استيراد {count} سطرًا بنكيًا ({format})",
   "one": "تم استيراد سطر بنكي واحد ({format})",
   "other": "تم استيراد {count} سطر بنكي ({format})",
   "two": "تم استيراد سطرين بنكيين ({format})",
   "zero": "لم يتم استيراد أي سطر بنكي ({format})"
  },
  "hi-IN": {
   "one": "{count} बैंक पंक्ति आयात की गई ({format})",
   "other": "{count} बैंक पंक्तियाँ आयात की गईं ({format})"
  },
  "id-ID": {
   "other": "{count} baris bank diimpor ({format})"
  },
  "ms-MY": {
   "other": "{count} baris bank diimport ({format})"
  },
  "es-ES": {
   "many": "Se importaron {count} líneas bancarias ({format})",
   "one": "Se importó {count} línea bancaria ({format})",
   "other": "Se importaron {count} líneas bancarias ({format})"
  },
  "fr-FR": {
   "many": "{count} lignes bancaires importées ({format})",
   "one": "{count} ligne bancaire importée ({format})",
   "other": "{count} lignes bancaires importées ({format})"
  },
  "de-DE": {
   "one": "{count} Bankzeile importiert ({format})",
   "other": "{count} Bankzeilen importiert ({format})"
  },
  "pt-BR": {
   "many": "{count} de linhas bancárias importadas ({format})",
   "one": "{count} linha bancária importada ({format})",
   "other": "{count} linhas bancárias importadas ({format})"
  }
 },
 "payrollPosted": {
  "en-AU": {
   "one": "Payroll {period} posted for {count} employee, entry #{seq}",
   "other": "Payroll {period} posted for {count} employees, entry #{seq}"
  },
  "ur-PK": {
   "one": "پے رول {period} {count} ملازم کے لیے پوسٹ ہوا، اندراج #{seq}",
   "other": "پے رول {period} {count} ملازمین کے لیے پوسٹ ہوا، اندراج #{seq}"
  },
  "ar-AE": {
   "few": "تم ترحيل رواتب {period} لـ {count} موظفين، القيد #{seq}",
   "many": "تم ترحيل رواتب {period} لـ {count} موظفًا، القيد #{seq}",
   "one": "تم ترحيل رواتب {period} لموظف واحد، القيد #{seq}",
   "other": "تم ترحيل رواتب {period} لـ {count} موظف، القيد #{seq}",
   "two": "تم ترحيل رواتب {period} لموظفين اثنين، القيد #{seq}",
   "zero": "تم ترحيل رواتب {period} دون أي موظف، القيد #{seq}"
  },
  "hi-IN": {
   "one": "{period} का वेतन {count} कर्मचारी के लिए पोस्ट किया गया, प्रविष्टि #{seq}",
   "other": "{period} का वेतन {count} कर्मचारियों के लिए पोस्ट किया गया, प्रविष्टि #{seq}"
  },
  "id-ID": {
   "other": "Penggajian {period} diposting untuk {count} karyawan, entri #{seq}"
  },
  "ms-MY": {
   "other": "Penggajian {period} diposkan untuk {count} pekerja, entri #{seq}"
  },
  "es-ES": {
   "many": "Nómina {period} registrada para {count} empleados, asiento #{seq}",
   "one": "Nómina {period} registrada para {count} empleado, asiento #{seq}",
   "other": "Nómina {period} registrada para {count} empleados, asiento #{seq}"
  },
  "fr-FR": {
   "many": "Paie {period} comptabilisée pour {count} employés, écriture #{seq}",
   "one": "Paie {period} comptabilisée pour {count} employé, écriture #{seq}",
   "other": "Paie {period} comptabilisée pour {count} employés, écriture #{seq}"
  },
  "de-DE": {
   "one": "Lohnabrechnung {period} für {count} Mitarbeiter gebucht, Buchung #{seq}",
   "other": "Lohnabrechnung {period} für {count} Mitarbeiter gebucht, Buchung #{seq}"
  },
  "pt-BR": {
   "many": "Folha de pagamento {period} lançada para {count} de funcionários, lançamento #{seq}",
   "one": "Folha de pagamento {period} lançada para {count} funcionário, lançamento #{seq}",
   "other": "Folha de pagamento {period} lançada para {count} funcionários, lançamento #{seq}"
  }
 },
 "accountsImported": {
  "en-AU": {
   "one": "{count} account imported",
   "other": "{count} accounts imported"
  },
  "ur-PK": {
   "one": "{count} کھاتہ درآمد ہوا",
   "other": "{count} کھاتے درآمد ہوئے"
  },
  "ar-AE": {
   "few": "تم استيراد {count} حسابات",
   "many": "تم استيراد {count} حسابًا",
   "one": "تم استيراد حساب واحد",
   "other": "تم استيراد {count} حساب",
   "two": "تم استيراد حسابين",
   "zero": "لم يتم استيراد أي حساب"
  },
  "hi-IN": {
   "one": "{count} खाता आयात किया गया",
   "other": "{count} खाते आयात किए गए"
  },
  "id-ID": {
   "other": "{count} akun diimpor"
  },
  "ms-MY": {
   "other": "{count} akaun diimport"
  },
  "es-ES": {
   "many": "{count} cuentas importadas",
   "one": "{count} cuenta importada",
   "other": "{count} cuentas importadas"
  },
  "fr-FR": {
   "many": "{count} comptes importés",
   "one": "{count} compte importé",
   "other": "{count} comptes importés"
  },
  "de-DE": {
   "one": "{count} Konto importiert",
   "other": "{count} Konten importiert"
  },
  "pt-BR": {
   "many": "{count} de contas importadas",
   "one": "{count} conta importada",
   "other": "{count} contas importadas"
  }
 },
 "journalLoaded": {
  "en-AU": {
   "one": "{source} journal loaded as draft: {count} line",
   "other": "{source} journal loaded as draft: {count} lines"
  },
  "ur-PK": {
   "one": "{source} جرنل مسودے کے طور پر لوڈ ہوا: {count} لائن",
   "other": "{source} جرنل مسودے کے طور پر لوڈ ہوا: {count} لائنز"
  },
  "ar-AE": {
   "few": "تم تحميل يومية {source} كمسودة: {count} سطور",
   "many": "تم تحميل يومية {source} كمسودة: {count} سطرًا",
   "one": "تم تحميل يومية {source} كمسودة: سطر واحد",
   "other": "تم تحميل يومية {source} كمسودة: {count} سطر",
   "two": "تم تحميل يومية {source} كمسودة: سطران",
   "zero": "تم تحميل يومية {source} كمسودة: بدون أي سطر"
  },
  "hi-IN": {
   "one": "{source} जर्नल ड्राफ्ट के रूप में लोड किया गया: {count} पंक्ति",
   "other": "{source} जर्नल ड्राफ्ट के रूप में लोड किया गया: {count} पंक्तियाँ"
  },
  "id-ID": {
   "other": "Jurnal {source} dimuat sebagai draf: {count} baris"
  },
  "ms-MY": {
   "other": "Jurnal {source} dimuatkan sebagai draf: {count} baris"
  },
  "es-ES": {
   "many": "Diario {source} cargado como borrador: {count} líneas",
   "one": "Diario {source} cargado como borrador: {count} línea",
   "other": "Diario {source} cargado como borrador: {count} líneas"
  },
  "fr-FR": {
   "many": "Journal {source} chargé en brouillon : {count} lignes",
   "one": "Journal {source} chargé en brouillon : {count} ligne",
   "other": "Journal {source} chargé en brouillon : {count} lignes"
  },
  "de-DE": {
   "one": "Journal {source} als Entwurf geladen: {count} Zeile",
   "other": "Journal {source} als Entwurf geladen: {count} Zeilen"
  },
  "pt-BR": {
   "many": "Diário {source} carregado como rascunho: {count} de linhas",
   "one": "Diário {source} carregado como rascunho: {count} linha",
   "other": "Diário {source} carregado como rascunho: {count} linhas"
  }
 },
 "journalLoadedDated": {
  "en-AU": {
   "one": "{source} journal loaded as draft: {count} line, {date}",
   "other": "{source} journal loaded as draft: {count} lines, {date}"
  },
  "ur-PK": {
   "one": "{source} جرنل مسودے کے طور پر لوڈ ہوا: {count} لائن، {date}",
   "other": "{source} جرنل مسودے کے طور پر لوڈ ہوا: {count} لائنز، {date}"
  },
  "ar-AE": {
   "few": "تم تحميل يومية {source} كمسودة: {count} سطور، {date}",
   "many": "تم تحميل يومية {source} كمسودة: {count} سطرًا، {date}",
   "one": "تم تحميل يومية {source} كمسودة: سطر واحد، {date}",
   "other": "تم تحميل يومية {source} كمسودة: {count} سطر، {date}",
   "two": "تم تحميل يومية {source} كمسودة: سطران، {date}",
   "zero": "تم تحميل يومية {source} كمسودة: بدون أي سطر، {date}"
  },
  "hi-IN": {
   "one": "{source} जर्नल ड्राफ्ट के रूप में लोड किया गया: {count} पंक्ति, {date}",
   "other": "{source} जर्नल ड्राफ्ट के रूप में लोड किया गया: {count} पंक्तियाँ, {date}"
  },
  "id-ID": {
   "other": "Jurnal {source} dimuat sebagai draf: {count} baris, {date}"
  },
  "ms-MY": {
   "other": "Jurnal {source} dimuatkan sebagai draf: {count} baris, {date}"
  },
  "es-ES": {
   "many": "Diario {source} cargado como borrador: {count} líneas, {date}",
   "one": "Diario {source} cargado como borrador: {count} línea, {date}",
   "other": "Diario {source} cargado como borrador: {count} líneas, {date}"
  },
  "fr-FR": {
   "many": "Journal {source} chargé en brouillon : {count} lignes, {date}",
   "one": "Journal {source} chargé en brouillon : {count} ligne, {date}",
   "other": "Journal {source} chargé en brouillon : {count} lignes, {date}"
  },
  "de-DE": {
   "one": "Journal {source} als Entwurf geladen: {count} Zeile, {date}",
   "other": "Journal {source} als Entwurf geladen: {count} Zeilen, {date}"
  },
  "pt-BR": {
   "many": "Diário {source} carregado como rascunho: {count} de linhas, {date}",
   "one": "Diário {source} carregado como rascunho: {count} linha, {date}",
   "other": "Diário {source} carregado como rascunho: {count} linhas, {date}"
  }
 },
 "recurringDraftsCreated": {
  "en-AU": {
   "one": "{count} recurring invoice draft created",
   "other": "{count} recurring invoice drafts created"
  },
  "ur-PK": {
   "one": "{count} تکراری انوائس ڈرافٹ بن گیا",
   "other": "{count} تکراری انوائس ڈرافٹس بن گئے"
  },
  "ar-AE": {
   "few": "تم إنشاء {count} مسودات فواتير متكررة",
   "many": "تم إنشاء {count} مسودةً لفاتورة متكررة",
   "one": "تم إنشاء مسودة فاتورة متكررة واحدة",
   "other": "تم إنشاء {count} مسودة فاتورة متكررة",
   "two": "تم إنشاء مسودتي فاتورة متكررة",
   "zero": "لم يتم إنشاء أي مسودة فاتورة متكررة"
  },
  "hi-IN": {
   "one": "{count} आवर्ती चालान ड्राफ्ट बनाया गया",
   "other": "{count} आवर्ती चालान ड्राफ्ट बनाए गए"
  },
  "id-ID": {
   "other": "{count} draf faktur berulang dibuat"
  },
  "ms-MY": {
   "other": "{count} draf invois berulang dicipta"
  },
  "es-ES": {
   "many": "{count} borradores de facturas recurrentes creados",
   "one": "{count} borrador de factura recurrente creado",
   "other": "{count} borradores de facturas recurrentes creados"
  },
  "fr-FR": {
   "many": "{count} brouillons de factures récurrentes créés",
   "one": "{count} brouillon de facture récurrente créé",
   "other": "{count} brouillons de factures récurrentes créés"
  },
  "de-DE": {
   "one": "{count} Entwurf einer wiederkehrenden Rechnung erstellt",
   "other": "{count} Entwürfe wiederkehrender Rechnungen erstellt"
  },
  "pt-BR": {
   "many": "{count} de rascunhos de faturas recorrentes criados",
   "one": "{count} rascunho de fatura recorrente criado",
   "other": "{count} rascunhos de faturas recorrentes criados"
  }
 },
 "outboxBuilt": {
  "en-AU": {
   "one": "{count} outbox command built from posted entries. Copy it to the other device for merge review.",
   "other": "{count} outbox commands built from posted entries. Copy them to the other device for merge review."
  },
  "ur-PK": {
   "one": "{count} آؤٹ باکس کمانڈ پوسٹ شدہ اندراجات سے بنی۔ مرج جائزے کے لیے دوسری ڈیوائس پر نقل کریں۔",
   "other": "{count} آؤٹ باکس کمانڈز پوسٹ شدہ اندراجات سے بنیں۔ مرج جائزے کے لیے دوسری ڈیوائس پر نقل کریں۔"
  },
  "ar-AE": {
   "few": "تم بناء {count} أوامر صندوق صادر من القيود المرحّلة. انسخها إلى الجهاز الآخر لمراجعة الدمج.",
   "many": "تم بناء {count} أمرًا لصندوق الصادر من القيود المرحّلة. انسخها إلى الجهاز الآخر لمراجعة الدمج.",
   "one": "تم بناء أمر صندوق صادر واحد من القيود المرحّلة. انسخه إلى الجهاز الآخر لمراجعة الدمج.",
   "other": "تم بناء {count} أمر صندوق صادر من القيود المرحّلة. انسخها إلى الجهاز الآخر لمراجعة الدمج.",
   "two": "تم بناء أمري صندوق صادر من القيود المرحّلة. انسخهما إلى الجهاز الآخر لمراجعة الدمج.",
   "zero": "لم يتم بناء أي أمر صندوق صادر من القيود المرحّلة. لا توجد أوامر لنسخها إلى الجهاز الآخر لمراجعة الدمج."
  },
  "hi-IN": {
   "one": "पोस्ट की गई प्रविष्टियों से {count} आउटबॉक्स कमांड बनाया गया। मर्ज समीक्षा के लिए इसे दूसरे डिवाइस पर कॉपी करें।",
   "other": "पोस्ट की गई प्रविष्टियों से {count} आउटबॉक्स कमांड बनाए गए। मर्ज समीक्षा के लिए उन्हें दूसरे डिवाइस पर कॉपी करें।"
  },
  "id-ID": {
   "other": "{count} perintah kotak keluar dibuat dari entri yang diposting. Salin ke perangkat lain untuk peninjauan penggabungan."
  },
  "ms-MY": {
   "other": "{count} arahan peti keluar dibina daripada entri yang diposkan. Salinnya ke peranti lain untuk semakan penggabungan."
  },
  "es-ES": {
   "many": "{count} comandos de bandeja de salida generados a partir de asientos registrados. Cópielos al otro dispositivo para revisar la fusión.",
   "one": "{count} comando de bandeja de salida generado a partir de asientos registrados. Cópielo al otro dispositivo para revisar la fusión.",
   "other": "{count} comandos de bandeja de salida generados a partir de asientos registrados. Cópielos al otro dispositivo para revisar la fusión."
  },
  "fr-FR": {
   "many": "{count} commandes de boîte d'envoi créées à partir des écritures comptabilisées. Copiez-les sur l'autre appareil pour l'examen de la fusion.",
   "one": "{count} commande de boîte d'envoi créée à partir des écritures comptabilisées. Copiez-la sur l'autre appareil pour l'examen de la fusion.",
   "other": "{count} commandes de boîte d'envoi créées à partir des écritures comptabilisées. Copiez-les sur l'autre appareil pour l'examen de la fusion."
  },
  "de-DE": {
   "one": "{count} Outbox-Befehl aus gebuchten Einträgen erstellt. Kopieren Sie ihn auf das andere Gerät zur Zusammenführungsprüfung.",
   "other": "{count} Outbox-Befehle aus gebuchten Einträgen erstellt. Kopieren Sie sie auf das andere Gerät zur Zusammenführungsprüfung."
  },
  "pt-BR": {
   "many": "{count} de comandos da caixa de saída criados a partir de lançamentos postados. Copie-os para o outro dispositivo para revisão de mesclagem.",
   "one": "{count} comando da caixa de saída criado a partir de lançamentos postados. Copie-o para o outro dispositivo para revisão de mesclagem.",
   "other": "{count} comandos da caixa de saída criados a partir de lançamentos postados. Copie-os para o outro dispositivo para revisão de mesclagem."
  }
 },
 "commandsAccepted": {
  "en-AU": {
   "one": "Paste an incoming command log (JSON array). Each command is reviewed on its own; money conflicts can never be accepted over your local version. {count} command accepted on this device so far.",
   "other": "Paste an incoming command log (JSON array). Each command is reviewed on its own; money conflicts can never be accepted over your local version. {count} commands accepted on this device so far."
  },
  "ur-PK": {
   "one": "آنے والا کمانڈ لاگ چسپاں کریں (JSON array)۔ ہر کمانڈ الگ جانچی جاتی ہے؛ رقم کے تنازعے مقامی نسخے پر کبھی قبول نہیں ہوتے۔ اس ڈیوائس پر اب تک {count} کمانڈ قبول ہوئی۔",
   "other": "آنے والا کمانڈ لاگ چسپاں کریں (JSON array)۔ ہر کمانڈ الگ جانچی جاتی ہے؛ رقم کے تنازعے مقامی نسخے پر کبھی قبول نہیں ہوتے۔ اس ڈیوائس پر اب تک {count} کمانڈز قبول ہوئیں۔"
  },
  "ar-AE": {
   "few": "الصق سجل أوامر واردًا (مصفوفة JSON). تتم مراجعة كل أمر على حدة؛ ولا يمكن أبدًا قبول تعارضات مالية فوق نسختك المحلية. تم قبول {count} أوامر على هذا الجهاز حتى الآن.",
   "many": "الصق سجل أوامر واردًا (مصفوفة JSON). تتم مراجعة كل أمر على حدة؛ ولا يمكن أبدًا قبول تعارضات مالية فوق نسختك المحلية. تم قبول {count} أمرًا على هذا الجهاز حتى الآن.",
   "one": "الصق سجل أوامر واردًا (مصفوفة JSON). تتم مراجعة كل أمر على حدة؛ ولا يمكن أبدًا قبول تعارضات مالية فوق نسختك المحلية. تم قبول أمر واحد على هذا الجهاز حتى الآن.",
   "other": "الصق سجل أوامر واردًا (مصفوفة JSON). تتم مراجعة كل أمر على حدة؛ ولا يمكن أبدًا قبول تعارضات مالية فوق نسختك المحلية. تم قبول {count} أمر على هذا الجهاز حتى الآن.",
   "two": "الصق سجل أوامر واردًا (مصفوفة JSON). تتم مراجعة كل أمر على حدة؛ ولا يمكن أبدًا قبول تعارضات مالية فوق نسختك المحلية. تم قبول أمرين على هذا الجهاز حتى الآن.",
   "zero": "الصق سجل أوامر واردًا (مصفوفة JSON). تتم مراجعة كل أمر على حدة؛ ولا يمكن أبدًا قبول تعارضات مالية فوق نسختك المحلية. لم يتم قبول أي أمر على هذا الجهاز حتى الآن."
  },
  "hi-IN": {
   "one": "आने वाला कमांड लॉग (JSON ऐरे) चिपकाएँ। प्रत्येक कमांड की अलग से समीक्षा की जाती है; धन संबंधी टकराव आपके स्थानीय संस्करण के ऊपर कभी स्वीकार नहीं किए जा सकते। इस डिवाइस पर अब तक {count} कमांड स्वीकार किया गया है।",
   "other": "आने वाला कमांड लॉग (JSON ऐरे) चिपकाएँ। प्रत्येक कमांड की अलग से समीक्षा की जाती है; धन संबंधी टकराव आपके स्थानीय संस्करण के ऊपर कभी स्वीकार नहीं किए जा सकते। इस डिवाइस पर अब तक {count} कमांड स्वीकार किए गए हैं।"
  },
  "id-ID": {
   "other": "Tempel log perintah masuk (array JSON). Setiap perintah ditinjau secara terpisah; konflik uang tidak pernah dapat diterima melebihi versi lokal Anda. Sejauh ini {count} perintah diterima di perangkat ini."
  },
  "ms-MY": {
   "other": "Tampal log arahan masuk (tatasusunan JSON). Setiap arahan disemak secara berasingan; konflik wang tidak sekali-kali boleh diterima mengatasi versi tempatan anda. Setakat ini {count} arahan diterima pada peranti ini."
  },
  "es-ES": {
   "many": "Pegue un registro de comandos entrante (matriz JSON). Cada comando se revisa por separado; los conflictos monetarios nunca pueden aceptarse por encima de su versión local. {count} comandos aceptados en este dispositivo hasta ahora.",
   "one": "Pegue un registro de comandos entrante (matriz JSON). Cada comando se revisa por separado; los conflictos monetarios nunca pueden aceptarse por encima de su versión local. {count} comando aceptado en este dispositivo hasta ahora.",
   "other": "Pegue un registro de comandos entrante (matriz JSON). Cada comando se revisa por separado; los conflictos monetarios nunca pueden aceptarse por encima de su versión local. {count} comandos aceptados en este dispositivo hasta ahora."
  },
  "fr-FR": {
   "many": "Collez un journal de commandes entrant (tableau JSON). Chaque commande est examinée individuellement ; les conflits monétaires ne peuvent jamais être acceptés au détriment de votre version locale. {count} commandes acceptées sur cet appareil jusqu'à présent.",
   "one": "Collez un journal de commandes entrant (tableau JSON). Chaque commande est examinée individuellement ; les conflits monétaires ne peuvent jamais être acceptés au détriment de votre version locale. {count} commande acceptée sur cet appareil jusqu'à présent.",
   "other": "Collez un journal de commandes entrant (tableau JSON). Chaque commande est examinée individuellement ; les conflits monétaires ne peuvent jamais être acceptés au détriment de votre version locale. {count} commandes acceptées sur cet appareil jusqu'à présent."
  },
  "de-DE": {
   "one": "Fügen Sie ein eingehendes Befehlsprotokoll (JSON-Array) ein. Jeder Befehl wird einzeln geprüft; Geldkonflikte können niemals gegenüber Ihrer lokalen Version akzeptiert werden. Bisher wurde {count} Befehl auf diesem Gerät akzeptiert.",
   "other": "Fügen Sie ein eingehendes Befehlsprotokoll (JSON-Array) ein. Jeder Befehl wird einzeln geprüft; Geldkonflikte können niemals gegenüber Ihrer lokalen Version akzeptiert werden. Bisher wurden {count} Befehle auf diesem Gerät akzeptiert."
  },
  "pt-BR": {
   "many": "Cole um registro de comandos recebido (array JSON). Cada comando é revisado separadamente; conflitos monetários nunca podem ser aceitos sobre sua versão local. {count} de comandos aceitos neste dispositivo até agora.",
   "one": "Cole um registro de comandos recebido (array JSON). Cada comando é revisado separadamente; conflitos monetários nunca podem ser aceitos sobre sua versão local. {count} comando aceito neste dispositivo até agora.",
   "other": "Cole um registro de comandos recebido (array JSON). Cada comando é revisado separadamente; conflitos monetários nunca podem ser aceitos sobre sua versão local. {count} comandos aceitos neste dispositivo até agora."
  }
 },
 "refusedForeignCommands": {
  "en-AU": {
   "one": "Refused {count} command for another company.",
   "other": "Refused {count} commands for another company."
  },
  "ur-PK": {
   "one": "دوسری کمپنی کی {count} کمانڈ مسترد کر دی گئی۔",
   "other": "دوسری کمپنی کی {count} کمانڈز مسترد کر دی گئیں۔"
  },
  "ar-AE": {
   "few": "تم رفض {count} أوامر تخص شركة أخرى.",
   "many": "تم رفض {count} أمرًا يخص شركة أخرى.",
   "one": "تم رفض أمر واحد يخص شركة أخرى.",
   "other": "تم رفض {count} أمر يخص شركة أخرى.",
   "two": "تم رفض أمرين يخصان شركة أخرى.",
   "zero": "لم يتم رفض أي أمر يخص شركة أخرى."
  },
  "hi-IN": {
   "one": "किसी अन्य कंपनी के लिए {count} कमांड अस्वीकार किया गया।",
   "other": "किसी अन्य कंपनी के लिए {count} कमांड अस्वीकार किए गए।"
  },
  "id-ID": {
   "other": "Menolak {count} perintah untuk perusahaan lain."
  },
  "ms-MY": {
   "other": "Menolak {count} arahan untuk syarikat lain."
  },
  "es-ES": {
   "many": "Se rechazaron {count} comandos para otra empresa.",
   "one": "Se rechazó {count} comando para otra empresa.",
   "other": "Se rechazaron {count} comandos para otra empresa."
  },
  "fr-FR": {
   "many": "{count} commandes pour une autre entreprise ont été refusées.",
   "one": "{count} commande pour une autre entreprise a été refusée.",
   "other": "{count} commandes pour une autre entreprise ont été refusées."
  },
  "de-DE": {
   "one": "{count} Befehl für ein anderes Unternehmen abgelehnt.",
   "other": "{count} Befehle für ein anderes Unternehmen abgelehnt."
  },
  "pt-BR": {
   "many": "{count} de comandos recusados para outra empresa.",
   "one": "{count} comando recusado para outra empresa.",
   "other": "{count} comandos recusados para outra empresa."
  }
 },
 "chainVerified": {
  "en-AU": {
   "one": "Chain verified: {count} entry, hashes link",
   "other": "Chain verified: {count} entries, hashes link"
  },
  "ur-PK": {
   "one": "زنجیر تصدیق شدہ: {count} اندراج، ہیش جڑے ہوئے ہیں",
   "other": "زنجیر تصدیق شدہ: {count} اندراجات، ہیش جڑے ہوئے ہیں"
  },
  "ar-AE": {
   "few": "تم التحقق من السلسلة: {count} قيود، وقيم التجزئة مترابطة",
   "many": "تم التحقق من السلسلة: {count} قيدًا، وقيم التجزئة مترابطة",
   "one": "تم التحقق من السلسلة: قيد واحد، وقيم التجزئة مترابطة",
   "other": "تم التحقق من السلسلة: {count} قيد، وقيم التجزئة مترابطة",
   "two": "تم التحقق من السلسلة: قيدان، وقيم التجزئة مترابطة",
   "zero": "تم التحقق من السلسلة: لا توجد قيود، وقيم التجزئة مترابطة"
  },
  "hi-IN": {
   "one": "श्रृंखला सत्यापित: {count} प्रविष्टि, हैश जुड़े हैं",
   "other": "श्रृंखला सत्यापित: {count} प्रविष्टियाँ, हैश जुड़े हैं"
  },
  "id-ID": {
   "other": "Rantai terverifikasi: {count} entri, hash terhubung"
  },
  "ms-MY": {
   "other": "Rantaian disahkan: {count} entri, hash bersambung"
  },
  "es-ES": {
   "many": "Cadena verificada: {count} asientos, los hashes se enlazan",
   "one": "Cadena verificada: {count} asiento, los hashes se enlazan",
   "other": "Cadena verificada: {count} asientos, los hashes se enlazan"
  },
  "fr-FR": {
   "many": "Chaîne vérifiée : {count} écritures, les hachages se chaînent",
   "one": "Chaîne vérifiée : {count} écriture, les hachages se chaînent",
   "other": "Chaîne vérifiée : {count} écritures, les hachages se chaînent"
  },
  "de-DE": {
   "one": "Kette geprüft: {count} Eintrag, Hashes sind verknüpft",
   "other": "Kette geprüft: {count} Einträge, Hashes sind verknüpft"
  },
  "pt-BR": {
   "many": "Cadeia verificada: {count} de lançamentos, hashes vinculados",
   "one": "Cadeia verificada: {count} lançamento, hashes vinculados",
   "other": "Cadeia verificada: {count} lançamentos, hashes vinculados"
  }
 },
 "employeesCount": {
  "en-AU": {
   "one": "{count} employee",
   "other": "{count} employees"
  },
  "ur-PK": {
   "one": "{count} ملازم",
   "other": "{count} ملازمین"
  },
  "ar-AE": {
   "few": "{count} موظفين",
   "many": "{count} موظفًا",
   "one": "موظف واحد",
   "other": "{count} موظف",
   "two": "موظفان",
   "zero": "لا يوجد موظفون"
  },
  "hi-IN": {
   "one": "{count} कर्मचारी",
   "other": "{count} कर्मचारी"
  },
  "id-ID": {
   "other": "{count} karyawan"
  },
  "ms-MY": {
   "other": "{count} pekerja"
  },
  "es-ES": {
   "many": "{count} empleados",
   "one": "{count} empleado",
   "other": "{count} empleados"
  },
  "fr-FR": {
   "many": "{count} employés",
   "one": "{count} employé",
   "other": "{count} employés"
  },
  "de-DE": {
   "one": "{count} beschäftigte Person",
   "other": "{count} beschäftigte Personen"
  },
  "pt-BR": {
   "many": "{count} de funcionários",
   "one": "{count} funcionário",
   "other": "{count} funcionários"
  }
 },
 "dueToday": {
  "en-AU": {
   "one": "{count} due today",
   "other": "{count} due today"
  },
  "ur-PK": {
   "one": "{count} آج مستحق",
   "other": "{count} آج مستحق"
  },
  "ar-AE": {
   "few": "{count} مستحقّين اليوم",
   "many": "{count} مستحقًّا اليوم",
   "one": "واحد مستحق اليوم",
   "other": "{count} مستحق اليوم",
   "two": "اثنان مستحقان اليوم",
   "zero": "لا شيء مستحق اليوم"
  },
  "hi-IN": {
   "one": "{count} आज देय",
   "other": "{count} आज देय"
  },
  "id-ID": {
   "other": "{count} jatuh tempo hari ini"
  },
  "ms-MY": {
   "other": "{count} perlu dibayar hari ini"
  },
  "es-ES": {
   "many": "{count} vencen hoy",
   "one": "{count} vence hoy",
   "other": "{count} vencen hoy"
  },
  "fr-FR": {
   "many": "{count} à échéance aujourd’hui",
   "one": "{count} à échéance aujourd’hui",
   "other": "{count} à échéance aujourd’hui"
  },
  "de-DE": {
   "one": "{count} heute fällig",
   "other": "{count} heute fällig"
  },
  "pt-BR": {
   "many": "{count} vencem hoje",
   "one": "{count} vence hoje",
   "other": "{count} vencem hoje"
  }
 },
 "everyDays": {
  "en-AU": {
   "one": "every {count} day",
   "other": "every {count} days"
  },
  "ur-PK": {
   "one": "ہر {count} دن بعد",
   "other": "ہر {count} دن بعد"
  },
  "ar-AE": {
   "few": "كل {count} أيام",
   "many": "كل {count} يومًا",
   "one": "كل يوم واحد",
   "other": "كل {count} يوم",
   "two": "كل يومين",
   "zero": "كل {count} يوم"
  },
  "hi-IN": {
   "one": "हर {count} दिन",
   "other": "हर {count} दिन"
  },
  "id-ID": {
   "other": "setiap {count} hari"
  },
  "ms-MY": {
   "other": "setiap {count} hari"
  },
  "es-ES": {
   "many": "cada {count} días",
   "one": "cada {count} día",
   "other": "cada {count} días"
  },
  "fr-FR": {
   "many": "tous les {count} jours",
   "one": "chaque {count} jour",
   "other": "tous les {count} jours"
  },
  "de-DE": {
   "one": "im Abstand von {count} Tag",
   "other": "im Abstand von {count} Tagen"
  },
  "pt-BR": {
   "many": "a cada {count} de dias",
   "one": "a cada {count} dia",
   "other": "a cada {count} dias"
  }
 },
 "postedEntriesInPeriod": {
  "en-AU": {
   "one": "{count} posted entry in period",
   "other": "{count} posted entries in period"
  },
  "ur-PK": {
   "one": "مدت میں {count} پوسٹ شدہ اندراج",
   "other": "مدت میں {count} پوسٹ شدہ اندراجات"
  },
  "ar-AE": {
   "few": "{count} قيود مُرحّلة في الفترة",
   "many": "{count} قيدًا مُرحّلًا في الفترة",
   "one": "قيد مُرحّل واحد في الفترة",
   "other": "{count} قيد مُرحّل في الفترة",
   "two": "قيدان مُرحّلان في الفترة",
   "zero": "لا توجد قيود مُرحّلة في الفترة"
  },
  "hi-IN": {
   "one": "अवधि में {count} पोस्ट की गई प्रविष्टि",
   "other": "अवधि में {count} पोस्ट की गई प्रविष्टियाँ"
  },
  "id-ID": {
   "other": "{count} entri terposting dalam periode"
  },
  "ms-MY": {
   "other": "{count} entri diposkan dalam tempoh"
  },
  "es-ES": {
   "many": "{count} asientos contabilizados en el periodo",
   "one": "{count} asiento contabilizado en el periodo",
   "other": "{count} asientos contabilizados en el periodo"
  },
  "fr-FR": {
   "many": "{count} écritures comptabilisées sur la période",
   "one": "{count} écriture comptabilisée sur la période",
   "other": "{count} écritures comptabilisées sur la période"
  },
  "de-DE": {
   "one": "{count} gebuchter Eintrag im Zeitraum",
   "other": "{count} gebuchte Einträge im Zeitraum"
  },
  "pt-BR": {
   "many": "{count} de lançamentos contabilizados no período",
   "one": "{count} lançamento contabilizado no período",
   "other": "{count} lançamentos contabilizados no período"
  }
 },
 "saftPostedEntries": {
  "en-AU": {
   "one": "Audit file with chart and {count} of {total} posted entry in the selected period. Country SAF-T variants differ; validate against your authority schema before filing.",
   "other": "Audit file with chart and {count} of {total} posted entries in the selected period. Country SAF-T variants differ; validate against your authority schema before filing."
  },
  "ur-PK": {
   "one": "چارٹ کے ساتھ آڈٹ فائل اور منتخب مدت میں {total} میں سے {count} پوسٹ شدہ اندراج۔ ملک کے SAF-T نسخے مختلف ہوتے ہیں؛ جمع کرانے سے پہلے اپنی اتھارٹی کے اسکیما سے تصدیق کریں۔",
   "other": "چارٹ کے ساتھ آڈٹ فائل اور منتخب مدت میں {total} میں سے {count} پوسٹ شدہ اندراجات۔ ملک کے SAF-T نسخے مختلف ہوتے ہیں؛ جمع کرانے سے پہلے اپنی اتھارٹی کے اسکیما سے تصدیق کریں۔"
  },
  "ar-AE": {
   "few": "ملف تدقيق يتضمن دليل الحسابات و{count} من {total} قيود مُرحّلة في الفترة المحددة. تختلف صيغ SAF-T حسب البلد؛ تحقق من صحته مقابل مخطط الجهة المختصة لديك قبل الإيداع.",
   "many": "ملف تدقيق يتضمن دليل الحسابات و{count} من {total} قيدًا مُرحّلًا في الفترة المحددة. تختلف صيغ SAF-T حسب البلد؛ تحقق من صحته مقابل مخطط الجهة المختصة لديك قبل الإيداع.",
   "one": "ملف تدقيق يتضمن دليل الحسابات و{count} من {total} قيد مُرحّل في الفترة المحددة. تختلف صيغ SAF-T حسب البلد؛ تحقق من صحته مقابل مخطط الجهة المختصة لديك قبل الإيداع.",
   "other": "ملف تدقيق يتضمن دليل الحسابات و{count} من {total} قيد مُرحّل في الفترة المحددة. تختلف صيغ SAF-T حسب البلد؛ تحقق من صحته مقابل مخطط الجهة المختصة لديك قبل الإيداع.",
   "two": "ملف تدقيق يتضمن دليل الحسابات و{count} من {total} قيدين مُرحّلين في الفترة المحددة. تختلف صيغ SAF-T حسب البلد؛ تحقق من صحته مقابل مخطط الجهة المختصة لديك قبل الإيداع.",
   "zero": "ملف تدقيق يتضمن دليل الحسابات و{count} من {total} قيود مُرحّلة في الفترة المحددة. تختلف صيغ SAF-T حسب البلد؛ تحقق من صحته مقابل مخطط الجهة المختصة لديك قبل الإيداع."
  },
  "hi-IN": {
   "one": "चार्ट और चयनित अवधि में {total} में से {count} पोस्ट की गई प्रविष्टि वाली ऑडिट फ़ाइल। देश के अनुसार SAF-T के प्रकार अलग होते हैं; दाखिल करने से पहले अपने प्राधिकरण की स्कीमा के अनुसार इसकी जाँच करें।",
   "other": "चार्ट और चयनित अवधि में {total} में से {count} पोस्ट की गई प्रविष्टियाँ वाली ऑडिट फ़ाइल। देश के अनुसार SAF-T के प्रकार अलग होते हैं; दाखिल करने से पहले अपने प्राधिकरण की स्कीमा के अनुसार इसकी जाँच करें।"
  },
  "id-ID": {
   "other": "File audit dengan bagan akun dan {count} dari {total} entri terposting dalam periode yang dipilih. Varian SAF-T tiap negara berbeda; validasi terhadap skema otoritas Anda sebelum mengajukan."
  },
  "ms-MY": {
   "other": "Fail audit dengan carta akaun dan {count} daripada {total} entri diposkan dalam tempoh yang dipilih. Varian SAF-T setiap negara berbeza; sahkan terhadap skema pihak berkuasa anda sebelum memfailkan."
  },
  "es-ES": {
   "many": "Archivo de auditoría con plan de cuentas y {count} de {total} asientos contabilizados en el periodo seleccionado. Las variantes SAF-T por país difieren; valídelo con el esquema de su autoridad antes de presentarlo.",
   "one": "Archivo de auditoría con plan de cuentas y {count} de {total} asiento contabilizado en el periodo seleccionado. Las variantes SAF-T por país difieren; valídelo con el esquema de su autoridad antes de presentarlo.",
   "other": "Archivo de auditoría con plan de cuentas y {count} de {total} asientos contabilizados en el periodo seleccionado. Las variantes SAF-T por país difieren; valídelo con el esquema de su autoridad antes de presentarlo."
  },
  "fr-FR": {
   "many": "Fichier d’audit avec le plan comptable et {count} sur {total} écritures comptabilisées dans la période sélectionnée. Les variantes SAF-T par pays diffèrent ; validez-le selon le schéma de votre autorité avant de le déposer.",
   "one": "Fichier d’audit avec le plan comptable et {count} sur {total} écriture comptabilisée dans la période sélectionnée. Les variantes SAF-T par pays diffèrent ; validez-le selon le schéma de votre autorité avant de le déposer.",
   "other": "Fichier d’audit avec le plan comptable et {count} sur {total} écritures comptabilisées dans la période sélectionnée. Les variantes SAF-T par pays diffèrent ; validez-le selon le schéma de votre autorité avant de le déposer."
  },
  "de-DE": {
   "one": "Prüfdatei mit Kontenplan und {count} von {total} gebuchtem Eintrag im ausgewählten Zeitraum. Nationale SAF-T-Varianten unterscheiden sich; prüfen Sie vor der Einreichung anhand des Schemas Ihrer Behörde.",
   "other": "Prüfdatei mit Kontenplan und {count} von {total} gebuchten Einträgen im ausgewählten Zeitraum. Nationale SAF-T-Varianten unterscheiden sich; prüfen Sie vor der Einreichung anhand des Schemas Ihrer Behörde."
  },
  "pt-BR": {
   "many": "Arquivo de auditoria com plano de contas e {count} de {total} de lançamentos contabilizados no período selecionado. As variantes nacionais do SAF-T diferem; valide com o esquema da sua autoridade antes de enviar.",
   "one": "Arquivo de auditoria com plano de contas e {count} de {total} lançamento contabilizado no período selecionado. As variantes nacionais do SAF-T diferem; valide com o esquema da sua autoridade antes de enviar.",
   "other": "Arquivo de auditoria com plano de contas e {count} de {total} lançamentos contabilizados no período selecionado. As variantes nacionais do SAF-T diferem; valide com o esquema da sua autoridade antes de enviar."
  }
 },
 "pasteRowsFromRow": {
  "en-AU": {
   "one": "{count} row from row {row}.",
   "other": "{count} rows from row {row}."
  },
  "ur-PK": {
   "one": "{count} قطار، قطار {row} سے۔",
   "other": "{count} قطاریں، قطار {row} سے۔"
  },
  "ar-AE": {
   "few": "{count} صفوف بدءًا من الصف {row}.",
   "many": "{count} صفًّا بدءًا من الصف {row}.",
   "one": "صف واحد بدءًا من الصف {row}.",
   "other": "{count} صف بدءًا من الصف {row}.",
   "two": "صفان بدءًا من الصف {row}.",
   "zero": "لا توجد صفوف بدءًا من الصف {row}."
  },
  "hi-IN": {
   "one": "पंक्ति {row} से {count} पंक्ति।",
   "other": "पंक्ति {row} से {count} पंक्तियाँ।"
  },
  "id-ID": {
   "other": "{count} baris dari baris {row}."
  },
  "ms-MY": {
   "other": "{count} baris dari baris {row}."
  },
  "es-ES": {
   "many": "{count} filas desde la fila {row}.",
   "one": "{count} fila desde la fila {row}.",
   "other": "{count} filas desde la fila {row}."
  },
  "fr-FR": {
   "many": "{count} lignes à partir de la ligne {row}.",
   "one": "{count} ligne à partir de la ligne {row}.",
   "other": "{count} lignes à partir de la ligne {row}."
  },
  "de-DE": {
   "one": "{count} Zeile ab Zeile {row}.",
   "other": "{count} Zeilen ab Zeile {row}."
  },
  "pt-BR": {
   "many": "{count} de linhas a partir da linha {row}.",
   "one": "{count} linha a partir da linha {row}.",
   "other": "{count} linhas a partir da linha {row}."
  }
 },
 "bankRulesMatch": {
  "en-AU": {
   "one": "{matched} of {total} unmatched line matches a rule.",
   "other": "{matched} of {total} unmatched lines match a rule."
  },
  "ur-PK": {
   "one": "{total} غیر ملی لائن میں سے {matched} کسی قاعدے سے ملتی ہے۔",
   "other": "{total} غیر ملی لائنوں میں سے {matched} کسی قاعدے سے ملتی ہیں۔"
  },
  "ar-AE": {
   "few": "{matched} من {total} سطور بنكية غير مطابقة تطابق قاعدة.",
   "many": "{matched} من {total} سطرًا بنكيًّا غير مطابق يطابق قاعدة.",
   "one": "{matched} من {total} سطر بنكي غير مطابق يطابق قاعدة.",
   "other": "{matched} من {total} سطر بنكي غير مطابق يطابق قاعدة.",
   "two": "{matched} من {total} سطرين بنكيين غير مطابقين يطابقان قاعدة.",
   "zero": "{matched} من {total} سطور بنكية غير مطابقة تطابق قاعدة."
  },
  "hi-IN": {
   "one": "{total} में से {matched} बेमेल लाइन किसी नियम से मेल खाती है।",
   "other": "{total} में से {matched} बेमेल लाइनें किसी नियम से मेल खाती हैं।"
  },
  "id-ID": {
   "other": "{matched} dari {total} baris yang belum cocok sesuai dengan aturan."
  },
  "ms-MY": {
   "other": "{matched} daripada {total} baris yang belum dipadankan sepadan dengan peraturan."
  },
  "es-ES": {
   "many": "{matched} de {total} líneas sin conciliar coinciden con una regla.",
   "one": "{matched} de {total} línea sin conciliar coincide con una regla.",
   "other": "{matched} de {total} líneas sin conciliar coinciden con una regla."
  },
  "fr-FR": {
   "many": "{matched} sur {total} lignes non rapprochées correspondent à une règle.",
   "one": "{matched} sur {total} ligne non rapprochée correspond à une règle.",
   "other": "{matched} sur {total} lignes non rapprochées correspondent à une règle."
  },
  "de-DE": {
   "one": "{matched} von {total} nicht zugeordneter Zeile entspricht einer Regel.",
   "other": "{matched} von {total} nicht zugeordneten Zeilen entsprechen einer Regel."
  },
  "pt-BR": {
   "many": "{matched} de {total} de linhas não conciliadas correspondem a uma regra.",
   "one": "{matched} de {total} linha não conciliada corresponde a uma regra.",
   "other": "{matched} de {total} linhas não conciliadas correspondem a uma regra."
  }
 },
 "setupPreviewRows": {
  "en-AU": {
   "one": "Preview: {count} row",
   "other": "Preview: {count} rows"
  },
  "ur-PK": {
   "one": "پیش نظارہ: {count} قطار",
   "other": "پیش نظارہ: {count} قطاریں"
  },
  "ar-AE": {
   "few": "المعاينة: {count} صفوف",
   "many": "المعاينة: {count} صفًّا",
   "one": "المعاينة: صف واحد",
   "other": "المعاينة: {count} صف",
   "two": "المعاينة: صفان",
   "zero": "المعاينة: لا توجد صفوف"
  },
  "hi-IN": {
   "one": "पूर्वावलोकन: {count} पंक्ति",
   "other": "पूर्वावलोकन: {count} पंक्तियाँ"
  },
  "id-ID": {
   "other": "Pratinjau: {count} baris"
  },
  "ms-MY": {
   "other": "Pratonton: {count} baris"
  },
  "es-ES": {
   "many": "Vista previa: {count} filas",
   "one": "Vista previa: {count} fila",
   "other": "Vista previa: {count} filas"
  },
  "fr-FR": {
   "many": "Aperçu : {count} lignes",
   "one": "Aperçu : {count} ligne",
   "other": "Aperçu : {count} lignes"
  },
  "de-DE": {
   "one": "Vorschau: {count} Zeile",
   "other": "Vorschau: {count} Zeilen"
  },
  "pt-BR": {
   "many": "Pré-visualização: {count} de linhas",
   "one": "Pré-visualização: {count} linha",
   "other": "Pré-visualização: {count} linhas"
  }
 },
 "commandsCount": {
  "en-AU": {
   "one": "{count} command",
   "other": "{count} commands"
  },
  "ur-PK": {
   "one": "{count} کمانڈ",
   "other": "{count} کمانڈز"
  },
  "ar-AE": {
   "few": "{count} أوامر",
   "many": "{count} أمرًا",
   "one": "أمر واحد",
   "other": "{count} أمر",
   "two": "أمران",
   "zero": "لا توجد أوامر"
  },
  "hi-IN": {
   "one": "{count} कमांड",
   "other": "{count} कमांड"
  },
  "id-ID": {
   "other": "{count} perintah"
  },
  "ms-MY": {
   "other": "{count} arahan"
  },
  "es-ES": {
   "many": "{count} comandos",
   "one": "{count} comando",
   "other": "{count} comandos"
  },
  "fr-FR": {
   "many": "{count} commandes",
   "one": "{count} commande",
   "other": "{count} commandes"
  },
  "de-DE": {
   "one": "{count} Befehl",
   "other": "{count} Befehle"
  },
  "pt-BR": {
   "many": "{count} de comandos",
   "one": "{count} comando",
   "other": "{count} comandos"
  }
 },
 "postedEntriesCount": {
  "en-AU": {
   "one": "{count} posted entry",
   "other": "{count} posted entries"
  },
  "ur-PK": {
   "one": "{count} پوسٹ شدہ اندراج",
   "other": "{count} پوسٹ شدہ اندراجات"
  },
  "ar-AE": {
   "few": "{count} قيود مُرحّلة",
   "many": "{count} قيدًا مُرحّلًا",
   "one": "قيد مُرحّل واحد",
   "other": "{count} قيد مُرحّل",
   "two": "قيدان مُرحّلان",
   "zero": "لا توجد قيود مُرحّلة"
  },
  "hi-IN": {
   "one": "{count} पोस्ट की गई प्रविष्टि",
   "other": "{count} पोस्ट की गई प्रविष्टियाँ"
  },
  "id-ID": {
   "other": "{count} entri terposting"
  },
  "ms-MY": {
   "other": "{count} entri diposkan"
  },
  "es-ES": {
   "many": "{count} asientos contabilizados",
   "one": "{count} asiento contabilizado",
   "other": "{count} asientos contabilizados"
  },
  "fr-FR": {
   "many": "{count} écritures comptabilisées",
   "one": "{count} écriture comptabilisée",
   "other": "{count} écritures comptabilisées"
  },
  "de-DE": {
   "one": "{count} gebuchter Eintrag",
   "other": "{count} gebuchte Einträge"
  },
  "pt-BR": {
   "many": "{count} de lançamentos contabilizados",
   "one": "{count} lançamento contabilizado",
   "other": "{count} lançamentos contabilizados"
  }
 },
 "documentsCount": {
  "en-AU": {
   "one": "{count} document",
   "other": "{count} documents"
  },
  "ur-PK": {
   "one": "{count} دستاویز",
   "other": "{count} دستاویزات"
  },
  "ar-AE": {
   "few": "{count} مستندات",
   "many": "{count} مستندًا",
   "one": "مستند واحد",
   "other": "{count} مستند",
   "two": "مستندان",
   "zero": "لا توجد مستندات"
  },
  "hi-IN": {
   "one": "{count} दस्तावेज़",
   "other": "{count} दस्तावेज़"
  },
  "id-ID": {
   "other": "{count} dokumen"
  },
  "ms-MY": {
   "other": "{count} dokumen"
  },
  "es-ES": {
   "many": "{count} documentos",
   "one": "{count} documento",
   "other": "{count} documentos"
  },
  "fr-FR": {
   "many": "{count} documents",
   "one": "{count} document",
   "other": "{count} documents"
  },
  "de-DE": {
   "one": "{count} Dokument",
   "other": "{count} Dokumente"
  },
  "pt-BR": {
   "many": "{count} de documentos",
   "one": "{count} documento",
   "other": "{count} documentos"
  }
 },
 "bankLinesCount": {
  "en-AU": {
   "one": "{count} bank line",
   "other": "{count} bank lines"
  },
  "ur-PK": {
   "one": "{count} بینک لائن",
   "other": "{count} بینک لائنز"
  },
  "ar-AE": {
   "few": "{count} سطور بنكية",
   "many": "{count} سطرًا بنكيًّا",
   "one": "سطر بنكي واحد",
   "other": "{count} سطر بنكي",
   "two": "سطران بنكيان",
   "zero": "لا توجد سطور بنكية"
  },
  "hi-IN": {
   "one": "{count} बैंक लाइन",
   "other": "{count} बैंक लाइनें"
  },
  "id-ID": {
   "other": "{count} baris bank"
  },
  "ms-MY": {
   "other": "{count} baris bank"
  },
  "es-ES": {
   "many": "{count} líneas bancarias",
   "one": "{count} línea bancaria",
   "other": "{count} líneas bancarias"
  },
  "fr-FR": {
   "many": "{count} lignes bancaires",
   "one": "{count} ligne bancaire",
   "other": "{count} lignes bancaires"
  },
  "de-DE": {
   "one": "{count} Bankzeile",
   "other": "{count} Bankzeilen"
  },
  "pt-BR": {
   "many": "{count} de linhas bancárias",
   "one": "{count} linha bancária",
   "other": "{count} linhas bancárias"
  }
 },
 "contactsCount": {
  "en-AU": {
   "one": "{count} contact",
   "other": "{count} contacts"
  },
  "ur-PK": {
   "one": "{count} رابطہ",
   "other": "{count} رابطے"
  },
  "ar-AE": {
   "few": "{count} جهات اتصال",
   "many": "{count} جهةَ اتصال",
   "one": "جهة اتصال واحدة",
   "other": "{count} جهة اتصال",
   "two": "جهتا اتصال",
   "zero": "لا توجد جهات اتصال"
  },
  "hi-IN": {
   "one": "{count} संपर्क",
   "other": "{count} संपर्क"
  },
  "id-ID": {
   "other": "{count} kontak"
  },
  "ms-MY": {
   "other": "{count} kenalan"
  },
  "es-ES": {
   "many": "{count} contactos",
   "one": "{count} contacto",
   "other": "{count} contactos"
  },
  "fr-FR": {
   "many": "{count} contacts",
   "one": "{count} contact",
   "other": "{count} contacts"
  },
  "de-DE": {
   "one": "{count} Kontakt",
   "other": "{count} Kontakte"
  },
  "pt-BR": {
   "many": "{count} de contatos",
   "one": "{count} contato",
   "other": "{count} contatos"
  }
 },
 "itemsCount": {
  "en-AU": {
   "one": "{count} item",
   "other": "{count} items"
  },
  "ur-PK": {
   "one": "{count} آئٹم",
   "other": "{count} آئٹمز"
  },
  "ar-AE": {
   "few": "{count} أصناف",
   "many": "{count} صنفًا",
   "one": "صنف واحد",
   "other": "{count} صنف",
   "two": "صنفان",
   "zero": "لا توجد أصناف"
  },
  "hi-IN": {
   "one": "{count} आइटम",
   "other": "{count} आइटम"
  },
  "id-ID": {
   "other": "{count} item"
  },
  "ms-MY": {
   "other": "{count} item"
  },
  "es-ES": {
   "many": "{count} artículos",
   "one": "{count} artículo",
   "other": "{count} artículos"
  },
  "fr-FR": {
   "many": "{count} articles",
   "one": "{count} article",
   "other": "{count} articles"
  },
  "de-DE": {
   "one": "{count} Artikel",
   "other": "{count} Artikel"
  },
  "pt-BR": {
   "many": "{count} de itens",
   "one": "{count} item",
   "other": "{count} itens"
  }
 },
 "accountsCount": {
  "en-AU": {
   "one": "{count} account",
   "other": "{count} accounts"
  },
  "ur-PK": {
   "one": "{count} کھاتہ",
   "other": "{count} کھاتے"
  },
  "ar-AE": {
   "few": "{count} حسابات",
   "many": "{count} حسابًا",
   "one": "حساب واحد",
   "other": "{count} حساب",
   "two": "حسابان",
   "zero": "لا توجد حسابات"
  },
  "hi-IN": {
   "one": "{count} खाता",
   "other": "{count} खाते"
  },
  "id-ID": {
   "other": "{count} akun"
  },
  "ms-MY": {
   "other": "{count} akaun"
  },
  "es-ES": {
   "many": "{count} cuentas",
   "one": "{count} cuenta",
   "other": "{count} cuentas"
  },
  "fr-FR": {
   "many": "{count} comptes",
   "one": "{count} compte",
   "other": "{count} comptes"
  },
  "de-DE": {
   "one": "{count} Konto",
   "other": "{count} Konten"
  },
  "pt-BR": {
   "many": "{count} de contas",
   "one": "{count} conta",
   "other": "{count} contas"
  }
 },
 "approvalsCount": {
  "en-AU": {
   "one": "{count} approval",
   "other": "{count} approvals"
  },
  "ur-PK": {
   "one": "{count} منظوری",
   "other": "{count} منظوریاں"
  },
  "ar-AE": {
   "few": "{count} اعتمادات",
   "many": "{count} اعتمادًا",
   "one": "اعتماد واحد",
   "other": "{count} اعتماد",
   "two": "اعتمادان",
   "zero": "لا توجد اعتمادات"
  },
  "hi-IN": {
   "one": "{count} अनुमोदन",
   "other": "{count} अनुमोदन"
  },
  "id-ID": {
   "other": "{count} persetujuan"
  },
  "ms-MY": {
   "other": "{count} kelulusan"
  },
  "es-ES": {
   "many": "{count} aprobaciones",
   "one": "{count} aprobación",
   "other": "{count} aprobaciones"
  },
  "fr-FR": {
   "many": "{count} approbations",
   "one": "{count} approbation",
   "other": "{count} approbations"
  },
  "de-DE": {
   "one": "{count} Freigabe",
   "other": "{count} Freigaben"
  },
  "pt-BR": {
   "many": "{count} de aprovações",
   "one": "{count} aprovação",
   "other": "{count} aprovações"
  }
 },
 "inboxCount": {
  "en-AU": {
   "one": "{count} in inbox",
   "other": "{count} in inbox"
  },
  "ur-PK": {
   "one": "{count} ان باکس میں",
   "other": "{count} ان باکس میں"
  },
  "ar-AE": {
   "few": "{count} في البريد الوارد",
   "many": "{count} في البريد الوارد",
   "one": "واحد في البريد الوارد",
   "other": "{count} في البريد الوارد",
   "two": "اثنان في البريد الوارد",
   "zero": "لا شيء في البريد الوارد"
  },
  "hi-IN": {
   "one": "{count} इनबॉक्स में",
   "other": "{count} इनबॉक्स में"
  },
  "id-ID": {
   "other": "{count} di kotak masuk"
  },
  "ms-MY": {
   "other": "{count} dalam peti masuk"
  },
  "es-ES": {
   "many": "{count} en la bandeja de entrada",
   "one": "{count} en la bandeja de entrada",
   "other": "{count} en la bandeja de entrada"
  },
  "fr-FR": {
   "many": "{count} dans la boîte de réception",
   "one": "{count} dans la boîte de réception",
   "other": "{count} dans la boîte de réception"
  },
  "de-DE": {
   "one": "{count} im Posteingang",
   "other": "{count} im Posteingang"
  },
  "pt-BR": {
   "many": "{count} na caixa de entrada",
   "one": "{count} na caixa de entrada",
   "other": "{count} na caixa de entrada"
  }
 },
 "daysOverdue": {
  "en-AU": {
   "one": "{count} day overdue",
   "other": "{count} days overdue"
  },
  "ur-PK": {
   "one": "{count} دن زائد المیعاد",
   "other": "{count} دن زائد المیعاد"
  },
  "ar-AE": {
   "few": "{count} أيام من التأخير",
   "many": "{count} يومًا من التأخير",
   "one": "يوم واحد من التأخير",
   "other": "{count} يوم من التأخير",
   "two": "يومان من التأخير",
   "zero": "لا تأخير"
  },
  "hi-IN": {
   "one": "{count} दिन अतिदेय",
   "other": "{count} दिन अतिदेय"
  },
  "id-ID": {
   "other": "{count} hari terlambat"
  },
  "ms-MY": {
   "other": "{count} hari lewat"
  },
  "es-ES": {
   "many": "{count} días de retraso",
   "one": "{count} día de retraso",
   "other": "{count} días de retraso"
  },
  "fr-FR": {
   "many": "{count} jours de retard",
   "one": "{count} jour de retard",
   "other": "{count} jours de retard"
  },
  "de-DE": {
   "one": "{count} Tag überfällig",
   "other": "{count} Tage überfällig"
  },
  "pt-BR": {
   "many": "{count} de dias em atraso",
   "one": "{count} dia em atraso",
   "other": "{count} dias em atraso"
  }
 },
 "reminderInvoiceOverdue": {
  "en-AU": {
   "one": "Invoice {number} was due {date} and is {count} day overdue.",
   "other": "Invoice {number} was due {date} and is {count} days overdue."
  },
  "ur-PK": {
   "one": "انوائس {number} کی آخری تاریخ {date} تھی اور یہ {count} دن زائد المیعاد ہے۔",
   "other": "انوائس {number} کی آخری تاریخ {date} تھی اور یہ {count} دن زائد المیعاد ہے۔"
  },
  "ar-AE": {
   "few": "الفاتورة {number} كانت مستحقة في {date}، وهي متأخرة منذ {count} أيام.",
   "many": "الفاتورة {number} كانت مستحقة في {date}، وهي متأخرة منذ {count} يومًا.",
   "one": "الفاتورة {number} كانت مستحقة في {date}، وهي متأخرة منذ {count} يوم.",
   "other": "الفاتورة {number} كانت مستحقة في {date}، وهي متأخرة منذ {count} يوم.",
   "two": "الفاتورة {number} كانت مستحقة في {date}، وهي متأخرة منذ {count} يومين.",
   "zero": "الفاتورة {number} كانت مستحقة في {date}، وهي متأخرة منذ {count} يوم."
  },
  "hi-IN": {
   "one": "चालान {number} {date} को देय था और {count} दिन से अतिदेय है।",
   "other": "चालान {number} {date} को देय था और {count} दिन से अतिदेय है।"
  },
  "id-ID": {
   "other": "Faktur {number} jatuh tempo pada {date} dan terlambat {count} hari."
  },
  "ms-MY": {
   "other": "Invois {number} sepatutnya dibayar pada {date} dan lewat {count} hari."
  },
  "es-ES": {
   "many": "La factura {number} vencía el {date} y tiene {count} días de retraso.",
   "one": "La factura {number} vencía el {date} y tiene {count} día de retraso.",
   "other": "La factura {number} vencía el {date} y tiene {count} días de retraso."
  },
  "fr-FR": {
   "many": "La facture {number} arrivait à échéance le {date} et a {count} jours de retard.",
   "one": "La facture {number} arrivait à échéance le {date} et a {count} jour de retard.",
   "other": "La facture {number} arrivait à échéance le {date} et a {count} jours de retard."
  },
  "de-DE": {
   "one": "Rechnung {number} war am {date} fällig und ist {count} Tag überfällig.",
   "other": "Rechnung {number} war am {date} fällig und ist {count} Tage überfällig."
  },
  "pt-BR": {
   "many": "A fatura {number} venceu em {date} e está com {count} de dias de atraso.",
   "one": "A fatura {number} venceu em {date} e está com {count} dia de atraso.",
   "other": "A fatura {number} venceu em {date} e está com {count} dias de atraso."
  }
 },
 "applyWithErrors": {
  "en-AU": {
   "one": "Apply with {count} error?",
   "other": "Apply with {count} errors?"
  },
  "ur-PK": {
   "one": "{count} خرابی کے ساتھ لاگو کریں؟",
   "other": "{count} خرابیوں کے ساتھ لاگو کریں؟"
  },
  "ar-AE": {
   "few": "التطبيق مع {count} أخطاء؟",
   "many": "التطبيق مع {count} خطأً؟",
   "one": "التطبيق مع خطأ واحد؟",
   "other": "التطبيق مع {count} خطأ؟",
   "two": "التطبيق مع خطأين؟",
   "zero": "التطبيق دون أخطاء؟"
  },
  "hi-IN": {
   "one": "{count} त्रुटि के साथ लागू करें?",
   "other": "{count} त्रुटियों के साथ लागू करें?"
  },
  "id-ID": {
   "other": "Terapkan dengan {count} kesalahan?"
  },
  "ms-MY": {
   "other": "Guna dengan {count} ralat?"
  },
  "es-ES": {
   "many": "¿Aplicar con {count} errores?",
   "one": "¿Aplicar con {count} error?",
   "other": "¿Aplicar con {count} errores?"
  },
  "fr-FR": {
   "many": "Appliquer avec {count} erreurs ?",
   "one": "Appliquer avec {count} erreur ?",
   "other": "Appliquer avec {count} erreurs ?"
  },
  "de-DE": {
   "one": "Mit {count} Fehler anwenden?",
   "other": "Mit {count} Fehlern anwenden?"
  },
  "pt-BR": {
   "many": "Aplicar com {count} erros?",
   "one": "Aplicar com {count} erro?",
   "other": "Aplicar com {count} erros?"
  }
 },
 "commandsMerged": {
  "en-AU": {
   "one": "{count} command merged",
   "other": "{count} commands merged"
  },
  "ur-PK": {
   "one": "{count} کمانڈ ضم ہوئی",
   "other": "{count} کمانڈز ضم ہوئیں"
  },
  "ar-AE": {
   "few": "تم دمج {count} أوامر",
   "many": "تم دمج {count} أمرًا",
   "one": "تم دمج أمر واحد",
   "other": "تم دمج {count} أمر",
   "two": "تم دمج أمرين",
   "zero": "لم يتم دمج أي أمر"
  },
  "hi-IN": {
   "one": "{count} कमांड मर्ज किया गया",
   "other": "{count} कमांड मर्ज किए गए"
  },
  "id-ID": {
   "other": "{count} perintah digabungkan"
  },
  "ms-MY": {
   "other": "{count} arahan digabungkan"
  },
  "es-ES": {
   "many": "{count} comandos fusionados",
   "one": "{count} comando fusionado",
   "other": "{count} comandos fusionados"
  },
  "fr-FR": {
   "many": "{count} commandes fusionnées",
   "one": "{count} commande fusionnée",
   "other": "{count} commandes fusionnées"
  },
  "de-DE": {
   "one": "{count} Befehl zusammengeführt",
   "other": "{count} Befehle zusammengeführt"
  },
  "pt-BR": {
   "many": "{count} comandos mesclados",
   "one": "{count} comando mesclado",
   "other": "{count} comandos mesclados"
  }
 },
 "entriesPostedToBooks": {
  "en-AU": {
   "one": "{count} entry posted to books",
   "other": "{count} entries posted to books"
  },
  "ur-PK": {
   "one": "{count} اندراج کھاتوں میں پوسٹ ہوا",
   "other": "{count} اندراجات کھاتوں میں پوسٹ ہوئے"
  },
  "ar-AE": {
   "few": "تم ترحيل {count} قيود إلى الدفاتر",
   "many": "تم ترحيل {count} قيدًا إلى الدفاتر",
   "one": "تم ترحيل قيد واحد إلى الدفاتر",
   "other": "تم ترحيل {count} قيد إلى الدفاتر",
   "two": "تم ترحيل قيدين إلى الدفاتر",
   "zero": "لم يتم ترحيل أي قيد إلى الدفاتر"
  },
  "hi-IN": {
   "one": "{count} प्रविष्टि बहियों में दर्ज की गई",
   "other": "{count} प्रविष्टियाँ बहियों में दर्ज की गईं"
  },
  "id-ID": {
   "other": "{count} entri diposting ke pembukuan"
  },
  "ms-MY": {
   "other": "{count} entri diposkan ke buku akaun"
  },
  "es-ES": {
   "many": "{count} asientos registrados en los libros",
   "one": "{count} asiento registrado en los libros",
   "other": "{count} asientos registrados en los libros"
  },
  "fr-FR": {
   "many": "{count} écritures comptabilisées dans les livres",
   "one": "{count} écriture comptabilisée dans les livres",
   "other": "{count} écritures comptabilisées dans les livres"
  },
  "de-DE": {
   "one": "{count} Eintrag in die Bücher gebucht",
   "other": "{count} Einträge in die Bücher gebucht"
  },
  "pt-BR": {
   "many": "{count} lançamentos registrados nos livros",
   "one": "{count} lançamento registrado nos livros",
   "other": "{count} lançamentos registrados nos livros"
  }
 },
 "moneyConflictsRefused": {
  "en-AU": {
   "one": "{count} money conflict refused",
   "other": "{count} money conflicts refused"
  },
  "ur-PK": {
   "one": "{count} رقم کا تنازع مسترد ہوا",
   "other": "{count} رقم کے تنازعات مسترد ہوئے"
  },
  "ar-AE": {
   "few": "تم رفض {count} تعارضات مالية",
   "many": "تم رفض {count} تعارضًا ماليًا",
   "one": "تم رفض تعارض مالي واحد",
   "other": "تم رفض {count} تعارض مالي",
   "two": "تم رفض تعارضين ماليين",
   "zero": "لم يتم رفض أي تعارض مالي"
  },
  "hi-IN": {
   "one": "{count} धन-संबंधी टकराव अस्वीकार किया गया",
   "other": "{count} धन-संबंधी टकराव अस्वीकार किए गए"
  },
  "id-ID": {
   "other": "{count} konflik uang ditolak"
  },
  "ms-MY": {
   "other": "{count} konflik wang ditolak"
  },
  "es-ES": {
   "many": "{count} conflictos monetarios rechazados",
   "one": "{count} conflicto monetario rechazado",
   "other": "{count} conflictos monetarios rechazados"
  },
  "fr-FR": {
   "many": "{count} conflits monétaires refusés",
   "one": "{count} conflit monétaire refusé",
   "other": "{count} conflits monétaires refusés"
  },
  "de-DE": {
   "one": "{count} Geldkonflikt abgelehnt",
   "other": "{count} Geldkonflikte abgelehnt"
  },
  "pt-BR": {
   "many": "{count} conflitos monetários recusados",
   "one": "{count} conflito monetário recusado",
   "other": "{count} conflitos monetários recusados"
  }
 },
 "hiddenRows": {
  "en-AU": {
   "one": "Showing the first {shown} of {total}; {count} more row not shown. Search or filter to narrow the list.",
   "other": "Showing the first {shown} of {total}; {count} more rows not shown. Search or filter to narrow the list."
  },
  "ur-PK": {
   "one": "{total} میں سے پہلی {shown} دکھائی جا رہی ہیں؛ {count} مزید قطار نہیں دکھائی گئی۔ فہرست محدود کرنے کے لیے تلاش یا فلٹر کریں۔",
   "other": "{total} میں سے پہلی {shown} دکھائی جا رہی ہیں؛ {count} مزید قطاریں نہیں دکھائی گئیں۔ فہرست محدود کرنے کے لیے تلاش یا فلٹر کریں۔"
  },
  "ar-AE": {
   "zero": "عرض أول {shown} من {total}؛ لا صفوف إضافية مخفية. ابحث أو صفِّ لتضييق القائمة.",
   "one": "عرض أول {shown} من {total}؛ صف إضافي واحد غير معروض. ابحث أو صفِّ لتضييق القائمة.",
   "two": "عرض أول {shown} من {total}؛ صفان إضافيان غير معروضين. ابحث أو صفِّ لتضييق القائمة.",
   "few": "عرض أول {shown} من {total}؛ {count} صفوف إضافية غير معروضة. ابحث أو صفِّ لتضييق القائمة.",
   "many": "عرض أول {shown} من {total}؛ {count} صفًا إضافيًا غير معروض. ابحث أو صفِّ لتضييق القائمة.",
   "other": "عرض أول {shown} من {total}؛ {count} صف إضافي غير معروض. ابحث أو صفِّ لتضييق القائمة."
  },
  "hi-IN": {
   "one": "{total} में से पहली {shown} दिखाई जा रही हैं; {count} और पंक्ति नहीं दिखाई गई। सूची सीमित करने के लिए खोजें या फ़िल्टर करें।",
   "other": "{total} में से पहली {shown} दिखाई जा रही हैं; {count} और पंक्तियाँ नहीं दिखाई गईं। सूची सीमित करने के लिए खोजें या फ़िल्टर करें।"
  },
  "id-ID": {
   "other": "Menampilkan {shown} pertama dari {total}; {count} baris lagi tidak ditampilkan. Cari atau saring untuk mempersempit daftar."
  },
  "ms-MY": {
   "other": "Memaparkan {shown} pertama daripada {total}; {count} baris lagi tidak dipaparkan. Cari atau tapis untuk mengecilkan senarai."
  },
  "es-ES": {
   "one": "Mostrando las primeras {shown} de {total}; {count} fila más no mostrada. Busque o filtre para acotar la lista.",
   "many": "Mostrando las primeras {shown} de {total}; {count} filas más no mostradas. Busque o filtre para acotar la lista.",
   "other": "Mostrando las primeras {shown} de {total}; {count} filas más no mostradas. Busque o filtre para acotar la lista."
  },
  "fr-FR": {
   "one": "Affichage des {shown} premières sur {total} ; {count} ligne de plus non affichée. Recherchez ou filtrez pour réduire la liste.",
   "many": "Affichage des {shown} premières sur {total} ; {count} lignes de plus non affichées. Recherchez ou filtrez pour réduire la liste.",
   "other": "Affichage des {shown} premières sur {total} ; {count} lignes de plus non affichées. Recherchez ou filtrez pour réduire la liste."
  },
  "de-DE": {
   "one": "Die ersten {shown} von {total} werden angezeigt; {count} weitere Zeile wird nicht angezeigt. Suchen oder filtern Sie, um die Liste einzugrenzen.",
   "other": "Die ersten {shown} von {total} werden angezeigt; {count} weitere Zeilen werden nicht angezeigt. Suchen oder filtern Sie, um die Liste einzugrenzen."
  },
  "pt-BR": {
   "one": "Mostrando as primeiras {shown} de {total}; {count} linha a mais não mostrada. Pesquise ou filtre para reduzir a lista.",
   "many": "Mostrando as primeiras {shown} de {total}; {count} linhas a mais não mostradas. Pesquise ou filtre para reduzir a lista.",
   "other": "Mostrando as primeiras {shown} de {total}; {count} linhas a mais não mostradas. Pesquise ou filtre para reduzir a lista."
  }
 },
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
  const formatted = numberFormat(intlLocale(locale)).format(count);
  return fill(template, { count: formatted, ...vars });
}
