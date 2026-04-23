import { cssFontFamilyValue } from "@/lib/fontLibrary";
import { type Layer, type LayerKind, type PocketPage, type ShapeType } from "@/lib/mockData";
import { useEffect, useRef, useState } from "react";
import type {
  ChangeEvent as ReactChangeEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent
} from "react";

interface CanvasStageProps {
  page: PocketPage;
  selectedLayerId: string;
  selectedLayerIds: string[];
  onSelectLayer: (
    layerId: string,
    options?: { additive?: boolean; preserveSelection?: boolean }
  ) => void;
  onSelectLayers: (layerIds: string[], options?: { additive?: boolean }) => void;
  onAddLayer: (kind: LayerKind, options?: { shapeType?: ShapeType }) => void;
  onImportImage: (file: File) => void;
  onReplaceImage: (layerId: string, file: File) => void;
  onUpdateLayerContent: (content: string, layerId: string) => void;
  onUpdateLayerStyle: (
    updates: Partial<Pick<Layer, "imageFit" | "imagePositionX" | "imagePositionY">>,
    layerId: string
  ) => void;
  onUpdateLayerTransform: (
    updates: Partial<Pick<Layer, "x" | "y" | "width" | "height" | "rotation">>,
    layerId: string,
    options?: { history?: "push" | "coalesce"; historyKey?: string }
  ) => void;
  onUpdateMultipleLayerTransforms: (
    updates: Array<{
      layerId: string;
      values: Partial<Pick<Layer, "x" | "y" | "width" | "height" | "rotation">>;
    }>,
    options?: { history?: "push" | "coalesce"; historyKey?: string }
  ) => void;
}

function layerFill(layer: { kind: string; fill?: string }) {
  if (layer.kind === "canvas") return layer.fill ?? "#ffffff";
  if (layer.kind === "text") return "transparent";
  return layer.fill ?? "#0f172a";
}

function withAlpha(color: string | undefined, opacity: number) {
  if (!color || color === "transparent") return "transparent";
  const match = color.match(/^#([0-9a-f]{6})$/i);
  if (!match) return color;
  const value = match[1];
  const red = Number.parseInt(value.slice(0, 2), 16);
  const green = Number.parseInt(value.slice(2, 4), 16);
  const blue = Number.parseInt(value.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${Math.min(1, Math.max(0, opacity / 100))})`;
}

interface Point {
  x: number;
  y: number;
}

function roundedPolygonPath(points: Point[], radius: number) {
  if (points.length < 3 || radius <= 0) {
    const [first, ...rest] = points;
    return `M ${first.x} ${first.y}${rest.map((point) => ` L ${point.x} ${point.y}`).join("")} Z`;
  }

  const tangents = points.map((point, index) => {
    const prev = points[(index - 1 + points.length) % points.length];
    const next = points[(index + 1) % points.length];
    const toPrev = { x: prev.x - point.x, y: prev.y - point.y };
    const toNext = { x: next.x - point.x, y: next.y - point.y };
    const prevLength = Math.hypot(toPrev.x, toPrev.y) || 1;
    const nextLength = Math.hypot(toNext.x, toNext.y) || 1;
    const prevUnit = { x: toPrev.x / prevLength, y: toPrev.y / prevLength };
    const nextUnit = { x: toNext.x / nextLength, y: toNext.y / nextLength };
    const dot = Math.max(-1, Math.min(1, prevUnit.x * nextUnit.x + prevUnit.y * nextUnit.y));
    const angle = Math.acos(dot);
    const tangentDistance = Math.min(
      radius / Math.tan(angle / 2 || Math.PI / 4),
      prevLength / 2,
      nextLength / 2
    );

    return {
      incoming: {
        x: point.x + prevUnit.x * tangentDistance,
        y: point.y + prevUnit.y * tangentDistance
      },
      outgoing: {
        x: point.x + nextUnit.x * tangentDistance,
        y: point.y + nextUnit.y * tangentDistance
      },
      corner: point
    };
  });

  const first = tangents[0];
  const commands = [`M ${first.outgoing.x} ${first.outgoing.y}`];

  for (let index = 1; index < tangents.length; index++) {
    const tangent = tangents[index];
    commands.push(`L ${tangent.incoming.x} ${tangent.incoming.y}`);
    commands.push(`Q ${tangent.corner.x} ${tangent.corner.y} ${tangent.outgoing.x} ${tangent.outgoing.y}`);
  }

  commands.push(`L ${first.incoming.x} ${first.incoming.y}`);
  commands.push(`Q ${first.corner.x} ${first.corner.y} ${first.outgoing.x} ${first.outgoing.y}`);
  commands.push("Z");
  return commands.join(" ");
}

function clampPoint(point: Point, min: number, max: number) {
  return {
    x: Math.min(max, Math.max(min, point.x)),
    y: Math.min(max, Math.max(min, point.y))
  };
}

function distortPoints(points: Point[], amount: number) {
  if (amount <= 0) return points;

  const normalizedAmount = Math.min(1, Math.max(0, amount / 28));
  const distortionBoost =
    0.7 + normalizedAmount * 1.4 + normalizedAmount * normalizedAmount * 3.3;

  return points.map((point, index) => {
    const angle = Math.atan2(point.y - 50, point.x - 50);
    const intensity = amount * distortionBoost;
    const radialShift = intensity * (index % 2 === 0 ? 1.28 : -0.96);
    const tangentialShift =
      intensity * (((index % 3) - 1) * 1.08 + Math.sin(index * 1.9 + normalizedAmount * 4.2) * 0.32);
    const swirl = normalizedAmount * normalizedAmount * 0.34 * (index % 2 === 0 ? 1 : -1);

    return clampPoint(
      {
        x:
          point.x +
          Math.cos(angle + swirl) * radialShift -
          Math.sin(angle + swirl) * tangentialShift,
        y:
          point.y +
          Math.sin(angle + swirl) * radialShift +
          Math.cos(angle + swirl) * tangentialShift
      },
      -18,
      118
    );
  });
}

function textDistortionFilterId(layerId: string) {
  return `text-distort-${layerId.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
}

function noiseFilterId(layerId: string) {
  return `layer-noise-${layerId.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
}

function distortionSeed(layerId: string) {
  return layerId.split("").reduce((total, character) => total + character.charCodeAt(0), 0) % 97;
}

interface ImageSurfaceProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  pixelate: number;
  fitMode: "fit" | "fill" | "stretch";
  positionX: number;
  positionY: number;
  filter?: string;
}

function ImageSurface({
  src,
  alt,
  width,
  height,
  pixelate,
  fitMode,
  positionX,
  positionY,
  filter
}: ImageSurfaceProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [surfaceSize, setSurfaceSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const node = hostRef.current;
    if (!node) return;

    const updateSize = () => {
      setSurfaceSize({
        width: node.clientWidth,
        height: node.clientHeight
      });
    };

    updateSize();

    const observer = new ResizeObserver(updateSize);
    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (pixelate <= 0) return;

    const canvas = canvasRef.current;
    if (!canvas || surfaceSize.width <= 0 || surfaceSize.height <= 0) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    let cancelled = false;
    const image = new window.Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      if (cancelled) return;

      const devicePixelRatio = window.devicePixelRatio || 1;
      const renderWidth = Math.max(1, Math.round(surfaceSize.width * devicePixelRatio));
      const renderHeight = Math.max(1, Math.round(surfaceSize.height * devicePixelRatio));
      canvas.width = renderWidth;
      canvas.height = renderHeight;

      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, renderWidth, renderHeight);

      const scale =
        fitMode === "stretch"
          ? 1
          : fitMode === "fill"
            ? Math.max(renderWidth / image.naturalWidth, renderHeight / image.naturalHeight)
            : Math.min(renderWidth / image.naturalWidth, renderHeight / image.naturalHeight);
      const drawWidth =
        fitMode === "stretch" ? renderWidth : Math.max(1, image.naturalWidth * scale);
      const drawHeight =
        fitMode === "stretch" ? renderHeight : Math.max(1, image.naturalHeight * scale);
      const offsetX =
        fitMode === "stretch" ? 0 : (renderWidth - drawWidth) * (positionX / 100);
      const offsetY =
        fitMode === "stretch" ? 0 : (renderHeight - drawHeight) * (positionY / 100);
      const pixelBlock = Math.max(1, Math.round(1 + pixelate * 0.45));
      const reducedWidth = Math.max(1, Math.round(drawWidth / pixelBlock));
      const reducedHeight = Math.max(1, Math.round(drawHeight / pixelBlock));

      const offscreenCanvas = document.createElement("canvas");
      offscreenCanvas.width = reducedWidth;
      offscreenCanvas.height = reducedHeight;
      const offscreenContext = offscreenCanvas.getContext("2d");
      if (!offscreenContext) return;

      offscreenContext.imageSmoothingEnabled = true;
      offscreenContext.imageSmoothingQuality = "high";
      offscreenContext.drawImage(image, 0, 0, reducedWidth, reducedHeight);

      context.imageSmoothingEnabled = false;
      context.drawImage(offscreenCanvas, offsetX, offsetY, drawWidth, drawHeight);
    };
    image.src = src;

    return () => {
      cancelled = true;
    };
  }, [src, pixelate, fitMode, positionX, positionY, width, height, surfaceSize.width, surfaceSize.height]);

  return (
    <div ref={hostRef} style={{ width: "100%", height: "100%" }}>
      {pixelate > 0 ? (
        <canvas
          ref={canvasRef}
          aria-label={alt}
          style={{
            width: "100%",
            height: "100%",
            display: "block",
            pointerEvents: "none",
            userSelect: "none",
            filter
          }}
        />
      ) : (
        <img
          src={src}
          alt={alt}
          draggable={false}
          style={{
            width: "100%",
            height: "100%",
            display: "block",
            objectFit: fitMode === "fit" ? "contain" : fitMode === "fill" ? "cover" : "fill",
            objectPosition: `${positionX}% ${positionY}%`,
            imageRendering: "auto",
            pointerEvents: "none",
            userSelect: "none",
            filter
          }}
        />
      )}
    </div>
  );
}

interface DragState {
  layerId: string;
  pointerId: number | null;
  mode: "move" | "resize" | "rotate";
  handle?: ResizeHandle;
  startX: number;
  startY: number;
  layerX: number;
  layerY: number;
  layerWidth: number;
  layerHeight: number;
  layerRotation: number;
  sceneWidth: number;
  sceneHeight: number;
  centerX: number;
  centerY: number;
  startAngle: number;
  eventTarget: HTMLElement | null;
  historyKey: string;
  moveLayers: Array<{
    layerId: string;
    layerX: number;
    layerY: number;
    layerWidth: number;
    layerHeight: number;
    layerRotation: number;
  }>;
}

interface SmartGuide {
  axis: "x" | "y";
  position: number;
  start: number;
  end: number;
}

interface MarqueeSelection {
  pointerId: number;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  additive: boolean;
}

type ResizeHandle = "nw" | "ne" | "sw" | "se";

const resizeHandles: ResizeHandle[] = ["nw", "ne", "sw", "se"];
const DEFAULT_TEXT_FONT = 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const DEFAULT_TEXT_SIZE = 24;
const DEFAULT_TEXT_WEIGHT = 600;
const DEFAULT_TEXT_ALIGN = "center";
const DEFAULT_TEXT_LINE_HEIGHT = 1.2;
const DEFAULT_TEXT_LETTER_SPACING = 0;
const DEFAULT_TEXT_BACKGROUND_FILL = "transparent";
const DEFAULT_TEXT_BACKGROUND_OPACITY = 100;
const DEFAULT_TEXT_BACKGROUND_RADIUS = 16;
const DEFAULT_TEXT_OPACITY = 100;
const DEFAULT_TEXT_BORDER_COLOR = "#e2e8f0";
const DEFAULT_TEXT_BORDER_WIDTH = 0;
const DEFAULT_IMAGE_OPACITY = 100;
const DEFAULT_SHAPE_OPACITY = 100;
const DEFAULT_SHAPE_BORDER_COLOR = "#94a3b8";
const DEFAULT_SHAPE_BORDER_WIDTH = 0;
const DEFAULT_SHAPE_RADIUS = 16;
const DEFAULT_SHAPE_DISTORT = 0;
const DEFAULT_EFFECT_SHADOW_COLOR = "#0f172a";
const DEFAULT_EFFECT_SHADOW_OPACITY = 0;
const DEFAULT_EFFECT_SHADOW_X = 8;
const DEFAULT_EFFECT_SHADOW_Y = 10;
const DEFAULT_EFFECT_SHADOW_BLUR = 18;
const DEFAULT_EFFECT_GLOW_COLOR = "#60a5fa";
const DEFAULT_EFFECT_GLOW_OPACITY = 0;
const DEFAULT_EFFECT_GLOW_BLUR = 18;
const DEFAULT_EFFECT_BLUR = 0;
const DEFAULT_EFFECT_PIXELATE = 0;
const DEFAULT_EFFECT_NOISE = 0;
const OUTPUT_WORKSPACE_INSET = 10;
const OUTPUT_OVERFLOW_ALLOWANCE = 60;
const OUTPUT_MIN_VISIBLE = 4;
const SMART_GUIDE_THRESHOLD = 1.4;
const shapeOptions: Array<{ label: string; value: ShapeType }> = [
  { label: "Square", value: "square" },
  { label: "Triangle", value: "triangle" },
  { label: "Circle", value: "circle" },
  { label: "Octagon", value: "octagon" },
  { label: "Hexagon", value: "hexagon" }
];

function effectFilterForLayer(layer: Layer, options?: { includeTextDistort?: boolean }) {
  const filters: string[] = [];

  if (options?.includeTextDistort && (layer.distort ?? 0) > 0) {
    filters.push(`url(#${textDistortionFilterId(layer.id)})`);
  }

  const noiseAmount = Math.max(0, Math.min(layer.noise ?? DEFAULT_EFFECT_NOISE, 100));
  if (noiseAmount > 0) {
    filters.push(`url(#${noiseFilterId(layer.id)})`);
  }

  const shadowOpacity = Math.max(0, Math.min(layer.shadowOpacity ?? DEFAULT_EFFECT_SHADOW_OPACITY, 100));
  const shadowColor = withAlpha(layer.shadowColor ?? DEFAULT_EFFECT_SHADOW_COLOR, shadowOpacity);
  if (shadowOpacity > 0 && shadowColor !== "transparent") {
    filters.push(
      `drop-shadow(${layer.shadowX ?? DEFAULT_EFFECT_SHADOW_X}px ${layer.shadowY ?? DEFAULT_EFFECT_SHADOW_Y}px ${Math.max(0, layer.shadowBlur ?? DEFAULT_EFFECT_SHADOW_BLUR)}px ${shadowColor})`
    );
  }

  const glowOpacity = Math.max(0, Math.min(layer.glowOpacity ?? DEFAULT_EFFECT_GLOW_OPACITY, 100));
  const glowColor = withAlpha(layer.glowColor ?? DEFAULT_EFFECT_GLOW_COLOR, glowOpacity);
  if (glowOpacity > 0 && glowColor !== "transparent") {
    const glowBlur = Math.max(0, layer.glowBlur ?? DEFAULT_EFFECT_GLOW_BLUR);
    filters.push(`drop-shadow(0 0 ${glowBlur}px ${glowColor})`);
    filters.push(`drop-shadow(0 0 ${Math.max(0, glowBlur / 2)}px ${glowColor})`);
  }

  const blurAmount = Math.max(0, Math.min(layer.blur ?? DEFAULT_EFFECT_BLUR, 24));
  if (blurAmount > 0) {
    filters.push(`blur(${blurAmount}px)`);
  }

  return filters.length ? filters.join(" ") : undefined;
}

export function CanvasStage({
  page,
  selectedLayerId,
  selectedLayerIds,
  onSelectLayer,
  onSelectLayers,
  onAddLayer,
  onImportImage,
  onReplaceImage,
  onUpdateLayerContent,
  onUpdateLayerStyle,
  onUpdateLayerTransform,
  onUpdateMultipleLayerTransforms
}: CanvasStageProps) {
  const canvasLayer = page.layers.find((layer) => layer.kind === "canvas") ?? null;
  const orderedLayers = [...page.layers]
    .filter((layer) => layer.kind !== "canvas")
    .sort((a, b) => a.zIndex - b.zIndex);
  const pageFill = canvasLayer?.fill ?? page.background;
  const canvasWidthValue = Math.max(1, canvasLayer?.width ?? 100);
  const canvasHeightValue = Math.max(1, canvasLayer?.height ?? 100);
  const canvasLeftValue = Math.max(0, canvasLayer?.x ?? 0);
  const canvasTopValue = Math.max(0, canvasLayer?.y ?? 0);
  const workspaceInsetValue = OUTPUT_WORKSPACE_INSET;
  const canvasRightValue = workspaceInsetValue;
  const canvasBottomValue = workspaceInsetValue;
  const workspaceOutputWidth = 100 - workspaceInsetValue * 2;
  const workspaceOutputHeight = 100 - workspaceInsetValue * 2;
  const canvasWidth = `${canvasWidthValue}%`;
  const canvasHeight = `${canvasHeightValue}%`;
  const canvasX = `${canvasLeftValue}%`;
  const canvasY = `${canvasTopValue}%`;
  const sceneRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const replaceImageInputRef = useRef<HTMLInputElement>(null);
  const dragState = useRef<DragState | null>(null);
  const marqueeSelectionRef = useRef<MarqueeSelection | null>(null);
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [shapeMenuOpen, setShapeMenuOpen] = useState(false);
  const [smartGuides, setSmartGuides] = useState<SmartGuide[]>([]);
  const [marqueeSelection, setMarqueeSelection] = useState<MarqueeSelection | null>(null);
  const [replacementLayerId, setReplacementLayerId] = useState<string | null>(null);
  const [cropLayerId, setCropLayerId] = useState<string | null>(null);

  const selectionOptionsFor = (layerId: string, additive: boolean) =>
    additive
      ? { additive: true }
      : selectedLayerIds.includes(layerId) && selectedLayerIds.length > 1
        ? { preserveSelection: true }
        : undefined;

  const scenePercentPointFor = (clientX: number, clientY: number) => {
    const sceneRect = sceneRef.current?.getBoundingClientRect();
    if (!sceneRect || sceneRect.width <= 0 || sceneRect.height <= 0) return null;

    return {
      x: Math.min(100, Math.max(0, ((clientX - sceneRect.left) / sceneRect.width) * 100)),
      y: Math.min(100, Math.max(0, ((clientY - sceneRect.top) / sceneRect.height) * 100))
    };
  };

  const clearMarqueeSelection = () => {
    marqueeSelectionRef.current = null;
    setMarqueeSelection(null);
    window.removeEventListener("pointermove", handleMarqueePointerMove);
    window.removeEventListener("pointerup", handleMarqueePointerUp);
    window.removeEventListener("pointercancel", clearMarqueeSelection);
  };

  const commitMarqueeSelection = (selection: MarqueeSelection) => {
    const left = Math.min(selection.startX, selection.currentX);
    const right = Math.max(selection.startX, selection.currentX);
    const top = Math.min(selection.startY, selection.currentY);
    const bottom = Math.max(selection.startY, selection.currentY);
    const width = right - left;
    const height = bottom - top;

    if (width < 0.5 && height < 0.5) {
      const canvasLayer = page.layers.find((layer) => layer.kind === "canvas");
      if (canvasLayer) {
        onSelectLayer(canvasLayer.id);
      }
      return;
    }

    const selectedIds = [...page.layers]
      .filter((layer) => layer.kind !== "canvas" && layer.visible)
      .filter((layer) => {
        const layerRight = layer.x + layer.width;
        const layerBottom = layer.y + layer.height;
        return layer.x < right && layerRight > left && layer.y < bottom && layerBottom > top;
      })
      .map((layer) => layer.id);

    onSelectLayers(selectedIds, { additive: selection.additive });
  };

  const handleMarqueePointerMove = (event: PointerEvent) => {
    const selection = marqueeSelectionRef.current;
    if (!selection || selection.pointerId !== event.pointerId) return;

    const point = scenePercentPointFor(event.clientX, event.clientY);
    if (!point) return;

    const nextSelection = {
      ...selection,
      currentX: point.x,
      currentY: point.y
    };
    marqueeSelectionRef.current = nextSelection;
    setMarqueeSelection(nextSelection);
  };

  const handleMarqueePointerUp = (event: PointerEvent) => {
    const selection = marqueeSelectionRef.current;
    if (!selection || selection.pointerId !== event.pointerId) return;
    commitMarqueeSelection(selection);
    clearMarqueeSelection();
  };

  const beginMarqueeSelection = (
    event: ReactPointerEvent<HTMLDivElement>,
    additive: boolean
  ) => {
    if (dragState.current) return;

    const point = scenePercentPointFor(event.clientX, event.clientY);
    if (!point) return;

    event.preventDefault();

    const nextSelection = {
      pointerId: event.pointerId,
      startX: point.x,
      startY: point.y,
      currentX: point.x,
      currentY: point.y,
      additive
    };

    marqueeSelectionRef.current = nextSelection;
    setMarqueeSelection(nextSelection);
    window.addEventListener("pointermove", handleMarqueePointerMove);
    window.addEventListener("pointerup", handleMarqueePointerUp);
    window.addEventListener("pointercancel", clearMarqueeSelection);
  };

  const handleWorkspacePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const target = event.target as Element | null;
    if (!target) return;

    const layerElement = target.closest(".canvas-layer");
    if (layerElement && !layerElement.classList.contains("canvas-layer-base")) {
      return;
    }

    beginMarqueeSelection(event, event.shiftKey);
  };

  useEffect(() => {
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", clearDrag);
      window.removeEventListener("mouseleave", clearDrag);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", clearDrag);
      window.removeEventListener("pointercancel", clearDrag);
      dragState.current = null;
      setSmartGuides([]);
      clearMarqueeSelection();
    };
  }, []);

  useEffect(() => {
    if (!editingLayerId) return;
    if (!page.layers.some((layer) => layer.id === editingLayerId && layer.kind === "text")) {
      setEditingLayerId(null);
      setEditingText("");
    }
  }, [editingLayerId, page.layers]);

  useEffect(() => {
    if (!editingLayerId) return;
    if (!selectedLayerId || selectedLayerId === editingLayerId) return;

    onUpdateLayerContent(editingText, editingLayerId);
    setEditingLayerId(null);
    setEditingText("");
  }, [editingLayerId, editingText, onUpdateLayerContent, selectedLayerId]);

  useEffect(() => {
    if (!cropLayerId) return;
    if (selectedLayerId !== cropLayerId) {
      setCropLayerId(null);
    }
  }, [cropLayerId, selectedLayerId]);

  const clampPercent = (value: number, min: number, max: number) => {
    return Math.min(max, Math.max(min, value));
  };

  const renderShapeSurface = (
    layer: Layer,
    borderColor: string,
    borderWidth: number
  ) => {
    if (layer.kind !== "shape") return null;

    const fill = layer.fill ?? "#1f2937";
    const stroke = borderColor === "transparent" ? "transparent" : borderColor;
    const radius = Math.max(0, Math.min(layer.cornerRadius ?? DEFAULT_SHAPE_RADIUS, 28));
    const distort = Math.max(0, Math.min(layer.distort ?? DEFAULT_SHAPE_DISTORT, 28));
    const commonShapeProps = {
      fill,
      stroke,
      strokeWidth: Math.max(0, borderWidth),
      vectorEffect: "non-scaling-stroke" as const
    };
    const shapePoints =
      layer.shapeType === "triangle"
        ? [
            { x: 50, y: 0 },
            { x: 0, y: 100 },
            { x: 100, y: 100 }
          ]
        : layer.shapeType === "octagon"
          ? [
              { x: 30, y: 0 },
              { x: 70, y: 0 },
              { x: 100, y: 30 },
              { x: 100, y: 70 },
              { x: 70, y: 100 },
              { x: 30, y: 100 },
              { x: 0, y: 70 },
              { x: 0, y: 30 }
            ]
          : layer.shapeType === "hexagon"
            ? [
                { x: 25, y: 0 },
                { x: 75, y: 0 },
                { x: 100, y: 50 },
                { x: 75, y: 100 },
                { x: 25, y: 100 },
                { x: 0, y: 50 }
              ]
            : layer.shapeType === "circle"
              ? Array.from({ length: 16 }, (_, index) => {
                  const angle = (Math.PI * 2 * index) / 16 - Math.PI / 2;
                  return {
                    x: 50 + Math.cos(angle) * 50,
                    y: 50 + Math.sin(angle) * 50
                  };
                })
              : [
                  { x: 0, y: 0 },
                  { x: 100, y: 0 },
                  { x: 100, y: 100 },
                  { x: 0, y: 100 }
                ];
    const renderedPoints = distortPoints(shapePoints, distort);
    const renderedRadius =
      layer.shapeType === "circle"
        ? 18
        : radius;
    const shouldRenderTrueCircle = layer.shapeType === "circle" && distort <= 0;

    return (
      <svg
        className="shape-surface"
        viewBox="-14 -14 128 128"
        preserveAspectRatio="none"
        aria-hidden
        style={{
          width: "100%",
          height: "100%",
          display: "block",
          pointerEvents: "none"
        }}
      >
        {shouldRenderTrueCircle ? (
          <ellipse cx="50" cy="50" rx="50" ry="50" {...commonShapeProps} />
        ) : (
          <path d={roundedPolygonPath(renderedPoints, renderedRadius)} {...commonShapeProps} />
        )}
      </svg>
    );
  };

  const startTextEdit = (layer: Layer) => {
    if (layer.kind !== "text") return;
    onSelectLayer(layer.id);
    setEditingLayerId(layer.id);
    setEditingText(layer.content ?? "");
  };

  const cancelTextEdit = () => {
    setEditingLayerId(null);
    setEditingText("");
  };

  const commitTextEdit = (layerId: string) => {
    onUpdateLayerContent(editingText, layerId);
    cancelTextEdit();
  };

  const handlePointerMove = (event: PointerEvent) => {
    const state = dragState.current;
    if (!state || state.pointerId !== event.pointerId) return;
    updateLayerFromDrag(event.clientX, event.clientY, state);
  };

  const clearDrag = () => {
    const pointerId = dragState.current?.pointerId;
    const target = dragState.current?.eventTarget;
    if (pointerId !== null && pointerId !== undefined && target) {
      target.releasePointerCapture?.(pointerId);
    }
    dragState.current = null;
    setSmartGuides([]);
    window.removeEventListener("mousemove", handleMouseMove);
    window.removeEventListener("mouseup", clearDrag);
    window.removeEventListener("pointermove", handlePointerMove);
    window.removeEventListener("pointerup", clearDrag);
    window.removeEventListener("mouseleave", clearDrag);
    window.removeEventListener("pointercancel", clearDrag);
  };

  const startDrag = (payload: {
    mode: DragState["mode"];
    handle?: ResizeHandle;
    pointerId: number | null;
    clientX: number;
    clientY: number;
    layer: Layer;
    eventTarget?: HTMLElement | null;
  }) => {
    if (dragState.current) return;
    const { mode, handle, pointerId, clientX, clientY, layer, eventTarget } = payload;

    const sceneRect = sceneRef.current?.getBoundingClientRect();
    if (!sceneRect) return;
    const layerCenterX = (layer.x + layer.width / 2) / 100 * sceneRect.width + sceneRect.left;
    const layerCenterY = (layer.y + layer.height / 2) / 100 * sceneRect.height + sceneRect.top;
    const moveLayers =
      (mode === "move" || mode === "rotate" || mode === "resize") &&
      selectedLayerIds.includes(layer.id)
        ? selectedLayerIds
            .map((layerId) => page.layers.find((candidate) => candidate.id === layerId))
            .filter(
              (candidate): candidate is Layer =>
                Boolean(candidate) && candidate.kind !== "canvas" && !candidate.locked
            )
            .map((candidate) => ({
              layerId: candidate.id,
              layerX: candidate.x,
              layerY: candidate.y,
              layerWidth: candidate.width,
              layerHeight: candidate.height,
              layerRotation: candidate.rotation
            }))
        : [];

    dragState.current = {
      layerId: layer.id,
      pointerId,
      mode,
      handle,
      startX: clientX,
      startY: clientY,
      layerX: layer.x,
      layerY: layer.y,
      layerWidth: layer.width,
      layerHeight: layer.height,
      layerRotation: layer.rotation,
      sceneWidth: sceneRect.width,
      sceneHeight: sceneRect.height,
      centerX: layerCenterX,
      centerY: layerCenterY,
      startAngle: Math.atan2(clientY - layerCenterY, clientX - layerCenterX) * 180 / Math.PI,
      eventTarget: eventTarget ?? null,
      historyKey: crypto.randomUUID(),
      moveLayers: moveLayers.length > 1
        ? moveLayers
        : [
            {
              layerId: layer.id,
              layerX: layer.x,
              layerY: layer.y,
              layerWidth: layer.width,
              layerHeight: layer.height,
              layerRotation: layer.rotation
            }
          ]
    };

    if (eventTarget && pointerId !== null && pointerId !== undefined) {
      eventTarget.setPointerCapture?.(pointerId);
    }

    if (pointerId !== null && pointerId !== undefined) {
      window.addEventListener("pointermove", handlePointerMove);
      window.addEventListener("pointerup", clearDrag);
      window.addEventListener("pointercancel", clearDrag);
    } else {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", clearDrag);
      window.addEventListener("mouseleave", clearDrag);
    }
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>, layer: Layer) => {
    if (dragState.current) return;
    onSelectLayer(layer.id, selectionOptionsFor(layer.id, event.shiftKey));
    if (event.shiftKey) return;
    if (
      editingLayerId === layer.id ||
      (event.target instanceof Element && event.target.closest(".layer-text-editor"))
    ) {
      return;
    }

    if (layer.locked) return;

    event.preventDefault();
    startDrag({
      mode: "move",
      pointerId: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      layer,
      eventTarget: event.currentTarget
    });
  };

  const handleMouseDown = (event: ReactMouseEvent<HTMLDivElement>, layer: Layer) => {
    if (typeof window !== "undefined" && "PointerEvent" in window) return;
    if (dragState.current) return;
    onSelectLayer(layer.id, selectionOptionsFor(layer.id, event.shiftKey));
    if (event.shiftKey) return;
    if (
      editingLayerId === layer.id ||
      (event.target instanceof Element && event.target.closest(".layer-text-editor"))
    ) {
      return;
    }
    if (layer.locked) return;

    if (event.buttons !== 1) return;
    event.preventDefault();
    startDrag({
      mode: "move",
      pointerId: null,
      clientX: event.clientX,
      clientY: event.clientY,
      layer
    });
  };

  const handleMouseMove = (event: MouseEvent) => {
    const state = dragState.current;
    if (!state || state.pointerId !== null) return;
    updateLayerFromDrag(event.clientX, event.clientY, state);
  };

  const updateLayerFromDrag = (clientX: number, clientY: number, state: DragState) => {
    if (!state.sceneWidth || !state.sceneHeight) return;

    const deltaX = (clientX - state.startX) / state.sceneWidth * 100;
    const deltaY = (clientY - state.startY) / state.sceneHeight * 100;
    const minVisible = OUTPUT_MIN_VISIBLE;
    const overflowAllowance = OUTPUT_OVERFLOW_ALLOWANCE;

    if (state.mode === "rotate") {
      setSmartGuides([]);
      const nextAngle = Math.atan2(clientY - state.centerY, clientX - state.centerX) * 180 / Math.PI;
      const deltaRotation = nextAngle - state.startAngle;

      if (state.moveLayers.length > 1) {
        const selectionLeft = Math.min(...state.moveLayers.map((layer) => layer.layerX));
        const selectionTop = Math.min(...state.moveLayers.map((layer) => layer.layerY));
        const selectionRight = Math.max(
          ...state.moveLayers.map((layer) => layer.layerX + layer.layerWidth)
        );
        const selectionBottom = Math.max(
          ...state.moveLayers.map((layer) => layer.layerY + layer.layerHeight)
        );
        const pivotX = (selectionLeft + selectionRight) / 2;
        const pivotY = (selectionTop + selectionBottom) / 2;
        const radians = (deltaRotation * Math.PI) / 180;
        const cos = Math.cos(radians);
        const sin = Math.sin(radians);

        onUpdateMultipleLayerTransforms(
          state.moveLayers.map((layer) => {
            const centerX = layer.layerX + layer.layerWidth / 2;
            const centerY = layer.layerY + layer.layerHeight / 2;
            const relativeX = centerX - pivotX;
            const relativeY = centerY - pivotY;
            const rotatedCenterX = pivotX + relativeX * cos - relativeY * sin;
            const rotatedCenterY = pivotY + relativeX * sin + relativeY * cos;

            return {
              layerId: layer.layerId,
              values: {
                x: clampPercent(
                  rotatedCenterX - layer.layerWidth / 2,
                  -layer.layerWidth + minVisible,
                  100 - minVisible
                ),
                y: clampPercent(
                  rotatedCenterY - layer.layerHeight / 2,
                  -layer.layerHeight + minVisible,
                  100 - minVisible
                ),
                rotation: Math.round(layer.layerRotation + deltaRotation)
              }
            };
          }),
          { history: "coalesce", historyKey: state.historyKey }
        );
        return;
      }

      const rotation = Math.round(state.layerRotation + deltaRotation);
      onUpdateLayerTransform({ rotation }, state.layerId, {
        history: "coalesce",
        historyKey: state.historyKey
      });
      return;
    }

    if (state.mode === "resize" && state.handle) {
      setSmartGuides([]);
      const minSize = 4;
      const resizingLayers = state.moveLayers;
      const isGroupResize = resizingLayers.length > 1;

      if (isGroupResize) {
        const initialLeft = Math.min(...resizingLayers.map((layer) => layer.layerX));
        const initialTop = Math.min(...resizingLayers.map((layer) => layer.layerY));
        const initialRight = Math.max(
          ...resizingLayers.map((layer) => layer.layerX + layer.layerWidth)
        );
        const initialBottom = Math.max(
          ...resizingLayers.map((layer) => layer.layerY + layer.layerHeight)
        );

        let nextLeft = initialLeft;
        let nextTop = initialTop;
        let nextRight = initialRight;
        let nextBottom = initialBottom;

        if (state.handle.includes("e")) {
          nextRight = clampPercent(
            initialRight + deltaX,
            initialLeft + minSize,
            100 - minVisible + overflowAllowance
          );
        }

        if (state.handle.includes("s")) {
          nextBottom = clampPercent(
            initialBottom + deltaY,
            initialTop + minSize,
            100 - minVisible + overflowAllowance
          );
        }

        if (state.handle.includes("w")) {
          nextLeft = clampPercent(
            initialLeft + deltaX,
            -overflowAllowance,
            initialRight - minSize
          );
        }

        if (state.handle.includes("n")) {
          nextTop = clampPercent(
            initialTop + deltaY,
            -overflowAllowance,
            initialBottom - minSize
          );
        }

        const initialWidth = Math.max(minSize, initialRight - initialLeft);
        const initialHeight = Math.max(minSize, initialBottom - initialTop);
        const nextWidth = Math.max(minSize, nextRight - nextLeft);
        const nextHeight = Math.max(minSize, nextBottom - nextTop);
        const scaleX = nextWidth / initialWidth;
        const scaleY = nextHeight / initialHeight;

        onUpdateMultipleLayerTransforms(
          resizingLayers.map((layer) => ({
            layerId: layer.layerId,
            values: {
              x: Number((nextLeft + (layer.layerX - initialLeft) * scaleX).toFixed(2)),
              y: Number((nextTop + (layer.layerY - initialTop) * scaleY).toFixed(2)),
              width: Number((layer.layerWidth * scaleX).toFixed(2)),
              height: Number((layer.layerHeight * scaleY).toFixed(2))
            }
          })),
          { history: "coalesce", historyKey: state.historyKey }
        );
        return;
      }

      const resizingLayer = page.layers.find((candidate) => candidate.id === state.layerId);
      const isImageResize = resizingLayer?.kind === "image";
      const isCropResize = isImageResize && cropLayerId === state.layerId;
      let nextX = state.layerX;
      let nextY = state.layerY;
      let nextWidth = state.layerWidth;
      let nextHeight = state.layerHeight;

      if (state.handle.includes("e")) {
        nextWidth = clampPercent(
          state.layerWidth + deltaX,
          minSize,
          100 - minVisible - state.layerX + overflowAllowance
        );
      }

      if (state.handle.includes("s")) {
        nextHeight = clampPercent(
          state.layerHeight + deltaY,
          minSize,
          100 - minVisible - state.layerY + overflowAllowance
        );
      }

      if (state.handle.includes("w")) {
        const maxDelta = state.layerWidth - minSize;
        const safeDelta = clampPercent(
          deltaX,
          -overflowAllowance - state.layerX,
          maxDelta
        );
        nextX = state.layerX + safeDelta;
        nextWidth = state.layerWidth - safeDelta;
      }

      if (state.handle.includes("n")) {
        const maxDelta = state.layerHeight - minSize;
        const safeDelta = clampPercent(
          deltaY,
          -overflowAllowance - state.layerY,
          maxDelta
        );
        nextY = state.layerY + safeDelta;
        nextHeight = state.layerHeight - safeDelta;
      }

      if (isImageResize && !isCropResize) {
        const widthRatio = nextWidth / Math.max(state.layerWidth, 0.001);
        const heightRatio = nextHeight / Math.max(state.layerHeight, 0.001);
        const dominantScale =
          Math.abs(widthRatio - 1) >= Math.abs(heightRatio - 1) ? widthRatio : heightRatio;
        const safeScale = Math.max(
          dominantScale,
          minSize / Math.max(state.layerWidth, 0.001),
          minSize / Math.max(state.layerHeight, 0.001)
        );

        nextWidth = state.layerWidth * safeScale;
        nextHeight = state.layerHeight * safeScale;

        if (state.handle.includes("w")) {
          nextX = state.layerX + (state.layerWidth - nextWidth);
        }

        if (state.handle.includes("n")) {
          nextY = state.layerY + (state.layerHeight - nextHeight);
        }

        nextX = clampPercent(nextX, -overflowAllowance, 100 - minVisible);
        nextY = clampPercent(nextY, -overflowAllowance, 100 - minVisible);
        nextWidth = clampPercent(
          nextWidth,
          minSize,
          100 - minVisible - nextX + overflowAllowance
        );
        nextHeight = clampPercent(
          nextHeight,
          minSize,
          100 - minVisible - nextY + overflowAllowance
        );

        if (state.handle.includes("w")) {
          nextX = state.layerX + (state.layerWidth - nextWidth);
        }

        if (state.handle.includes("n")) {
          nextY = state.layerY + (state.layerHeight - nextHeight);
        }
      }

      onUpdateLayerTransform(
        {
          x: nextX,
          y: nextY,
          width: nextWidth,
          height: nextHeight
        },
        state.layerId,
        { history: "coalesce", historyKey: state.historyKey }
      );
      return;
    }

    const movingLayers = state.moveLayers;
    const selectionLeft = Math.min(...movingLayers.map((layer) => layer.layerX));
    const selectionTop = Math.min(...movingLayers.map((layer) => layer.layerY));
    const selectionRight = Math.max(
      ...movingLayers.map((layer) => layer.layerX + layer.layerWidth)
    );
    const selectionBottom = Math.max(
      ...movingLayers.map((layer) => layer.layerY + layer.layerHeight)
    );
    const selectionWidth = selectionRight - selectionLeft;
    const selectionHeight = selectionBottom - selectionTop;

    const proposedLeft = selectionLeft + deltaX;
    const proposedTop = selectionTop + deltaY;
    const proposedRight = proposedLeft + selectionWidth;
    const proposedBottom = proposedTop + selectionHeight;
    const proposedCenterX = proposedLeft + selectionWidth / 2;
    const proposedCenterY = proposedTop + selectionHeight / 2;

    const verticalCandidates: Array<{ anchor: number; start: number; end: number }> = [
      {
        anchor: canvasLeftValue,
        start: canvasTopValue,
        end: canvasTopValue + canvasHeightValue
      },
      {
        anchor: canvasLeftValue + canvasWidthValue / 2,
        start: canvasTopValue,
        end: canvasTopValue + canvasHeightValue
      },
      {
        anchor: canvasLeftValue + canvasWidthValue,
        start: canvasTopValue,
        end: canvasTopValue + canvasHeightValue
      }
    ];
    const horizontalCandidates: Array<{ anchor: number; start: number; end: number }> = [
      {
        anchor: canvasTopValue,
        start: canvasLeftValue,
        end: canvasLeftValue + canvasWidthValue
      },
      {
        anchor: canvasTopValue + canvasHeightValue / 2,
        start: canvasLeftValue,
        end: canvasLeftValue + canvasWidthValue
      },
      {
        anchor: canvasTopValue + canvasHeightValue,
        start: canvasLeftValue,
        end: canvasLeftValue + canvasWidthValue
      }
    ];

    page.layers
      .filter(
        (layer) =>
          layer.kind !== "canvas" &&
          layer.visible &&
          !movingLayers.some((movingLayer) => movingLayer.layerId === layer.id)
      )
      .forEach((layer) => {
        verticalCandidates.push(
          { anchor: layer.x, start: layer.y, end: layer.y + layer.height },
          {
            anchor: layer.x + layer.width / 2,
            start: layer.y,
            end: layer.y + layer.height
          },
          {
            anchor: layer.x + layer.width,
            start: layer.y,
            end: layer.y + layer.height
          }
        );
        horizontalCandidates.push(
          { anchor: layer.y, start: layer.x, end: layer.x + layer.width },
          {
            anchor: layer.y + layer.height / 2,
            start: layer.x,
            end: layer.x + layer.width
          },
          {
            anchor: layer.y + layer.height,
            start: layer.x,
            end: layer.x + layer.width
          }
        );
      });

    let snappedDeltaX = deltaX;
    let snappedDeltaY = deltaY;
    const nextGuides: SmartGuide[] = [];

    const verticalAnchorChecks = [
      { position: proposedLeft },
      { position: proposedCenterX },
      { position: proposedRight }
    ];
    let bestVerticalMatch:
      | { candidate: { anchor: number; start: number; end: number }; adjustment: number; distance: number }
      | undefined;

    for (const candidate of verticalCandidates) {
      for (const anchorCheck of verticalAnchorChecks) {
        const distance = Math.abs(anchorCheck.position - candidate.anchor);
        if (
          distance <= SMART_GUIDE_THRESHOLD &&
          (!bestVerticalMatch || distance < bestVerticalMatch.distance)
        ) {
          bestVerticalMatch = {
            candidate,
            adjustment: candidate.anchor - anchorCheck.position,
            distance
          };
        }
      }
    }

    if (bestVerticalMatch) {
      snappedDeltaX += bestVerticalMatch.adjustment;
      const snappedTop = selectionTop + snappedDeltaY;
      const snappedBottom = selectionBottom + snappedDeltaY;
      nextGuides.push({
        axis: "x",
        position: bestVerticalMatch.candidate.anchor,
        start: Math.min(snappedTop, bestVerticalMatch.candidate.start),
        end: Math.max(snappedBottom, bestVerticalMatch.candidate.end)
      });
    }

    const horizontalAnchorChecks = [
      { position: proposedTop },
      { position: proposedCenterY },
      { position: proposedBottom }
    ];
    let bestHorizontalMatch:
      | { candidate: { anchor: number; start: number; end: number }; adjustment: number; distance: number }
      | undefined;

    for (const candidate of horizontalCandidates) {
      for (const anchorCheck of horizontalAnchorChecks) {
        const distance = Math.abs(anchorCheck.position - candidate.anchor);
        if (
          distance <= SMART_GUIDE_THRESHOLD &&
          (!bestHorizontalMatch || distance < bestHorizontalMatch.distance)
        ) {
          bestHorizontalMatch = {
            candidate,
            adjustment: candidate.anchor - anchorCheck.position,
            distance
          };
        }
      }
    }

    if (bestHorizontalMatch) {
      snappedDeltaY += bestHorizontalMatch.adjustment;
      const snappedLeft = selectionLeft + snappedDeltaX;
      const snappedRight = selectionRight + snappedDeltaX;
      nextGuides.push({
        axis: "y",
        position: bestHorizontalMatch.candidate.anchor,
        start: Math.min(snappedLeft, bestHorizontalMatch.candidate.start),
        end: Math.max(snappedRight, bestHorizontalMatch.candidate.end)
      });
    }

    setSmartGuides(nextGuides);

    if (state.moveLayers.length > 1) {
      onUpdateMultipleLayerTransforms(
        state.moveLayers.map((layer) => ({
          layerId: layer.layerId,
          values: {
            x: clampPercent(
              layer.layerX + snappedDeltaX,
              -layer.layerWidth + minVisible,
              100 - minVisible
            ),
            y: clampPercent(
              layer.layerY + snappedDeltaY,
              -layer.layerHeight + minVisible,
              100 - minVisible
            )
          }
        })),
        { history: "coalesce", historyKey: state.historyKey }
      );
      return;
    }

    const nextX = clampPercent(
      state.layerX + snappedDeltaX,
      -state.layerWidth + minVisible,
      100 - minVisible
    );
    const nextY = clampPercent(
      state.layerY + snappedDeltaY,
      -state.layerHeight + minVisible,
      100 - minVisible
    );

    onUpdateLayerTransform(
      { x: nextX, y: nextY },
      state.layerId,
      { history: "coalesce", historyKey: state.historyKey }
    );
  };

  const startHandleDrag = (
    event: ReactPointerEvent<HTMLSpanElement> | ReactMouseEvent<HTMLSpanElement>,
    layer: Layer,
    mode: DragState["mode"],
    handle?: ResizeHandle
  ) => {
    event.preventDefault();
    event.stopPropagation();

    if (layer.locked) return;

    onSelectLayer(layer.id);
    startDrag({
      mode,
      handle,
      pointerId: "pointerId" in event ? event.pointerId : null,
      clientX: event.clientX,
      clientY: event.clientY,
      layer,
      eventTarget: event.currentTarget
    });
  };

  const handleImportImage = (event: ReactChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImportImage(file);
    }
    event.target.value = "";
  };

  const handleReplaceImageRequest = (layerId: string) => {
    setReplacementLayerId(layerId);
    replaceImageInputRef.current?.click();
  };

  const handleReplaceImage = (event: ReactChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && replacementLayerId) {
      onReplaceImage(replacementLayerId, file);
    }
    event.target.value = "";
    setReplacementLayerId(null);
  };

  return (
    <main className="canvas-shell">
      <div className="canvas-stage-header" aria-label="Current page">
        <span>{page.name}</span>
      </div>
      {orderedLayers.some(
        (layer) => (layer.kind === "text" && (layer.distort ?? 0) > 0) || (layer.noise ?? 0) > 0
      ) ? (
        <svg
          aria-hidden
          focusable="false"
          width="0"
          height="0"
          style={{ position: "absolute", width: 0, height: 0, pointerEvents: "none" }}
        >
          <defs>
            {orderedLayers.map((layer) => {
              const definitions: JSX.Element[] = [];
              const textDistort =
                layer.kind === "text" ? Math.max(0, Math.min(layer.distort ?? 0, 28)) : 0;
              const noiseAmount = Math.max(0, Math.min(layer.noise ?? 0, 100));

              if (textDistort > 0) {
                const normalized = textDistort / 28;
                const baseFrequencyX = 0.006 + normalized * 0.014;
                const baseFrequencyY = 0.018 + normalized * 0.032;
                const displacementScale =
                  1.5 + textDistort * 1.25 + normalized * normalized * 16;

                definitions.push(
                  <filter
                    key={`${layer.id}-distort`}
                    id={textDistortionFilterId(layer.id)}
                    x="-20%"
                    y="-30%"
                    width="140%"
                    height="170%"
                  >
                    <feTurbulence
                      type="fractalNoise"
                      baseFrequency={`${baseFrequencyX} ${baseFrequencyY}`}
                      numOctaves={normalized > 0.55 ? 3 : 2}
                      seed={distortionSeed(layer.id)}
                      result="distortionNoise"
                    />
                    <feDisplacementMap
                      in="SourceGraphic"
                      in2="distortionNoise"
                      scale={displacementScale}
                      xChannelSelector="R"
                      yChannelSelector="G"
                    />
                  </filter>
                );
              }

              if (noiseAmount > 0) {
                const normalized = noiseAmount / 100;
                const alphaIntercept = normalized * 0.18;
                definitions.push(
                  <filter
                    key={`${layer.id}-noise`}
                    id={noiseFilterId(layer.id)}
                    x="-12%"
                    y="-12%"
                    width="124%"
                    height="124%"
                  >
                    <feTurbulence
                      type="fractalNoise"
                      baseFrequency={0.75 + normalized * 0.95}
                      numOctaves={normalized > 0.5 ? 3 : 2}
                      seed={distortionSeed(`${layer.id}-noise`)}
                      result="noiseBase"
                    />
                    <feColorMatrix in="noiseBase" type="saturate" values="0" result="noiseMono" />
                    <feComponentTransfer in="noiseMono" result="noiseTint">
                      <feFuncR type="linear" slope={0.18 + normalized * 0.42} intercept={alphaIntercept} />
                      <feFuncG type="linear" slope={0.18 + normalized * 0.42} intercept={alphaIntercept} />
                      <feFuncB type="linear" slope={0.18 + normalized * 0.42} intercept={alphaIntercept} />
                      <feFuncA type="linear" slope={0.22 + normalized * 0.38} intercept={0} />
                    </feComponentTransfer>
                    <feComposite in="noiseTint" in2="SourceGraphic" operator="in" result="maskedNoise" />
                    <feBlend in="SourceGraphic" in2="maskedNoise" mode="overlay" />
                  </filter>
                );
              }

              return definitions.length ? definitions : null;
            })}
          </defs>
        </svg>
      ) : null}
      <div className={`canvas-stage ratio-${page.aspect.replace(":", "-")}`}>
        <div className="canvas-bg" style={{ background: pageFill }}>
          <div
            className="canvas-output-space"
            ref={sceneRef}
            onPointerDown={handleWorkspacePointerDown}
            style={{
              left: `${workspaceInsetValue}%`,
              top: `${workspaceInsetValue}%`,
              width: `${workspaceOutputWidth}%`,
              height: `${workspaceOutputHeight}%`
            }}
          >
            {canvasLayer ? (
              <button
                key={canvasLayer.id}
                type="button"
                className={`canvas-layer canvas-layer-base ${
                  selectedLayerIds.includes(canvasLayer.id) ? "selected" : ""
                }`}
                style={{
                  left: canvasX,
                  top: canvasY,
                  width: canvasWidth,
                  height: canvasHeight,
                  background: layerFill(canvasLayer),
                  zIndex: 0,
                  opacity: 1
                }}
                onClick={(event) => {
                  if (event.shiftKey) return;
                  onSelectLayer(canvasLayer.id);
                }}
              />
            ) : null}
            {orderedLayers.map((layer) => {
            const isSelected = selectedLayerIds.includes(layer.id) && layer.visible;
            const isEditing = editingLayerId === layer.id;
            const isCroppingImage = layer.kind === "image" && cropLayerId === layer.id;
            const layerOpacity =
              layer.kind === "text"
                ? (layer.opacity ?? DEFAULT_TEXT_OPACITY) / 100
                : layer.kind === "image"
                  ? (layer.opacity ?? DEFAULT_IMAGE_OPACITY) / 100
                : layer.kind === "shape"
                  ? (layer.opacity ?? DEFAULT_SHAPE_OPACITY) / 100
                  : 1;
            const layerBorderColor =
              layer.kind === "text"
                ? layer.borderColor ?? DEFAULT_TEXT_BORDER_COLOR
                : layer.kind === "shape"
                  ? layer.borderColor ?? DEFAULT_SHAPE_BORDER_COLOR
                  : "#e2e8f0";
            const layerBorderWidth =
              layer.kind === "text"
                ? layer.borderWidth ?? DEFAULT_TEXT_BORDER_WIDTH
                : layer.kind === "shape"
                  ? layer.borderWidth ?? DEFAULT_SHAPE_BORDER_WIDTH
                  : 2;
            const textBackgroundFill =
              layer.kind === "text"
                ? withAlpha(
                    layer.backgroundFill ?? DEFAULT_TEXT_BACKGROUND_FILL,
                    layer.backgroundOpacity ?? DEFAULT_TEXT_BACKGROUND_OPACITY
                  )
                : "transparent";
            const textOutlineColor =
              layer.kind === "text" ? layer.borderColor ?? DEFAULT_TEXT_BORDER_COLOR : "transparent";
            const textOutlineWidth =
              layer.kind === "text" ? layer.borderWidth ?? DEFAULT_TEXT_BORDER_WIDTH : 0;
            const sharedLayerEffectFilter = effectFilterForLayer(layer);
            const textDistortFilter =
              layer.kind === "text" && (layer.distort ?? 0) > 0
                ? `url(#${textDistortionFilterId(layer.id)})`
                : undefined;
            const imagePixelate =
              layer.kind === "image"
                ? Math.max(0, Math.min(layer.pixelate ?? DEFAULT_EFFECT_PIXELATE, 24))
                : 0;
            const imageFitMode =
              layer.kind === "image" ? layer.imageFit ?? "fit" : "fit";
            const imagePositionX =
              layer.kind === "image" ? layer.imagePositionX ?? 50 : 50;
            const imagePositionY =
              layer.kind === "image" ? layer.imagePositionY ?? 50 : 50;
            return (
              <div
                key={layer.id}
                role="button"
                tabIndex={0}
                className={`canvas-layer ${layer.kind} ${isSelected ? "selected" : ""} ${isCroppingImage ? "crop-mode" : ""}`}
                style={{
                  left: `${layer.x}%`,
                  top: `${layer.y}%`,
                  width: `${layer.width}%`,
                  height: `${layer.height}%`,
                  zIndex: Math.max(layer.zIndex, 1),
                  background: "transparent",
                  borderColor: "transparent",
                  borderWidth: "0px",
                  opacity: layer.visible ? layerOpacity : 0,
                  pointerEvents: layer.visible ? "auto" : "none",
                  transform: `rotate(${layer.rotation}deg)`
                }}
                onPointerDown={(event) => handlePointerDown(event, layer)}
                onMouseDown={(event) => handleMouseDown(event, layer)}
                onClick={(event) => {
                  if (event.shiftKey) return;
                  onSelectLayer(layer.id);
                }}
                onDoubleClick={(event) => {
                  if (layer.kind !== "text") return;
                  event.preventDefault();
                  event.stopPropagation();
                  startTextEdit(layer);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelectLayer(layer.id);
                  }
                }}
              >
                <div
                  className="canvas-layer-effects"
                  style={{ filter: sharedLayerEffectFilter }}
                >
                  <div
                    className="canvas-layer-clip"
                    style={{
                      background:
                        layer.kind === "text"
                          ? textBackgroundFill
                          : layer.kind === "shape" || layer.kind === "image"
                            ? "transparent"
                            : layerFill(layer),
                      borderColor:
                        layer.kind === "text" || layer.kind === "shape" || layer.kind === "image"
                          ? "transparent"
                          : layerBorderColor,
                      borderWidth:
                        layer.kind === "text" || layer.kind === "shape" || layer.kind === "image"
                          ? "0px"
                          : `${layerBorderWidth}px`,
                      borderStyle:
                        layer.kind === "text" || layer.kind === "image"
                          ? "none"
                          : layer.kind === "shape"
                            ? layerBorderWidth > 0 && layerBorderColor !== "transparent"
                              ? "solid"
                              : "none"
                            : layerBorderWidth > 0 && layerBorderColor !== "transparent"
                              ? "solid"
                              : "none",
                      borderRadius:
                        layer.kind === "text"
                          ? `${layer.backgroundRadius ?? DEFAULT_TEXT_BACKGROUND_RADIUS}px`
                          : undefined
                    }}
                  >
                    {layer.kind === "text" ? isEditing ? (
                      <textarea
                        className="layer-text layer-text-editor"
                        style={{
                          color: layer.fill ?? "#0f172a",
                          fontFamily: cssFontFamilyValue(layer.fontFamily ?? DEFAULT_TEXT_FONT),
                          fontSize: `${layer.fontSize ?? DEFAULT_TEXT_SIZE}px`,
                          fontWeight: layer.fontWeight ?? DEFAULT_TEXT_WEIGHT,
                          textAlign: layer.textAlign ?? DEFAULT_TEXT_ALIGN,
                          lineHeight: String(layer.lineHeight ?? DEFAULT_TEXT_LINE_HEIGHT),
                          letterSpacing: `${layer.letterSpacing ?? DEFAULT_TEXT_LETTER_SPACING}px`,
                          WebkitTextStrokeWidth: `${textOutlineWidth}px`,
                          WebkitTextStrokeColor:
                            textOutlineColor === "transparent" ? "transparent" : textOutlineColor
                        }}
                        value={editingText}
                        autoFocus
                        placeholder="Type text"
                        onChange={(event) => setEditingText(event.target.value)}
                        onBlur={() => commitTextEdit(layer.id)}
                        onPointerDown={(event) => event.stopPropagation()}
                        onMouseDown={(event) => event.stopPropagation()}
                        onClick={(event) => event.stopPropagation()}
                        onDoubleClick={(event) => event.stopPropagation()}
                        onKeyDown={(event) => {
                          event.stopPropagation();
                          if (event.key === "Escape") {
                            event.preventDefault();
                            cancelTextEdit();
                          } else if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                            event.preventDefault();
                            commitTextEdit(layer.id);
                          }
                        }}
                      />
                    ) : (
                      <span
                        className="layer-text"
                        style={{
                          color: layer.fill ?? "#0f172a",
                          fontFamily: cssFontFamilyValue(layer.fontFamily ?? DEFAULT_TEXT_FONT),
                          fontSize: `${layer.fontSize ?? DEFAULT_TEXT_SIZE}px`,
                          fontWeight: layer.fontWeight ?? DEFAULT_TEXT_WEIGHT,
                          textAlign: layer.textAlign ?? DEFAULT_TEXT_ALIGN,
                          lineHeight: String(layer.lineHeight ?? DEFAULT_TEXT_LINE_HEIGHT),
                          letterSpacing: `${layer.letterSpacing ?? DEFAULT_TEXT_LETTER_SPACING}px`,
                          WebkitTextStrokeWidth: `${textOutlineWidth}px`,
                          WebkitTextStrokeColor:
                            textOutlineColor === "transparent" ? "transparent" : textOutlineColor,
                          filter: textDistortFilter
                        }}
                      >
                        {layer.content}
                      </span>
                    ) : layer.kind === "image" ? (
                      layer.src ? (
                        <ImageSurface
                          src={layer.src}
                          alt={layer.name}
                          width={layer.width}
                          height={layer.height}
                          pixelate={imagePixelate}
                          fitMode={imageFitMode}
                          positionX={imagePositionX}
                          positionY={imagePositionY}
                        />
                      ) : (
                        <span className="layer-text">Image</span>
                      )
                    ) : layer.kind === "video" ? (
                      <span className="layer-text">Video clip</span>
                    ) : layer.kind === "shape" ? (
                      renderShapeSurface(layer, layerBorderColor, layerBorderWidth)
                    ) : null}
                  </div>
                </div>
                {selectedLayerId === layer.id && layer.visible && !layer.locked && !isEditing ? (
                  <span
                    className={`layer-transform-handles ${isCroppingImage ? "crop-handles" : ""}`}
                    aria-hidden
                  >
                    {resizeHandles.map((handle) => (
                      <span
                        key={handle}
                        className={`layer-resize-handle ${handle}`}
                        onPointerDown={(event) => startHandleDrag(event, layer, "resize", handle)}
                        onMouseDown={(event) => startHandleDrag(event, layer, "resize", handle)}
                      />
                    ))}
                    {!isCroppingImage ? (
                      <>
                        <span
                          className="layer-rotate-handle"
                          onPointerDown={(event) => startHandleDrag(event, layer, "rotate")}
                          onMouseDown={(event) => startHandleDrag(event, layer, "rotate")}
                        />
                        {resizeHandles.map((handle) => (
                          <span
                            key={`rotate-${handle}`}
                            className={`layer-rotate-zone ${handle}`}
                            onPointerDown={(event) => startHandleDrag(event, layer, "rotate")}
                            onMouseDown={(event) => startHandleDrag(event, layer, "rotate")}
                          />
                        ))}
                      </>
                    ) : null}
                  </span>
                ) : null}
                {selectedLayerId === layer.id && layer.kind === "image" ? (
                  <span className="canvas-layer-actions">
                    <button
                      type="button"
                      className="canvas-layer-action"
                      onPointerDown={(event) => event.stopPropagation()}
                      onMouseDown={(event) => event.stopPropagation()}
                      onClick={(event) => {
                        event.stopPropagation();
                        setCropLayerId((current) => {
                          if (current === layer.id) return null;

                          onUpdateLayerStyle(
                            {
                              imageFit:
                                (layer.imageFit ?? "fit") === "stretch"
                                  ? "stretch"
                                  : "fill"
                            },
                            layer.id
                          );

                          return layer.id;
                        });
                      }}
                    >
                      {isCroppingImage ? "Done crop" : "Crop"}
                    </button>
                    <button
                      type="button"
                      className="canvas-layer-action"
                      onPointerDown={(event) => event.stopPropagation()}
                      onMouseDown={(event) => event.stopPropagation()}
                      onClick={(event) => {
                        event.stopPropagation();
                        handleReplaceImageRequest(layer.id);
                      }}
                    >
                      Replace image
                    </button>
                  </span>
                ) : null}
              </div>
            );
            })}
            {smartGuides.map((guide, index) => (
              <span
                key={`${guide.axis}-${index}`}
                className={`canvas-smart-guide ${guide.axis === "x" ? "vertical" : "horizontal"}`}
                aria-hidden
                style={
                  guide.axis === "x"
                    ? {
                        left: `${guide.position}%`,
                        top: `${guide.start}%`,
                        height: `${Math.max(0, guide.end - guide.start)}%`
                      }
                    : {
                        top: `${guide.position}%`,
                        left: `${guide.start}%`,
                        width: `${Math.max(0, guide.end - guide.start)}%`
                      }
                }
              />
            ))}
            {marqueeSelection ? (
              <span
                className="canvas-marquee-selection"
                aria-hidden
                style={{
                  left: `${Math.min(marqueeSelection.startX, marqueeSelection.currentX)}%`,
                  top: `${Math.min(marqueeSelection.startY, marqueeSelection.currentY)}%`,
                  width: `${Math.abs(marqueeSelection.currentX - marqueeSelection.startX)}%`,
                  height: `${Math.abs(marqueeSelection.currentY - marqueeSelection.startY)}%`
                }}
              />
            ) : null}
          </div>
          {canvasLayer ? (
            <div className="canvas-output-fade" aria-hidden>
              <span
                className="canvas-output-fade-pane top"
                style={{ left: 0, top: 0, width: "100%", height: `${workspaceInsetValue}%` }}
              />
              <span
                className="canvas-output-fade-pane left"
                style={{
                  left: 0,
                  top: `${workspaceInsetValue}%`,
                  width: `${workspaceInsetValue}%`,
                  height: `${workspaceOutputHeight}%`
                }}
              />
              <span
                className="canvas-output-fade-pane right"
                style={{
                  right: 0,
                  top: `${workspaceInsetValue}%`,
                  width: `${canvasRightValue}%`,
                  height: `${workspaceOutputHeight}%`
                }}
              />
              <span
                className="canvas-output-fade-pane bottom"
                style={{ left: 0, bottom: 0, width: "100%", height: `${canvasBottomValue}%` }}
              />
            </div>
          ) : null}
        </div>
      </div>

      <div className="canvas-quick-actions">
        <button className="btn ghost" onClick={() => onAddLayer("text")}>
          Add text
        </button>
        <button className="btn ghost" onClick={() => imageInputRef.current?.click()}>
          Add image
        </button>
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          onChange={handleImportImage}
          style={{ display: "none" }}
        />
        <input
          ref={replaceImageInputRef}
          type="file"
          accept="image/*"
          onChange={handleReplaceImage}
          style={{ display: "none" }}
        />
        <div className={`shape-picker ${shapeMenuOpen ? "open" : ""}`}>
          <button
            className="btn ghost"
            onClick={() => setShapeMenuOpen((current) => !current)}
            type="button"
          >
            Add shape
          </button>
          {shapeMenuOpen ? (
            <div className="shape-picker-menu">
              {shapeOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className="shape-picker-option"
                  onClick={() => {
                    onAddLayer("shape", { shapeType: option.value });
                    setShapeMenuOpen(false);
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}
