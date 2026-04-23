import { type AspectRatio, type Layer, type PocketPage } from "@/lib/mockData";

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ExportSummary {
  aspect: AspectRatio;
  pixelWidth: number;
  pixelHeight: number;
  visibleLayerCount: number;
  onCanvasLayerCount: number;
  overflowOnlyLayerCount: number;
  clippedLayerCount: number;
}

function basePixelSizeFor(aspect: AspectRatio) {
  if (aspect === "4:3") return { width: 1200, height: 900 };
  if (aspect === "1:1") return { width: 1080, height: 1080 };
  return { width: 1600, height: 900 };
}

function rectForLayer(layer: Layer): Rect {
  return {
    x: layer.x,
    y: layer.y,
    width: layer.width,
    height: layer.height
  };
}

function intersectsRect(a: Rect, b: Rect) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function exceedsRect(a: Rect, b: Rect) {
  return (
    a.x < b.x ||
    a.y < b.y ||
    a.x + a.width > b.x + b.width ||
    a.y + a.height > b.y + b.height
  );
}

export function canvasBoundsForExport(page: PocketPage): Rect {
  const canvasLayer = page.layers.find((layer) => layer.kind === "canvas");
  return canvasLayer ? rectForLayer(canvasLayer) : { x: 0, y: 0, width: 100, height: 100 };
}

export function renderableLayersForExport(page: PocketPage) {
  return page.layers
    .filter((layer) => layer.kind !== "canvas" && layer.visible)
    .sort((a, b) => a.zIndex - b.zIndex);
}

export function buildExportSummary(page: PocketPage): ExportSummary {
  const canvasBounds = canvasBoundsForExport(page);
  const visibleLayers = renderableLayersForExport(page);
  const onCanvasLayers = visibleLayers.filter((layer) =>
    intersectsRect(rectForLayer(layer), canvasBounds)
  );
  const clippedLayers = onCanvasLayers.filter((layer) =>
    exceedsRect(rectForLayer(layer), canvasBounds)
  );
  const { width, height } = basePixelSizeFor(page.aspect);

  return {
    aspect: page.aspect,
    pixelWidth: width,
    pixelHeight: height,
    visibleLayerCount: visibleLayers.length,
    onCanvasLayerCount: onCanvasLayers.length,
    overflowOnlyLayerCount: visibleLayers.length - onCanvasLayers.length,
    clippedLayerCount: clippedLayers.length
  };
}
