// SPDX-License-Identifier: Apache-2.0
export const workflowKeyFor = (active: string, name: string) =>
  active && active !== "default" ? `${name}.${active}` : name;
export function readWorkflow(active: string) {
  try {
    const approvals = JSON.parse(localStorage.getItem(workflowKeyFor(active, "ledgink.approvals")) ?? "[]")
      .map((a: { amountMinor: string }) => ({ ...a, amountMinor: BigInt(a.amountMinor) }));
    const inbox = JSON.parse(localStorage.getItem(workflowKeyFor(active, "ledgink.inbox")) ?? "[]");
    return { approvals, inbox };
  } catch { return { approvals: [], inbox: [] }; }
}
