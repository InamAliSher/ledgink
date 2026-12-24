// SPDX-License-Identifier: Apache-2.0
export function auditSummary(pass: number, fail: number) {
  return { pass, fail, ok: fail === 0 };
}
