// Local OCR worker shell: Tesseract loads only on user action, image stays on device.
self.onmessage = (event) => {
  self.postMessage({ ok: false, note: "Load Tesseract locally before OCR", name: event.data?.name ?? "" });
};
