// SPDX-License-Identifier: Apache-2.0
import type { Dispatch, SetStateAction } from "react";
import { attachmentHash, saveAttachmentBlob } from "../../core/attachments-idb";
import { MAX_ATTACHMENT_BYTES, type Attachment } from "../../core/ledger";
import { uuidv7 } from "../../core/id";
export function useAttach(setAttachments: Dispatch<SetStateAction<Attachment[]>>, setAnnounce: (s: string) => void) {
  return (file: File) => {
    if (!/^(image\/(png|jpeg|webp|gif)|application\/pdf)$/.test(file.type)) {
      setAnnounce(`Attachment type not allowed: ${file.name} (images and PDF only)`); return;
    }
    if (file.size > MAX_ATTACHMENT_BYTES) {
      // Canonical size text; localiseMessage renders it with the
      // interface language's unit name and decimal separator.
      const size = "1.5 MB";
      setAnnounce(`Attachment too large: ${file.name} is over ${size} local limit`); return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const hash = await attachmentHash(file).catch(() => undefined);
      const id = uuidv7();
      void saveAttachmentBlob(id, file).catch(() => { /* dataUrl in state remains */ });
      setAttachments((prev) => [...prev, { id, name: file.name, mime: file.type, size: file.size, dataUrl: String(reader.result), hash }]);
      setAnnounce(`Attached ${file.name}`);
    };
    reader.readAsDataURL(file);
  };
}
