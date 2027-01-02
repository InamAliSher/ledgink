// SPDX-License-Identifier: Apache-2.0

export const RECEIPT_TEXT_KEY = "ledgink.receiptText";

/** Read receipt text on this device; the image is never uploaded. */
export async function readReceiptImage(file: File): Promise<string> {
  const Detector = (window as unknown as {
    TextDetector?: new () => {
      detect: (source: ImageBitmapSource) => Promise<{ rawValue: string }[]>;
    };
  }).TextDetector;
  if (Detector) {
    const bitmap = await createImageBitmap(file);
    try {
      const found = await new Detector().detect(bitmap);
      return found.map((item) => item.rawValue).join("\n");
    } finally {
      bitmap.close();
    }
  }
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
    return data.text;
  } finally {
    await worker.terminate();
  }
}
