// SPDX-License-Identifier: Apache-2.0

import { type ComponentType, type Dispatch, type SetStateAction } from "react";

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

// Panels have heterogeneous props; per-panel prop types are the tracked fix.
type PanelComponent = ComponentType<any>;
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
  createDocument: (kind: DocKind, contact: string, rawLines: { description: string; amount: string; taxCode: string }[], docCurrency: string, rate: string, docDate?: string) => void;
  postDocument: (doc: Document) => void;
  payDocument: (doc: Document, amountText: string, payRate?: string) => void;
  exportEncryptedBooks: (passphrase: string) => Promise<void>;
  importEncryptedBooks: (file: File, passphrase: string) => Promise<void>;
  pushEncryptedRelay: (server: string, token: string, passphrase: string) => Promise<void>;
  pullEncryptedRelay: (server: string, token: string, passphrase: string) => Promise<void>;
  AssetsPanel: PanelComponent;
  BankPanel: PanelComponent;
  BudgetsPanel: PanelComponent;
  ProjectsPanel: PanelComponent;
  RolesPanel: PanelComponent;
  WorkflowPanel: PanelComponent;
  ClosablePanel: PanelComponent;
  SyncPanel: PanelComponent;
  AuditExportPanel: PanelComponent;
  BankRulesPanel: PanelComponent;
  FxRevaluationPanel: PanelComponent;
  CashflowPanel: PanelComponent;
  ImportJournalPanel: PanelComponent;
  CompaniesPanel: PanelComponent;
  RemindersPanel: PanelComponent;
  TimesheetPanel: PanelComponent;
  LoanPanel: PanelComponent;
  ReportPackPanel: PanelComponent;
  RecurringPanel: PanelComponent;
  PaymentLinkPanel: PanelComponent;
  StatementPanel: PanelComponent;
  ChartImportPanel: PanelComponent;
  DemoSeedPanel: PanelComponent;
  ExpenseClaimsPanel: PanelComponent;
  MileagePanel: PanelComponent;
  ReceivingPanel: PanelComponent;
  PriceListPanel: PanelComponent;
  BarcodeSearchPanel: PanelComponent;
  PayslipPanel: PanelComponent;
  LeavePanel: PanelComponent;
  SuperPanel: PanelComponent;
  TaxWorksheetPanel: PanelComponent;
  UblPanel: PanelComponent;
  PeppolPanel: PanelComponent;
  SaftPanel: PanelComponent;
  ReceiptPanel: PanelComponent;
  CategorisePanel: PanelComponent;
  ContactsChart: PanelComponent;
  Documents: PanelComponent;
  InventoryPanel: PanelComponent;
  OpeningBalances: PanelComponent;
  PayrollPanel: PanelComponent;
  Reports: PanelComponent;
  TrialBalance: PanelComponent;
}
