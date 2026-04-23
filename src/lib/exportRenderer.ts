import { buildExportSummary } from "@/lib/exportContract";
import { type PocketPage } from "@/lib/mockData";

const EXPORT_IGNORED_SELECTORS = [
  ".layer-transform-handles",
  ".canvas-layer-actions",
  ".canvas-smart-guide",
  ".canvas-marquee-selection"
].join(", ");

export type ExportFormat = "PNG" | "PDF" | "MP4";

function canvasExportBackgroundForPage(page: PocketPage) {
  const canvasLayer = page.layers.find((layer) => layer.kind === "canvas");
  return canvasLayer?.fill ?? "#ffffff";
}

function sanitizeFileStem(name: string) {
  const normalized = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return normalized || "pocket-slide";
}

function scaleForQuality(page: PocketPage, width: number, height: number, quality: number) {
  const summary = buildExportSummary(page);
  const baseScale = Math.max(summary.pixelWidth / width, summary.pixelHeight / height);
  const qualityFactor = Math.max(0.35, quality / 8);

  return Math.min(5, Math.max(1, baseScale * qualityFactor));
}

function cleanupClonedScene(clonedDocument: Document) {
  clonedDocument.querySelectorAll(".selected").forEach((node) => {
    node.classList.remove("selected");
  });

  clonedDocument.querySelectorAll(".crop-mode").forEach((node) => {
    node.classList.remove("crop-mode");
  });

  clonedDocument.querySelectorAll(EXPORT_IGNORED_SELECTORS).forEach((node) => {
    node.remove();
  });
}

function triggerDownload(blob: Blob, fileName: string) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
}

async function captureCurrentCanvas(page: PocketPage, quality: number) {
  const sceneElement = document.querySelector<HTMLElement>(".canvas-output-space");
  const canvasElement = sceneElement?.querySelector<HTMLElement>(".canvas-layer-base");

  if (!sceneElement || !canvasElement) {
    throw new Error("Pocket couldn’t find the current slide canvas to export.");
  }

  if ("fonts" in document) {
    await document.fonts.ready;
  }

  const sceneRect = sceneElement.getBoundingClientRect();
  const canvasRect = canvasElement.getBoundingClientRect();

  const x = canvasRect.left - sceneRect.left;
  const y = canvasRect.top - sceneRect.top;
  const width = canvasRect.width;
  const height = canvasRect.height;

  if (width <= 0 || height <= 0) {
    throw new Error("The current slide canvas has no exportable size yet.");
  }

  const { default: html2canvas } = await import("html2canvas");
  const canvasBackground = canvasExportBackgroundForPage(page);

  const capturedCanvas = await html2canvas(sceneElement, {
    backgroundColor: null,
    useCORS: true,
    logging: false,
    scale: scaleForQuality(page, width, height, quality),
    x,
    y,
    width,
    height,
    ignoreElements: (element) =>
      element instanceof HTMLElement &&
      (element.dataset.exportIgnore === "true" || element.matches(EXPORT_IGNORED_SELECTORS)),
    onclone: (clonedDocument) => {
      cleanupClonedScene(clonedDocument);
    }
  });

  const flattenedCanvas = document.createElement("canvas");
  flattenedCanvas.width = capturedCanvas.width;
  flattenedCanvas.height = capturedCanvas.height;

  const flattenedContext = flattenedCanvas.getContext("2d");

  if (!flattenedContext) {
    throw new Error("Pocket couldn’t prepare the export surface.");
  }

  flattenedContext.fillStyle = canvasBackground;
  flattenedContext.fillRect(0, 0, flattenedCanvas.width, flattenedCanvas.height);
  flattenedContext.drawImage(capturedCanvas, 0, 0);

  return flattenedCanvas;
}

export async function exportCurrentPage(
  page: PocketPage,
  format: ExportFormat,
  quality: number
) {
  if (format === "MP4") {
    throw new Error("MP4 export is next up. PNG and PDF are ready right now.");
  }

  const canvas = await captureCurrentCanvas(page, quality);
  const fileStem = sanitizeFileStem(page.name);

  if (format === "PNG") {
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/png");
    });

    if (!blob) {
      throw new Error("Pocket couldn’t build the PNG export.");
    }

    triggerDownload(blob, `${fileStem}.png`);

    return {
      fileName: `${fileStem}.png`,
      pixelWidth: canvas.width,
      pixelHeight: canvas.height
    };
  }

  const { jsPDF } = await import("jspdf");
  const dataUrl = canvas.toDataURL("image/png");
  const pdf = new jsPDF({
    orientation: canvas.width >= canvas.height ? "landscape" : "portrait",
    unit: "px",
    format: [canvas.width, canvas.height],
    compress: true
  });

  pdf.addImage(dataUrl, "PNG", 0, 0, canvas.width, canvas.height);
  pdf.save(`${fileStem}.pdf`);

  return {
    fileName: `${fileStem}.pdf`,
    pixelWidth: canvas.width,
    pixelHeight: canvas.height
  };
}
