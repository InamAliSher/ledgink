// SPDX-License-Identifier: Apache-2.0
export function batchGate(batch: number) { return { batch, ok: batch >= 24 }; }
