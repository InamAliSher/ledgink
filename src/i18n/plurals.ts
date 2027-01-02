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
