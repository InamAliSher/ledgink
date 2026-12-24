// SPDX-License-Identifier: Apache-2.0
export function docsAudit(files: string[]) {
  return files.filter((f)=>f.endsWith(".md")).length;
}
export function featureDepth(items: string[]) {
  return { count: items.length, unique: new Set(items).size };
}
