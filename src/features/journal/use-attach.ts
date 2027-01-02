// SPDX-License-Identifier: Apache-2.0
import type { Dispatch, SetStateAction } from "react";
import { attachmentHash, saveAttachmentBlob } from "../../core/attachments-idb";
import {
  MAX_ATTACHMENT_BYTES, MAX_ATTACHMENT_NAME_CHARS, MAX_ATTACHMENTS_PER_LIST,
  type Attachment,
} from "../../core/ledger";
import { truncateText } from "../../core/share-feedback";
import { uuidv7 } from "../../core/id";

/** Stored attachment name: bounded like the restore border, with
 *  control characters stripped so a crafted filename cannot break
 *  announcements, exports or the attachment list rendering. */
export const attachmentName = (raw: string): string => {
  const cleaned = [...raw].filter((ch) => {
    const c = ch.codePointAt(0)!;
    return c >= 0x20 && c !== 0x7f;
  }).join("").trim();
  return truncateText(cleaned || "attachment", MAX_ATTACHMENT_NAME_CHARS);
};

export function useAttach(
  count: number,
  setAttachments: Dispatch<SetStateAction<Attachment[]>>,
  setAnnounce: (s: string) => void,
) {
  return (file: File) => {
    const name = attachmentName(file.name);
    if (!/^(image\/(png|jpeg|webp|gif)|application\/pdf)$/.test(file.type)) {
      setAnnounce(`Attachment type not allowed: ${name} (images and PDF only)`); return;
    }
    if (file.size <= 0 || file.size > MAX_ATTACHMENT_BYTES) {
      // Canonical size text; localiseMessage renders it with the
      // interface language's unit name and decimal separator.
      const size = "1.5 MB";
      setAnnounce(`Attachment too large: ${name} is over ${size} local limit`); return;
    }
    if (count >= MAX_ATTACHMENTS_PER_LIST) {
      setAnnounce(`Too many attachments: ${MAX_ATTACHMENTS_PER_LIST} maximum`); return;
    }
    const reader = new FileReader();
    reader.onerror = () => setAnnounce(`Attachment could not be read: ${name}`);
    reader.onabort = () => setAnnounce(`Attachment could not be read: ${name}`);
    reader.onload = async () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl.startsWith(`data:${file.type};base64,`)) {
        setAnnounce(`Attachment could not be read: ${name}`); return;
      }
      const hash = await attachmentHash(file).catch(() => undefined);
      const id = uuidv7();
      void saveAttachmentBlob(id, file).catch(() => { /* dataUrl in state remains */ });
      setAttachments((prev) =>
        // Backstop for rapid attaches before a re-render: the list
        // never grows past the restore cap.
        prev.length >= MAX_ATTACHMENTS_PER_LIST
          ? prev
          : [...prev, { id, name, mime: file.type, size: file.size, dataUrl, hash }]);
      setAnnounce(`Attached ${name}`);
    };
    reader.readAsDataURL(file);
  };
}
