// SPDX-License-Identifier: Apache-2.0
/** Download a generated file. The object URL is revoked after the
 *  click has had a chance to start the download; revoking in the
 *  same tick can cancel it in some browsers, and never revoking
 *  leaks the blob for the life of the page. One helper so every
 *  export cleans up the same way. */
export function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
