// SPDX-License-Identifier: Apache-2.0
import { MAX_RECEIPT_TEXT_CHARS } from "./receipt";
import { truncateText } from "./share-feedback";

export const RECEIPT_TEXT_KEY = "ledgink.receiptText";
/** A phone photo is a few megabytes; anything far beyond that is
 *  not a receipt and must not be decoded whole on the device. */
export const MAX_RECEIPT_IMAGE_BYTES = 20_000_000;
export const MAX_RECEIPT_IMAGE_PIXELS = 40_000_000;
export const RECEIPT_TOO_LARGE = "Receipt image is too large to read on this device";

const capText = (text: string) => truncateText(text, MAX_RECEIPT_TEXT_CHARS);

/** Read receipt text on this device; the image is never uploaded. */
export async function readReceiptImage(file: File): Promise<string> {
  if (!Number.isFinite(file.size) || file.size < 0
    || file.size > MAX_RECEIPT_IMAGE_BYTES) {
    throw new Error(RECEIPT_TOO_LARGE);
  }
  if (file.type && !file.type.startsWith("image/")) throw new Error();
  const Detector = (window as unknown as {
    TextDetector?: new () => {
      detect: (source: ImageBitmapSource) => Promise<{ rawValue: string }[]>;
    };
  }).TextDetector;
  // Decode once to enforce the pixel cap before either OCR engine
  // sees the image; a small file can still expand to a huge bitmap.
  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    if (Detector) throw new Error();
    // Without a detector, tesseract gets its chance to read formats
    // the bitmap decoder rejects; the byte cap above still applies.
  }
  if (bitmap && bitmap.width * bitmap.height > MAX_RECEIPT_IMAGE_PIXELS) {
    bitmap.close();
    throw new Error(RECEIPT_TOO_LARGE);
  }
  if (Detector && bitmap) {
    try {
      const found = await new Detector().detect(bitmap);
      return capText(found.map((item) => item.rawValue).join("\n"));
    } finally {
      bitmap.close();
    }
  }
  bitmap?.close();
  const { createWorker, PSM } = await import("tesseract.js");
  const worker = await createWorker("eng", undefined, {
    workerPath: "/ocr/worker.min.js",
    corePath: "/ocr",
    langPath: "/ocr",
    workerBlobURL: false,
    gzip: true,
  });
  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
    const { data } = await worker.recognize(file);
    return capText(data.text);
  } finally {
    await worker.terminate();
  }
}
