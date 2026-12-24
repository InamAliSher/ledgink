// SPDX-License-Identifier: Apache-2.0
export function notificationsCentre(items: { title: string; read: boolean }[]) {
  return { items, unread: items.filter((item) => !item.read).length };
}
export function reminderSchedule(dueIso: string) {
  const due = new Date(`${dueIso}T00:00:00Z`);
  return [-3, 0, 7, 14].map((offset) => {
    const date = new Date(due); date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  });
}
export function emailDraftPack(contact: string, number: string) {
  return [
    `Subject: Invoice ${number}`,
    `Hello ${contact}, invoice ${number} is attached in Ledgink export.`,
    "Thank you.",
  ].join("\n");
}
export function statementRun(contacts: { name: string; balanceMinor: bigint }[]) {
  return contacts.filter((contact) => contact.balanceMinor !== 0n)
    .map((contact) => ({ ...contact, statement: `Statement ${contact.name} ${contact.balanceMinor}` }));
}
export function allocationSplit(paymentMinor: bigint, invoices: { id: string; dueMinor: bigint }[]) {
  let remaining = paymentMinor;
  return invoices.map((invoice) => {
    const appliedMinor = remaining > invoice.dueMinor ? invoice.dueMinor : remaining;
    remaining -= appliedMinor;
    return { id: invoice.id, appliedMinor, remainingMinor: invoice.dueMinor - appliedMinor };
  });
}
export function applyCreditNote(creditMinor: bigint, invoiceDueMinor: bigint) {
  const appliedMinor = creditMinor > invoiceDueMinor ? invoiceDueMinor : creditMinor;
  return { appliedMinor, creditLeftMinor: creditMinor - appliedMinor,
    invoiceLeftMinor: invoiceDueMinor - appliedMinor };
}
export function writeOffBadDebt(amountMinor: bigint, approved: boolean) {
  return approved
    ? { status: "written-off", lines: [
        { account: "Bad debt expense", amountMinor },
        { account: "1100 Accounts receivable", amountMinor: -amountMinor }] }
    : { status: "pending-approval", lines: [] };
}
