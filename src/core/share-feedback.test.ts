// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import {
  addFeedback, hasSharedContent, MAX_FEEDBACK_LENGTH, parseFeedback, parseSharedContent,
  removeFeedback, withoutSharedContent,
} from "./share-feedback";
import setupTools from "../features/settings/SetupToolsPanel.tsx?raw";
import receiptPanel from "../features/journal/panel-receipt-panel.tsx?raw";
import app from "../app/App.tsx?raw";
import manifest from "../../public/manifest.webmanifest?raw";

describe("share target and local feedback", () => {
  it("consumes title, text and a safe URL once", () => {
    const search = "?locale=ur-PK&title=Receipt&text=Shop%20total%20100&url=https%3A%2F%2Fexample.com%2Fr";
    expect(parseSharedContent(search)?.combined).toBe(
      "Receipt\nShop total 100\nhttps://example.com/r",
    );
    expect(hasSharedContent(search)).toBe(true);
    expect(withoutSharedContent(search)).toBe("?locale=ur-PK");
    expect(parseSharedContent("?url=javascript%3Aalert(1)")).toBeNull();
    expect(JSON.parse(manifest).share_target.params).toEqual({
      title: "title", text: "text", url: "url",
    });
    expect(app).toContain("hasSharedContent(location.search)");
    expect(setupTools).toContain("parseSharedContent(location.search)");
    expect(setupTools).toContain("withoutSharedContent(location.search)");
  });

  it("feedback storage is robust, listed and deletable", () => {
    expect(parseFeedback("not json")).toEqual([]);
    expect(parseFeedback('[" first ", 3, "", "second"]')).toEqual(["first", "second"]);
    expect(addFeedback(["first"], " second ")).toEqual(["first", "second"]);
    expect(removeFeedback(["first", "second"], 0)).toEqual(["second"]);
    expect(setupTools).toContain("savedFeedback.map");
    expect(setupTools).toContain("removeFeedback(savedFeedback, index)");
  });

  it("camera capture feeds the receipt draft instead of a dead input", () => {
    expect(setupTools).toContain('capture="environment"');
    expect(setupTools).toContain("readReceiptImage(file)");
    expect(setupTools).toContain('sessionStorage.setItem(RECEIPT_TEXT_KEY, text)');
    expect(receiptPanel).toContain('capture="environment"');
    expect(receiptPanel).toContain("sessionStorage.getItem(RECEIPT_TEXT_KEY)");
  });
  it("feedback items are capped without splitting emoji", () => {
    const long = "x".repeat(MAX_FEEDBACK_LENGTH + 500);
    expect(parseFeedback(JSON.stringify([long, "ok"]))).toEqual(["x".repeat(MAX_FEEDBACK_LENGTH), "ok"]);
    expect(addFeedback([], long)[0]).toHaveLength(MAX_FEEDBACK_LENGTH);
    const emoji = "x".repeat(MAX_FEEDBACK_LENGTH - 1) + "\u{1F600}tail";
    const capped = addFeedback([], emoji)[0]!;
    expect(capped).toBe("x".repeat(MAX_FEEDBACK_LENGTH - 1));
    expect(parseSharedContent("?text=" + "y".repeat(3999) + "\u{1F600}")?.text).toBe("y".repeat(3999));
  });
});
