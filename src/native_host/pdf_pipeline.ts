import { PDFDocument } from "pdf-lib";

import { PrintServiceError } from "../shared/errors";
import type { PrintMode, PrintOrder } from "../shared/types";

function selectIndexes(pageCount: number, mode: PrintMode, order: PrintOrder): number[] {
  const indexes = Array.from({ length: pageCount }, (_value, index) => index).filter((index) => {
    if (mode === "normal") {
      return true;
    }

    const humanPageNumber = index + 1;
    if (mode === "odd") {
      return humanPageNumber % 2 === 1;
    }
    return humanPageNumber % 2 === 0;
  });

  if (order === "desc") {
    indexes.reverse();
  }

  return indexes;
}

export async function transformPdfForPrint(
  sourceBytes: Uint8Array,
  mode: PrintMode,
  order: PrintOrder
): Promise<Uint8Array> {
  let document: PDFDocument;

  try {
    document = await PDFDocument.load(sourceBytes);
  } catch (error) {
    throw new PrintServiceError(
      "submission-failed",
      error instanceof Error ? `Failed to read PDF: ${error.message}` : "Failed to read PDF"
    );
  }

  const pages = document.getPages();
  if (pages.length === 0) {
    throw new PrintServiceError("submission-failed", "PDF has no pages");
  }

  if ((mode === "odd" || mode === "even") && pages.length % 2 === 1) {
    const lastPage = pages[pages.length - 1];
    const { width, height } = lastPage.getSize();
    document.addPage([width, height]);
  }

  const totalPages = document.getPageCount();
  const indexes = selectIndexes(totalPages, mode, order);
  const target = await PDFDocument.create();
  const copiedPages = await target.copyPages(document, indexes);

  for (const page of copiedPages) {
    target.addPage(page);
  }

  return target.save();
}

export async function getPdfPageCount(sourceBytes: Uint8Array): Promise<number> {
  try {
    const document = await PDFDocument.load(sourceBytes);
    return document.getPageCount();
  } catch (error) {
    throw new PrintServiceError(
      "submission-failed",
      error instanceof Error ? `Failed to inspect PDF: ${error.message}` : "Failed to inspect PDF"
    );
  }
}
