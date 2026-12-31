// SPDX-License-Identifier: Apache-2.0

import { type Dispatch, type SetStateAction } from "react";

import { type CurrencyCode } from "../../core/money";
import { type JournalCommand, type JournalLine } from "../../core/journal";
import { type Account } from "../../core/accounts";
import { type EntryStatus, type PostedEntry } from "../../core/ledger";
import { type CountryPack } from "../../core/tax";

import { type CalendarDate } from "@internationalized/date";
import { type BankLine } from "../../core/bank";

import { type InventoryItem } from "../../core/inventory";
import { type FixedAsset } from "../../core/assets";
import type { Budget } from "../../core/budgets";
import { type Role } from "../../core/roles";
import type { BankRule } from "../../core/bank-rules";
import { type RecurringInvoice } from "../../core/recurring";


import { type DocKind, type Document } from "../../core/documents";
import { type Col } from "./fixtures";
import { type Locale } from "../../i18n/catalog";

export interface ScreenPanelsContext {
  section: string; entries: PostedEntry[]; accounts: Account[]; draftLines: JournalLine[];
  currency: CurrencyCode; locale: Locale; documents: Document[];
  pack: CountryPack; journalDate: CalendarDate; bankLines: BankLine[];
  bankRules: BankRule[]; items: InventoryItem[]; activity: { at: string; text: string }[];
  assets: FixedAsset[]; budgets: Budget[]; projects: string[]; role: Role;
  companyState: { companies: string[]; active: string }; contacts: string[];
  contactDetails: Record<string, { email?: string | undefined; phone?: string | undefined; kind?: string | undefined }>;
  setContactDetails: Dispatch<SetStateAction<Record<string, { email?: string | undefined; phone?: string | undefined; kind?: string | undefined }>>>;
  recurringInvoices: RecurringInvoice[];
  dispatch: Dispatch<JournalCommand>;
  focusCell: (r: number, c: Col, allowNewRow?: boolean) => void;
  setAnnounce: Dispatch<SetStateAction<string>>;
  record: (text: string) => void;
  setEntries: Dispatch<SetStateAction<PostedEntry[]>>;
  setDocuments: Dispatch<SetStateAction<Document[]>>;
  setContacts: Dispatch<SetStateAction<string[]>>;
  setAccounts: Dispatch<SetStateAction<Account[]>>;
  setBankLines: Dispatch<SetStateAction<BankLine[]>>;
  setBankRules: Dispatch<SetStateAction<BankRule[]>>;
  setItems: Dispatch<SetStateAction<InventoryItem[]>>;
  setAssets: Dispatch<SetStateAction<FixedAsset[]>>;
  setBudgets: Dispatch<SetStateAction<Budget[]>>;
  setProjects: Dispatch<SetStateAction<string[]>>;
  setRecurringInvoices: Dispatch<SetStateAction<RecurringInvoice[]>>;
  setRole: Dispatch<SetStateAction<Role>>;
  setStatus: Dispatch<SetStateAction<EntryStatus>>;
  setDraftId: Dispatch<SetStateAction<string>>;
  setReversesSeq: Dispatch<SetStateAction<number | null>>;
  setJournalDate: Dispatch<SetStateAction<CalendarDate>>;
  lockDate: string | null;
  setLockDate: Dispatch<SetStateAction<string | null>>;
  createDocument: (kind: DocKind, contact: string, rawLines: { description: string; amount: string; taxCode: string; account?: string | undefined }[], docCurrency: string, rate: string, docDate?: string) => void;
  postDocument: (doc: Document) => void;
  payDocument: (doc: Document, amountText: string, payRate?: string) => void;
  exportEncryptedBooks: (passphrase: string) => Promise<void>;
  importEncryptedBooks: (file: File, passphrase: string) => Promise<void>;
  pushEncryptedRelay: (server: string, token: string, passphrase: string) => Promise<void>;
  pullEncryptedRelay: (server: string, token: string, passphrase: string) => Promise<void>;
  AssetsPanel: import("./use-panels").PanelsModule["AssetsPanel"];
  BankPanel: import("./use-panels").PanelsModule["BankPanel"];
  BudgetsPanel: import("./use-panels").PanelsModule["BudgetsPanel"];
  ProjectsPanel: import("./use-panels").PanelsModule["ProjectsPanel"];
  RolesPanel: import("./use-panels").PanelsModule["RolesPanel"];
  WorkflowPanel: import("./use-panels").PanelsModule["WorkflowPanel"];
  ClosablePanel: import("./use-panels").PanelsModule["ClosablePanel"];
  SyncPanel: import("./use-panels").PanelsModule["SyncPanel"];
  AuditExportPanel: import("./use-panels").PanelsModule["AuditExportPanel"];
  BankRulesPanel: import("./use-panels").PanelsModule["BankRulesPanel"];
  FxRevaluationPanel: import("./use-panels").PanelsModule["FxRevaluationPanel"];
  CashflowPanel: import("./use-panels").PanelsModule["CashflowPanel"];
  ImportJournalPanel: import("./use-panels").PanelsModule["ImportJournalPanel"];
  CompaniesPanel: import("./use-panels").PanelsModule["CompaniesPanel"];
  RemindersPanel: import("./use-panels").PanelsModule["RemindersPanel"];
  TimesheetPanel: import("./use-panels").PanelsModule["TimesheetPanel"];
  LoanPanel: import("./use-panels").PanelsModule["LoanPanel"];
  ReportPackPanel: import("./use-panels").PanelsModule["ReportPackPanel"];
  RecurringPanel: import("./use-panels").PanelsModule["RecurringPanel"];
  PaymentLinkPanel: import("./use-panels").PanelsModule["PaymentLinkPanel"];
  StatementPanel: import("./use-panels").PanelsModule["StatementPanel"];
  ChartImportPanel: import("./use-panels").PanelsModule["ChartImportPanel"];
  DemoSeedPanel: import("./use-panels").PanelsModule["DemoSeedPanel"];
  ExpenseClaimsPanel: import("./use-panels").PanelsModule["ExpenseClaimsPanel"];
  MileagePanel: import("./use-panels").PanelsModule["MileagePanel"];
  ReceivingPanel: import("./use-panels").PanelsModule["ReceivingPanel"];
  PriceListPanel: import("./use-panels").PanelsModule["PriceListPanel"];
  BarcodeSearchPanel: import("./use-panels").PanelsModule["BarcodeSearchPanel"];
  PayslipPanel: import("./use-panels").PanelsModule["PayslipPanel"];
  LeavePanel: import("./use-panels").PanelsModule["LeavePanel"];
  SuperPanel: import("./use-panels").PanelsModule["SuperPanel"];
  TaxWorksheetPanel: import("./use-panels").PanelsModule["TaxWorksheetPanel"];
  UblPanel: import("./use-panels").PanelsModule["UblPanel"];
  PeppolPanel: import("./use-panels").PanelsModule["PeppolPanel"];
  SaftPanel: import("./use-panels").PanelsModule["SaftPanel"];
  ReceiptPanel: import("./use-panels").PanelsModule["ReceiptPanel"];
  CategorisePanel: import("./use-panels").PanelsModule["CategorisePanel"];
  ContactsChart: import("./use-panels").PanelsModule["ContactsChart"];
  Documents: import("./use-panels").PanelsModule["Documents"];
  InventoryPanel: import("./use-panels").PanelsModule["InventoryPanel"];
  OpeningBalances: import("./use-panels").PanelsModule["OpeningBalances"];
  PayrollPanel: import("./use-panels").PanelsModule["PayrollPanel"];
  Reports: import("./use-panels").PanelsModule["Reports"];
  TrialBalance: import("./use-panels").PanelsModule["TrialBalance"];
}
