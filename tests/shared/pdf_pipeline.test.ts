import { PDFDocument } from "pdf-lib";
import { describe, expect, test } from "vitest";

import { getPdfPageCount, transformPdfForPrint } from "../../src/native_host/pdf_pipeline";

async function createPdf(pageWidths: number[]): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  for (const width of pageWidths) {
    document.addPage([width, 200]);
  }
  return document.save();
}

async function getPageWidths(source: Uint8Array): Promise<number[]> {
  const document = await PDFDocument.load(source);
  return document.getPages().map((page) => page.getWidth());
}

describe("transformPdfForPrint", () => {
  test("keeps all pages for normal asc mode", async () => {
    const input = await createPdf([100, 120, 140]);

    const output = await transformPdfForPrint(input, "normal", "asc");

    await expect(getPdfPageCount(output)).resolves.toBe(3);
    await expect(getPageWidths(output)).resolves.toEqual([100, 120, 140]);
  });

  test("reverses pages for normal desc mode", async () => {
    const input = await createPdf([100, 200, 300]);

    const output = await transformPdfForPrint(input, "normal", "desc");

    await expect(getPageWidths(output)).resolves.toEqual([300, 200, 100]);
  });

  test("pads odd-page documents before filtering odd pages", async () => {
    const input = await createPdf([100, 120, 140]);

    const output = await transformPdfForPrint(input, "odd", "asc");

    await expect(getPdfPageCount(output)).resolves.toBe(2);
    await expect(getPageWidths(output)).resolves.toEqual([100, 140]);
  });

  test("pads odd-page documents before filtering even pages", async () => {
    const input = await createPdf([100, 120, 140]);

    const output = await transformPdfForPrint(input, "even", "asc");

    await expect(getPdfPageCount(output)).resolves.toBe(2);
    await expect(getPageWidths(output)).resolves.toEqual([120, 140]);
  });
});
