import { useEffect, useRef, useState } from "react";
import type {
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent
} from "react";
import { type Layer, type MotionBeat, type MotionBeatSide, type PocketPage } from "@/lib/mockData";
import {
  FONT_OPTIONS,
  FONT_GROUP_ORDER,
  cssFontFamilyValue,
  fontGroupForOption,
  fontLabelForFamily,
  googleFontStylesheetHref,
  isGoogleFontFamily
} from "@/lib/fontLibrary";
import { BeatPlaybackPreview } from "@/components/AnimationWorkspace";

const layerKindMeta: Record<Layer["kind"], { icon: string; label: string }> = {
  canvas: { icon: "▭", label: "Canvas" },
  text: { icon: "✎", label: "Text" },
  image: { icon: "▦", label: "Image" },
  video: { icon: "▶", label: "Video" },
  shape: { icon: "▢", label: "Shape" }
};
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
const DEFAULT_TEXT_DISTORT = 0;
const DEFAULT_IMAGE_OPACITY = 100;
const DEFAULT_SHAPE_FILL = "#1f2937";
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
const ANIMATION_EASING_OPTIONS: Array<{ value: MotionBeat["easing"]; label: string }> = [
  { value: "ease-out", label: "Ease out" },
  { value: "ease-in-out", label: "Ease in-out" },
  { value: "ease-in", label: "Ease in" },
  { value: "linear", label: "Linear" }
];
const textWeightOptions: Array<{ label: string; value: number }> = [
  { label: "Light", value: 300 },
  { label: "Regular", value: 400 },
  { label: "Medium", value: 500 },
  { label: "Semibold", value: 600 },
  { label: "Bold", value: 700 }
];
const textAlignmentOptions: Array<{ label: string; value: "left" | "center" | "right" | "justify" }> = [
  { label: "Left", value: "left" },
  { label: "Center", value: "center" },
  { label: "Right", value: "right" },
  { label: "Justify", value: "justify" }
];

function clampValue(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function displayLayerName(name: string) {
  return name.length > 18 ? `${name.slice(0, 15)}...` : name;
}

function isHexColor(value?: string) {
  return Boolean(value && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value));
}

interface LayerDragState {
  layerId: string;
  pointerId: number | null;
  startX: number;
  startY: number;
  hasMoved: boolean;
}

interface InspectorPanelProps {
  page: PocketPage;
  selectedLayer: Layer | null;
  selectedLayerIds: string[];
  layers: Layer[];
  pageName: string;
  collapsed: boolean;
  onToggle: () => void;
  onRenameLayer: (name: string, layerId?: string) => void;
  onUpdateLayerStyle: (
    updates: Partial<
      Pick<
        Layer,
        | "fontFamily"
        | "fontSize"
        | "fontWeight"
        | "fill"
        | "textAlign"
        | "lineHeight"
        | "letterSpacing"
        | "backgroundFill"
        | "backgroundOpacity"
        | "backgroundRadius"
        | "opacity"
        | "borderColor"
        | "borderWidth"
        | "cornerRadius"
        | "distort"
        | "shadowColor"
        | "shadowOpacity"
        | "shadowX"
        | "shadowY"
        | "shadowBlur"
        | "glowColor"
        | "glowOpacity"
        | "glowBlur"
        | "blur"
        | "pixelate"
        | "noise"
        | "imageFit"
        | "imagePositionX"
        | "imagePositionY"
      >
    >,
    layerId?: string
  ) => void;
  onUpdateLayerFill: (fill: string, layerId?: string) => void;
  onUpdateLayerTransform: (
    updates: Partial<Pick<Layer, "x" | "y" | "width" | "height" | "rotation">>,
    layerId?: string
  ) => void;
  onUpdateSelectedLayerStyles: (
    updates: Partial<
      Pick<
        Layer,
        | "fontFamily"
        | "fontSize"
        | "fontWeight"
        | "fill"
        | "textAlign"
        | "lineHeight"
        | "letterSpacing"
        | "backgroundFill"
        | "backgroundOpacity"
        | "backgroundRadius"
        | "opacity"
        | "borderColor"
        | "borderWidth"
        | "cornerRadius"
        | "distort"
        | "shadowColor"
        | "shadowOpacity"
        | "shadowX"
        | "shadowY"
        | "shadowBlur"
        | "glowColor"
        | "glowOpacity"
        | "glowBlur"
        | "blur"
        | "pixelate"
        | "noise"
        | "imageFit"
        | "imagePositionX"
        | "imagePositionY"
      >
    >,
    options?: { kind?: Layer["kind"] }
  ) => void;
  onSnapLayers: (axis: "x" | "y") => void;
  onArrangeLayers: (
    action: "bringForward" | "sendBackward" | "bringToFront" | "sendToBack"
  ) => void;
  onAlignLayers: (
    action: "left" | "center" | "right" | "top" | "middle" | "bottom"
  ) => void;
  onDistributeLayers: (axis: "horizontal" | "vertical") => void;
  onToggleGroupSelection: () => void;
  onSelectLayer: (
    layerId: string,
    options?: { additive?: boolean; preserveSelection?: boolean }
  ) => void;
  onReplaceImage: (layerId: string, file: File) => void;
  onToggleLayerVisible: (layerId: string) => void;
  onToggleLayerLocked: (layerId: string) => void;
  onDuplicateLayer: (layerId: string) => void;
  onDeleteLayer: (layerId: string) => void;
  onReorderLayer: (sourceLayerId: string, targetLayerId: string | null) => void;
  isAnimationWorkspaceOpen: boolean;
  activeAnimationBeat: MotionBeat | null;
  activeAnimationSide: MotionBeatSide;
  onSelectAnimationBeat: (beatId: string) => void;
  onSelectAnimationSide: (side: MotionBeatSide) => void;
  onUpdateAnimationBeatDuration: (beatId: string, durationSec: number) => void;
  onUpdateAnimationBeatEasing: (beatId: string, easing: MotionBeat["easing"]) => void;
  onUpdateAnimationBeatLayerState: (
    beatId: string,
    side: MotionBeatSide,
    layerId: string,
    updates: Partial<
      Pick<Layer, "opacity" | "fontSize" | "lineHeight" | "letterSpacing" | "distort">
    >
  ) => void;
  onSeedAnimationBeatFromPrevious: (beatId: string) => void;
  onAddAnimationBeatAfter: (beatId: string) => string | null;
  onInvertAnimationBeat: (beatId: string) => void;
  onDuplicateAnimationBeat: (beatId: string) => string | null;
  onDeleteAnimationBeat: (beatId: string) => void;
  onToggleAnimationWorkspace: () => void;
}

export function InspectorPanel({
  page,
  selectedLayer,
  selectedLayerIds,
  layers,
  pageName,
  collapsed,
  onToggle,
  onRenameLayer,
  onUpdateLayerStyle,
  onUpdateLayerFill,
  onUpdateLayerTransform,
  onUpdateSelectedLayerStyles,
  onSnapLayers,
  onArrangeLayers,
  onAlignLayers,
  onDistributeLayers,
  onToggleGroupSelection,
  onSelectLayer,
  onReplaceImage,
  onToggleLayerVisible,
  onToggleLayerLocked,
  onDuplicateLayer,
  onDeleteLayer,
  onReorderLayer,
  isAnimationWorkspaceOpen,
  activeAnimationBeat,
  activeAnimationSide,
  onSelectAnimationBeat,
  onSelectAnimationSide,
  onUpdateAnimationBeatDuration,
  onUpdateAnimationBeatEasing,
  onUpdateAnimationBeatLayerState,
  onSeedAnimationBeatFromPrevious,
  onAddAnimationBeatAfter,
  onInvertAnimationBeat,
  onDuplicateAnimationBeat,
  onDeleteAnimationBeat,
  onToggleAnimationWorkspace
}: InspectorPanelProps) {
  const activeLayer = selectedLayer ?? layers.find((layer) => layer.kind === "canvas") ?? null;
  const [nameValue, setNameValue] = useState(activeLayer?.name ?? "");
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [editingLayerName, setEditingLayerName] = useState("");
  const [fontPickerOpen, setFontPickerOpen] = useState(false);
  const [fontQuery, setFontQuery] = useState("");
  const [draggingLayerId, setDraggingLayerId] = useState<string | null>(null);
  const layerDragState = useRef<LayerDragState | null>(null);
  const fontPickerRef = useRef<HTMLDivElement | null>(null);
  const replaceImageInputRef = useRef<HTMLInputElement | null>(null);
  const animationPreviewFrameRef = useRef<number | null>(null);
  const animationPreviewStartRef = useRef<number | null>(null);
  const animationPreviewProgressRef = useRef(0);
  const [activeSection, setActiveSection] = useState<"style" | "effects" | "animation">("style");
  const [animationPreviewProgress, setAnimationPreviewProgress] = useState(0);
  const [isAnimationPreviewPlaying, setIsAnimationPreviewPlaying] = useState(false);
  const orderedLayers = [...layers].sort((a, b) => b.zIndex - a.zIndex);
  const selectedNonCanvasLayers = orderedLayers.filter(
    (layer) => selectedLayerIds.includes(layer.id) && layer.kind !== "canvas"
  );
  const selectedNonCanvasCount = selectedNonCanvasLayers.length;
  const selectedKinds = Array.from(new Set(selectedNonCanvasLayers.map((layer) => layer.kind)));
  const isMultiSelect = selectedNonCanvasCount > 1;
  const isSameKindMultiSelect = isMultiSelect && selectedKinds.length === 1;
  const multiSelectKind = isSameKindMultiSelect ? selectedKinds[0] : null;
  const isTextMultiSelect = isMultiSelect && selectedKinds.length === 1 && selectedKinds[0] === "text";
  const fullySelectedGroupId =
    selectedNonCanvasCount > 0
      ? (() => {
          const groupIds = Array.from(
            new Set(
              selectedNonCanvasLayers
                .map((layer) => layer.groupId)
                .filter((groupId): groupId is string => Boolean(groupId))
            )
          );
          if (groupIds.length !== 1) return null;
          const [groupId] = groupIds;
          const groupMemberIds = orderedLayers
            .filter((layer) => layer.groupId === groupId)
            .map((layer) => layer.id);
          return groupMemberIds.length === selectedNonCanvasCount &&
            groupMemberIds.every((layerId) => selectedLayerIds.includes(layerId))
            ? groupId
            : null;
        })()
      : null;
  const canToggleGrouping = selectedNonCanvasCount >= 2 || Boolean(fullySelectedGroupId);
  const selectionSummary = isSameKindMultiSelect && multiSelectKind
    ? `${selectedNonCanvasCount} ${multiSelectKind} layers selected`
    : `${selectedNonCanvasCount} layers selected`;
  const selectionOptionsFor = (layerId: string, additive: boolean) =>
    additive
      ? { additive: true }
      : selectedLayerIds.includes(layerId) && selectedLayerIds.length > 1
        ? { preserveSelection: true }
        : undefined;
  const filteredFontOptions = FONT_OPTIONS.filter((option) =>
    option.label.toLowerCase().includes(fontQuery.trim().toLowerCase())
  );
  const groupedFontOptions = FONT_GROUP_ORDER.map((group) => ({
    group,
    options: filteredFontOptions.filter((option) => fontGroupForOption(option) === group)
  })).filter((entry) => entry.options.length > 0);
  const previewFontOptions = filteredFontOptions.slice(0, 12);
  const fontPreviewText =
    activeLayer?.kind === "text"
      ? (() => {
          const snippet = activeLayer.content?.replace(/\s+/g, " ").trim().slice(0, 20) ?? "";
          if (!snippet) return "Aa Gg 123";
          return snippet.length < 12 ? `${snippet} · Ag 123` : snippet;
        })()
      : "Aa Gg 123";
  const activeFillValue =
    activeLayer?.kind === "text"
      ? isHexColor(activeLayer.fill)
        ? activeLayer.fill
        : "#0f172a"
      : activeLayer?.kind === "shape"
        ? isHexColor(activeLayer.fill)
          ? activeLayer.fill
          : DEFAULT_SHAPE_FILL
      : isHexColor(activeLayer?.fill)
        ? activeLayer?.fill
        : "#ffffff";
  const activeFillLabel =
    activeLayer?.fill === "transparent" ? "none" : activeLayer?.fill ?? activeFillValue;
  const activeBackgroundValue = isHexColor(activeLayer?.backgroundFill)
    ? activeLayer?.backgroundFill
    : DEFAULT_TEXT_BACKGROUND_FILL === "transparent"
      ? "#ffffff"
      : DEFAULT_TEXT_BACKGROUND_FILL;
  const activeBackgroundLabel =
    activeLayer?.backgroundFill === "transparent"
      ? "none"
      : activeLayer?.backgroundFill ?? activeBackgroundValue;
  const activeBorderValue = isHexColor(activeLayer?.borderColor)
    ? activeLayer?.borderColor
    : activeLayer?.kind === "shape"
      ? DEFAULT_SHAPE_BORDER_COLOR
      : DEFAULT_TEXT_BORDER_COLOR;
  const activeBorderLabel =
    activeLayer?.borderColor === "transparent"
      ? "none"
      : activeLayer?.borderColor ?? activeBorderValue;
  const activeShadowValue = isHexColor(activeLayer?.shadowColor)
    ? activeLayer.shadowColor
    : DEFAULT_EFFECT_SHADOW_COLOR;
  const activeShadowLabel =
    activeLayer?.shadowColor === "transparent"
      ? "none"
      : activeLayer?.shadowColor ?? activeShadowValue;
  const activeGlowValue = isHexColor(activeLayer?.glowColor)
    ? activeLayer.glowColor
    : DEFAULT_EFFECT_GLOW_COLOR;
  const activeGlowLabel =
    activeLayer?.glowColor === "transparent"
      ? "none"
      : activeLayer?.glowColor ?? activeGlowValue;
  const activeAnimationOverrides =
    isAnimationWorkspaceOpen && activeAnimationBeat && activeLayer
      ? activeAnimationBeat[activeAnimationSide][activeLayer.id] ?? null
      : null;
  const displayedTextSize = activeAnimationOverrides?.fontSize ?? activeLayer?.fontSize ?? DEFAULT_TEXT_SIZE;
  const displayedLineHeight =
    activeAnimationOverrides?.lineHeight ?? activeLayer?.lineHeight ?? DEFAULT_TEXT_LINE_HEIGHT;
  const displayedLetterSpacing =
    activeAnimationOverrides?.letterSpacing ??
    activeLayer?.letterSpacing ??
    DEFAULT_TEXT_LETTER_SPACING;
  const displayedOpacity = activeAnimationOverrides?.opacity ?? activeLayer?.opacity ?? DEFAULT_TEXT_OPACITY;
  const displayedDistort =
    activeAnimationOverrides?.distort ??
    activeLayer?.distort ??
    (activeLayer?.kind === "shape" ? DEFAULT_SHAPE_DISTORT : DEFAULT_TEXT_DISTORT);
  const animationBeatIndex = activeAnimationBeat
    ? (page.motionBeats ?? []).findIndex((beat) => beat.id === activeAnimationBeat.id)
    : -1;
  const animationSelectionLabel =
    activeAnimationBeat && animationBeatIndex >= 0
      ? `Beat ${animationBeatIndex + 1} · ${activeAnimationSide === "start" ? "Start pose" : "Finish pose"}`
      : null;
  const applyInspectorUpdates = (
    updates: Partial<
      Pick<
        Layer,
        | "fontFamily"
        | "fontSize"
        | "fontWeight"
        | "fill"
        | "textAlign"
        | "lineHeight"
        | "letterSpacing"
        | "backgroundFill"
        | "backgroundOpacity"
        | "backgroundRadius"
        | "opacity"
        | "borderColor"
        | "borderWidth"
        | "cornerRadius"
        | "distort"
        | "shadowColor"
        | "shadowOpacity"
        | "shadowX"
        | "shadowY"
        | "shadowBlur"
        | "glowColor"
        | "glowOpacity"
        | "glowBlur"
        | "blur"
        | "pixelate"
        | "noise"
        | "imageFit"
        | "imagePositionX"
        | "imagePositionY"
      >
    >,
    options?: { kind?: Layer["kind"]; layerId?: string }
  ) => {
    if (!activeLayer) return;

    const sharedUpdates: Partial<
      Pick<
        Layer,
        | "fontFamily"
        | "fontSize"
        | "fontWeight"
        | "fill"
        | "textAlign"
        | "lineHeight"
        | "letterSpacing"
        | "backgroundFill"
        | "backgroundOpacity"
        | "backgroundRadius"
        | "opacity"
        | "borderColor"
        | "borderWidth"
        | "cornerRadius"
        | "distort"
        | "shadowColor"
        | "shadowOpacity"
        | "shadowX"
        | "shadowY"
        | "shadowBlur"
        | "glowColor"
        | "glowOpacity"
        | "glowBlur"
        | "blur"
        | "pixelate"
        | "noise"
        | "imageFit"
        | "imagePositionX"
        | "imagePositionY"
      >
    > = {};
    const beatUpdates: Partial<
      Pick<Layer, "opacity" | "fontSize" | "lineHeight" | "letterSpacing" | "distort">
    > = {};

    for (const [key, value] of Object.entries(updates)) {
      if (
        key === "opacity" ||
        key === "fontSize" ||
        key === "lineHeight" ||
        key === "letterSpacing" ||
        key === "distort"
      ) {
        (beatUpdates as Record<string, unknown>)[key] = value;
      } else {
        (sharedUpdates as Record<string, unknown>)[key] = value;
      }
    }

    const targetLayerIds = options?.kind
      ? selectedNonCanvasLayers
          .filter((layer) => layer.kind === options.kind)
          .map((layer) => layer.id)
      : [options?.layerId ?? activeLayer.id];

    if (isAnimationWorkspaceOpen && activeAnimationBeat && Object.keys(beatUpdates).length) {
      for (const layerId of targetLayerIds) {
        onUpdateAnimationBeatLayerState(
          activeAnimationBeat.id,
          activeAnimationSide,
          layerId,
          beatUpdates
        );
      }
    } else if (Object.keys(beatUpdates).length) {
      Object.assign(sharedUpdates, beatUpdates);
    }

    if (!Object.keys(sharedUpdates).length) return;

    if (options?.kind) {
      onUpdateSelectedLayerStyles(sharedUpdates, { kind: options.kind });
      return;
    }

    onUpdateLayerStyle(sharedUpdates, options?.layerId ?? activeLayer.id);
  };
  const applyEffectUpdates = (
    updates: Partial<
      Pick<
        Layer,
        | "distort"
        | "shadowColor"
        | "shadowOpacity"
        | "shadowX"
        | "shadowY"
        | "shadowBlur"
        | "glowColor"
        | "glowOpacity"
        | "glowBlur"
        | "blur"
        | "pixelate"
        | "noise"
      >
    >
  ) => {
    if (!activeLayer) return;

    if (isSameKindMultiSelect && multiSelectKind) {
      applyInspectorUpdates(updates, { kind: multiSelectKind });
      return;
    }

    applyInspectorUpdates(updates, { layerId: activeLayer.id });
  };
  const resetEffect = (
    effect:
      | "shadow"
      | "blur"
      | "glow"
      | "distort"
      | "noise"
      | "pixelate"
  ) => {
    if (!activeLayer) return;

    if (effect === "shadow") {
      applyEffectUpdates(
        {
          shadowColor: DEFAULT_EFFECT_SHADOW_COLOR,
          shadowOpacity: DEFAULT_EFFECT_SHADOW_OPACITY,
          shadowX: DEFAULT_EFFECT_SHADOW_X,
          shadowY: DEFAULT_EFFECT_SHADOW_Y,
          shadowBlur: DEFAULT_EFFECT_SHADOW_BLUR
        }
      );
      return;
    }

    if (effect === "blur") {
      applyEffectUpdates({ blur: DEFAULT_EFFECT_BLUR });
      return;
    }

    if (effect === "glow") {
      applyEffectUpdates(
        {
          glowColor: DEFAULT_EFFECT_GLOW_COLOR,
          glowOpacity: DEFAULT_EFFECT_GLOW_OPACITY,
          glowBlur: DEFAULT_EFFECT_GLOW_BLUR
        }
      );
      return;
    }

    if (effect === "distort") {
      applyEffectUpdates(
        {
          distort:
            activeLayer.kind === "shape"
              ? DEFAULT_SHAPE_DISTORT
              : DEFAULT_TEXT_DISTORT
        }
      );
      return;
    }

    if (effect === "noise") {
      applyEffectUpdates({ noise: DEFAULT_EFFECT_NOISE });
      return;
    }

    applyEffectUpdates({ pixelate: DEFAULT_EFFECT_PIXELATE });
  };

  useEffect(() => {
    setNameValue(selectedLayer?.name ?? activeLayer?.name ?? "");
  }, [selectedLayer?.id, selectedLayer?.name, activeLayer?.id, activeLayer?.name]);

  useEffect(() => {
    animationPreviewProgressRef.current = animationPreviewProgress;
  }, [animationPreviewProgress]);

  useEffect(() => {
    if (animationPreviewFrameRef.current) {
      window.cancelAnimationFrame(animationPreviewFrameRef.current);
      animationPreviewFrameRef.current = null;
    }
    animationPreviewStartRef.current = null;
    setIsAnimationPreviewPlaying(false);
    setAnimationPreviewProgress(0);
  }, [activeAnimationBeat?.id]);

  useEffect(() => {
    if (!isAnimationPreviewPlaying || !activeAnimationBeat) return;

    const durationMs = Math.max(200, activeAnimationBeat.durationSec * 1000);
    if (animationPreviewStartRef.current === null) {
      animationPreviewStartRef.current =
        performance.now() - animationPreviewProgressRef.current * durationMs;
    }

    const step = (timestamp: number) => {
      const startedAt = animationPreviewStartRef.current ?? timestamp;
      const nextProgress = Math.min(1, (timestamp - startedAt) / durationMs);
      setAnimationPreviewProgress(nextProgress);

      if (nextProgress < 1) {
        animationPreviewFrameRef.current = window.requestAnimationFrame(step);
        return;
      }

      animationPreviewFrameRef.current = null;
      animationPreviewStartRef.current = null;
      setAnimationPreviewProgress(1);
      setIsAnimationPreviewPlaying(false);
    };

    animationPreviewFrameRef.current = window.requestAnimationFrame(step);

    return () => {
      if (animationPreviewFrameRef.current) {
        window.cancelAnimationFrame(animationPreviewFrameRef.current);
        animationPreviewFrameRef.current = null;
      }
    };
  }, [activeAnimationBeat, isAnimationPreviewPlaying]);

  useEffect(() => {
    return () => {
      window.removeEventListener("pointermove", handleLayerPointerMove);
      window.removeEventListener("pointerup", handleLayerPointerUp);
      window.removeEventListener("pointercancel", cancelLayerDrag);
      window.removeEventListener("mousemove", handleLayerMouseMove);
      window.removeEventListener("mouseup", handleLayerMouseUp);
    };
  }, []);

  useEffect(() => {
    const handlePointerDownOutside = (event: MouseEvent) => {
      if (!fontPickerRef.current?.contains(event.target as Node)) {
        setFontPickerOpen(false);
        setFontQuery("");
      }
    };

    window.addEventListener("mousedown", handlePointerDownOutside);
    return () => window.removeEventListener("mousedown", handlePointerDownOutside);
  }, []);

  useEffect(() => {
    setFontPickerOpen(false);
    setFontQuery("");
  }, [activeLayer?.id]);

  const handleSliderReset = (
    event: ReactMouseEvent<HTMLInputElement>,
    resetValue: number | string
  ) => {
    const target = event.currentTarget;
    const nextValue = String(resetValue);
    if (target.value === nextValue) return;
    event.preventDefault();
    event.stopPropagation();

    const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
    descriptor?.set?.call(target, nextValue);
    target.dispatchEvent(
      typeof InputEvent === "function"
        ? new InputEvent("input", { bubbles: true, data: null, inputType: "insertReplacementText" })
        : new Event("input", { bubbles: true })
    );
    target.dispatchEvent(new Event("change", { bubbles: true }));
  };

  useEffect(() => {
    if (typeof document === "undefined") return;

    const previewFamilies =
      fontPickerOpen && activeLayer?.kind === "text"
        ? previewFontOptions
            .map((option) => option.value)
            .filter((family) => isGoogleFontFamily(family))
        : [];
    const previewSet = new Set(previewFamilies);
    const existingLinks = Array.from(
      document.head.querySelectorAll<HTMLLinkElement>("link[data-pocket-google-font-preview='true']")
    );

    for (const link of existingLinks) {
      const family = link.dataset.fontFamily ?? "";
      if (!previewSet.has(family)) {
        link.remove();
      }
    }

    for (const family of previewFamilies) {
      const id = `pocket-google-font-preview-${family.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
      let link = document.getElementById(id) as HTMLLinkElement | null;

      if (!link) {
        link = document.createElement("link");
        link.id = id;
        link.rel = "stylesheet";
        link.dataset.pocketGoogleFontPreview = "true";
        link.dataset.fontFamily = family;
        document.head.appendChild(link);
      }

      link.href = googleFontStylesheetHref(family);
    }
  }, [activeLayer?.kind, fontPickerOpen, previewFontOptions]);

  const handleEditLayerName = (layer: Layer) => {
    setEditingLayerId(layer.id);
    setEditingLayerName(layer.name);
  };

  const handleSubmitLayerName = (layerId: string) => {
    const trimmed = editingLayerName.trim();
    if (!trimmed) {
      setEditingLayerId(null);
      return;
    }

    onRenameLayer(trimmed, layerId);
    setEditingLayerId(null);
  };

  const handleCancelLayerName = () => {
    setEditingLayerId(null);
  };

  const selectLayerFromInspector = (
    layerId: string,
    options?: { additive?: boolean; preserveSelection?: boolean }
  ) => {
    if (isAnimationWorkspaceOpen) {
      if (activeAnimationBeat) {
        onSelectAnimationBeat(activeAnimationBeat.id);
      }
      onSelectAnimationSide(activeAnimationSide);
    }

    onSelectLayer(layerId, options);
  };

  const cancelLayerDrag = () => {
    layerDragState.current = null;
    setDraggingLayerId(null);
    window.removeEventListener("pointermove", handleLayerPointerMove);
    window.removeEventListener("pointerup", handleLayerPointerUp);
    window.removeEventListener("pointercancel", cancelLayerDrag);
    window.removeEventListener("mousemove", handleLayerMouseMove);
    window.removeEventListener("mouseup", handleLayerMouseUp);
  };

  const updateLayerDragMove = (clientX: number, clientY: number) => {
    const dragState = layerDragState.current;
    if (!dragState) return false;

    const deltaX = clientX - dragState.startX;
    const deltaY = clientY - dragState.startY;
    if (!dragState.hasMoved && Math.hypot(deltaX, deltaY) > 4) {
      dragState.hasMoved = true;
      setDraggingLayerId(dragState.layerId);
    }

    return dragState.hasMoved;
  };

  const finishLayerDrag = (clientX: number, clientY: number) => {
    const dragState = layerDragState.current;
    if (!dragState) return;

    if (dragState.hasMoved) {
      const targetRow = document
        .elementsFromPoint(clientX, clientY)
        .map((element) => element.closest<HTMLElement>("[data-layer-id]"))
        .find((element): element is HTMLElement => Boolean(element));

      if (targetRow && targetRow.dataset.layerId !== dragState.layerId) {
        onReorderLayer(
          dragState.layerId,
          targetRow.dataset.layerKind === "canvas" ? null : targetRow.dataset.layerId ?? null
        );
      }
    }

    cancelLayerDrag();
  };

  const handleLayerPointerMove = (event: PointerEvent) => {
    const dragState = layerDragState.current;
    if (!dragState || dragState.pointerId !== event.pointerId) return;
    if (updateLayerDragMove(event.clientX, event.clientY)) event.preventDefault();
  };

  const handleLayerPointerUp = (event: PointerEvent) => {
    const dragState = layerDragState.current;
    if (!dragState || dragState.pointerId !== event.pointerId) return;
    finishLayerDrag(event.clientX, event.clientY);
  };

  const handleLayerMouseMove = (event: MouseEvent) => {
    const dragState = layerDragState.current;
    if (!dragState || dragState.pointerId !== null) return;
    if (updateLayerDragMove(event.clientX, event.clientY)) event.preventDefault();
  };

  const handleLayerMouseUp = (event: MouseEvent) => {
    const dragState = layerDragState.current;
    if (!dragState || dragState.pointerId !== null) return;
    finishLayerDrag(event.clientX, event.clientY);
  };

  const handleLayerPointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
    layer: Layer,
    canDrag: boolean
  ) => {
    if (layerDragState.current) return;
    selectLayerFromInspector(layer.id, selectionOptionsFor(layer.id, event.shiftKey));
    if (event.shiftKey) return;
    if (!canDrag || event.button !== 0) return;

    layerDragState.current = {
      layerId: layer.id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      hasMoved: false
    };

    window.addEventListener("pointermove", handleLayerPointerMove);
    window.addEventListener("pointerup", handleLayerPointerUp);
    window.addEventListener("pointercancel", cancelLayerDrag);
  };

  const handleLayerMouseDown = (
    event: ReactMouseEvent<HTMLDivElement>,
    layer: Layer,
    canDrag: boolean
  ) => {
    if (typeof window !== "undefined" && "PointerEvent" in window) return;
    if (layerDragState.current) return;
    selectLayerFromInspector(layer.id, selectionOptionsFor(layer.id, event.shiftKey));
    if (event.shiftKey) return;
    if (!canDrag || event.button !== 0) return;

    layerDragState.current = {
      layerId: layer.id,
      pointerId: null,
      startX: event.clientX,
      startY: event.clientY,
      hasMoved: false
    };

    window.addEventListener("mousemove", handleLayerMouseMove);
    window.addEventListener("mouseup", handleLayerMouseUp);
  };

  return (
    <aside className={`right-rail ${collapsed ? "collapsed" : ""}`}>
      <div className="rail-header">
        <span>{collapsed ? "⋯" : "Inspector"}</span>
        <button className="btn ghost" onClick={onToggle}>
          {collapsed ? "«" : "»"}
        </button>
      </div>

      {collapsed ? null : (
        <>
          <div className="rail-section">
            <div className="rail-title">Layers</div>
              <div className="inspector-layer-list">
                {layers.length === 0 ? (
                  <div className="muted">No layers on this page.</div>
                ) : (
                  orderedLayers.map((layer) => {
                    const kind = layerKindMeta[layer.kind];
                    const isEditingName = editingLayerId === layer.id;
                    const isCanvas = layer.kind === "canvas";
                    const canDrag = !isCanvas && !layer.locked && !isEditingName;
                    return (
                      <div
                        key={layer.id}
                        data-layer-id={layer.id}
                        data-layer-kind={layer.kind}
                        className={`inspector-layer-item ${selectedLayerIds.includes(layer.id) ? "active" : ""} ${canDrag ? "draggable" : "locked"} ${draggingLayerId === layer.id ? "dragging" : ""}`}
                        onClick={(event) => {
                          if (event.shiftKey) return;
                          selectLayerFromInspector(layer.id);
                        }}
                        onPointerDown={(event) => handleLayerPointerDown(event, layer, canDrag)}
                        onMouseDown={(event) => handleLayerMouseDown(event, layer, canDrag)}
                      >
                        {isEditingName ? (
                          <input
                            className="inspector-layer-name-input"
                            value={editingLayerName}
                            autoFocus
                            onChange={(event) => setEditingLayerName(event.target.value)}
                            onBlur={() => handleSubmitLayerName(layer.id)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                handleSubmitLayerName(layer.id);
                              } else if (event.key === "Escape") {
                                handleCancelLayerName();
                              }
                            }}
                            onClick={(event) => event.stopPropagation()}
                            onMouseDown={(event) => event.stopPropagation()}
                          />
                        ) : (
                          <div
                            className="inspector-layer-item-left"
                            draggable={false}
                            onDoubleClick={() => {
                              selectLayerFromInspector(layer.id);
                              handleEditLayerName(layer);
                            }}
                          >
                            <span className="inspector-layer-left">
                              <span className="inspector-layer-grip" aria-hidden>
                                {canDrag ? "::" : ""}
                              </span>
                              <span className="inspector-layer-kind-icon" aria-hidden>
                                {kind.icon}
                              </span>
                              <span className="inspector-layer-name" title={layer.name}>
                                {displayLayerName(layer.name)}
                              </span>
                            </span>
                          </div>
                        )}
                        <span className="inspector-layer-meta">
                          <span className="inspector-mini-chip" title="Layer type">
                            {kind.label}
                          </span>
                          {isCanvas ? null : (
                            <>
                              <button
                                type="button"
                                className={`inspector-mini-icon ${layer.visible ? "active" : ""}`}
                                title={layer.visible ? "Hide layer" : "Show layer"}
                                aria-label={layer.visible ? "Hide layer" : "Show layer"}
                                onPointerDown={(event) => event.stopPropagation()}
                                onMouseDown={(event) => event.stopPropagation()}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  onToggleLayerVisible(layer.id);
                                }}
                              >
                                {layer.visible ? "👁" : "◯"}
                              </button>
                              <button
                                type="button"
                                className={`inspector-mini-icon ${layer.locked ? "active" : ""}`}
                                title={layer.locked ? "Unlock layer" : "Lock layer"}
                                aria-label={layer.locked ? "Unlock layer" : "Lock layer"}
                                onPointerDown={(event) => event.stopPropagation()}
                                onMouseDown={(event) => event.stopPropagation()}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  onToggleLayerLocked(layer.id);
                                }}
                              >
                                {layer.locked ? "🔒" : "🔓"}
                              </button>
                              <button
                                type="button"
                                className="inspector-mini-icon"
                                title="Duplicate layer"
                                aria-label="Duplicate layer"
                                onPointerDown={(event) => event.stopPropagation()}
                                onMouseDown={(event) => event.stopPropagation()}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  onDuplicateLayer(layer.id);
                                }}
                              >
                                ⧉
                              </button>
                              <button
                                type="button"
                                className="inspector-mini-icon danger"
                                title="Delete layer"
                                aria-label="Delete layer"
                                onPointerDown={(event) => event.stopPropagation()}
                                onMouseDown={(event) => event.stopPropagation()}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  onDeleteLayer(layer.id);
                                }}
                              >
                                ×
                              </button>
                            </>
                          )}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
          </div>

          <div className="rail-section">
            <div className="rail-title">
              <span>Canvas Context</span>
              <span className="muted">{activeLayer?.name ?? pageName}</span>
            </div>
            <div className="inspector-breadcrumb">
              {isAnimationWorkspaceOpen && animationSelectionLabel
                ? `Animation mode · ${animationSelectionLabel}`
                : "Page context · Layer-aware controls"}
            </div>

            <div className="inspector-toolbar" role="tablist" aria-label="Inspector sections">
              <button
                className={`inspector-tab ${activeSection === "style" ? "active" : ""}`}
                onClick={() => setActiveSection("style")}
                role="tab"
                aria-selected={activeSection === "style"}
              >
                Style
              </button>
              <button
                className={`inspector-tab ${activeSection === "effects" ? "active" : ""}`}
                onClick={() => setActiveSection("effects")}
                role="tab"
                aria-selected={activeSection === "effects"}
              >
                Effects
              </button>
              <button
                className={`inspector-tab ${activeSection === "animation" ? "active" : ""}`}
                onClick={() => setActiveSection("animation")}
                role="tab"
                aria-selected={activeSection === "animation"}
              >
                Animation
              </button>
            </div>
          </div>

          {activeLayer && activeSection === "effects" ? (
            <div className="rail-section">
              <div className="rail-title">
                {isMultiSelect ? "Effects (multiple items)" : "Effects"}
              </div>
              {isMultiSelect ? <div className="muted">{selectionSummary}</div> : null}
              <div className="property-block inspector-section">
                {isMultiSelect && !isSameKindMultiSelect ? (
                  <div className="muted">
                    Effects show up for a single layer or a same-type multi-selection. Mixed
                    selections stay layout-focused on purpose.
                  </div>
                ) : activeLayer.kind === "canvas" ? (
                  <div className="muted">Canvas effects will live here once page-level treatments land.</div>
                ) : (
                  <>
                    <div className="inspector-field-stack inspector-effect-card">
                      <button
                        type="button"
                        className="inspector-effect-reset"
                        aria-label="Reset drop shadow"
                        title="Reset drop shadow"
                        onClick={() => resetEffect("shadow")}
                      />
                      <label>Drop shadow</label>
                      <div className="inspector-color-row">
                        <span>Shadow color</span>
                        <div className="field-inline">
                          <input
                            type="color"
                            value={activeShadowValue}
                            onChange={(event) =>
                              applyEffectUpdates({ shadowColor: event.target.value })
                            }
                          />
                          <span className="muted">{activeShadowLabel}</span>
                        </div>
                      </div>
                      <div className="inspector-slider-row">
                        <input
                          className="inspector-slider"
                          type="range"
                          defaultValue={DEFAULT_EFFECT_SHADOW_OPACITY}
                          onDoubleClick={(event) => handleSliderReset(event, DEFAULT_EFFECT_SHADOW_OPACITY)}
                          min={0}
                          max={100}
                          step={1}
                          value={activeLayer.shadowOpacity ?? DEFAULT_EFFECT_SHADOW_OPACITY}
                          onChange={(event) =>
                            applyEffectUpdates({
                              shadowOpacity: clampValue(Number(event.target.value), 0, 100)
                            })
                          }
                        />
                        <span className="muted">
                          Opacity {activeLayer.shadowOpacity ?? DEFAULT_EFFECT_SHADOW_OPACITY}%
                        </span>
                      </div>
                      <div className="inspector-slider-row">
                        <input
                          className="inspector-slider"
                          type="range"
                          defaultValue={DEFAULT_EFFECT_SHADOW_X}
                          onDoubleClick={(event) => handleSliderReset(event, DEFAULT_EFFECT_SHADOW_X)}
                          min={-40}
                          max={40}
                          step={1}
                          value={activeLayer.shadowX ?? DEFAULT_EFFECT_SHADOW_X}
                          onChange={(event) =>
                            applyEffectUpdates({
                              shadowX: clampValue(Number(event.target.value), -40, 40)
                            })
                          }
                        />
                        <span className="muted">
                          Offset X {activeLayer.shadowX ?? DEFAULT_EFFECT_SHADOW_X}px
                        </span>
                      </div>
                      <div className="inspector-slider-row">
                        <input
                          className="inspector-slider"
                          type="range"
                          defaultValue={DEFAULT_EFFECT_SHADOW_Y}
                          onDoubleClick={(event) => handleSliderReset(event, DEFAULT_EFFECT_SHADOW_Y)}
                          min={-40}
                          max={40}
                          step={1}
                          value={activeLayer.shadowY ?? DEFAULT_EFFECT_SHADOW_Y}
                          onChange={(event) =>
                            applyEffectUpdates({
                              shadowY: clampValue(Number(event.target.value), -40, 40)
                            })
                          }
                        />
                        <span className="muted">
                          Offset Y {activeLayer.shadowY ?? DEFAULT_EFFECT_SHADOW_Y}px
                        </span>
                      </div>
                      <div className="inspector-slider-row">
                        <input
                          className="inspector-slider"
                          type="range"
                          defaultValue={DEFAULT_EFFECT_SHADOW_BLUR}
                          onDoubleClick={(event) => handleSliderReset(event, DEFAULT_EFFECT_SHADOW_BLUR)}
                          min={0}
                          max={48}
                          step={1}
                          value={activeLayer.shadowBlur ?? DEFAULT_EFFECT_SHADOW_BLUR}
                          onChange={(event) =>
                            applyEffectUpdates({
                              shadowBlur: clampValue(Number(event.target.value), 0, 48)
                            })
                          }
                        />
                        <span className="muted">
                          Blur {activeLayer.shadowBlur ?? DEFAULT_EFFECT_SHADOW_BLUR}px
                        </span>
                      </div>
                    </div>

                    <div className="inspector-field-stack inspector-effect-card">
                      <label>Blur</label>
                      <div className="inspector-slider-row">
                        <input
                          className="inspector-slider"
                          type="range"
                          defaultValue={DEFAULT_EFFECT_BLUR}
                          onDoubleClick={(event) => handleSliderReset(event, DEFAULT_EFFECT_BLUR)}
                          min={0}
                          max={24}
                          step={1}
                          value={activeLayer.blur ?? DEFAULT_EFFECT_BLUR}
                          onChange={(event) =>
                            applyEffectUpdates({ blur: clampValue(Number(event.target.value), 0, 24) })
                          }
                        />
                        <span className="muted">
                          {activeLayer.blur ?? DEFAULT_EFFECT_BLUR}px
                        </span>
                      </div>
                    </div>

                    <div className="inspector-field-stack inspector-effect-card">
                      <button
                        type="button"
                        className="inspector-effect-reset"
                        aria-label="Reset glow"
                        title="Reset glow"
                        onClick={() => resetEffect("glow")}
                      />
                      <label>Glow</label>
                      <div className="inspector-color-row">
                        <span>Glow color</span>
                        <div className="field-inline">
                          <input
                            type="color"
                            value={activeGlowValue}
                            onChange={(event) =>
                              applyEffectUpdates({ glowColor: event.target.value })
                            }
                          />
                          <span className="muted">{activeGlowLabel}</span>
                        </div>
                      </div>
                      <div className="inspector-slider-row">
                        <input
                          className="inspector-slider"
                          type="range"
                          defaultValue={DEFAULT_EFFECT_GLOW_OPACITY}
                          onDoubleClick={(event) => handleSliderReset(event, DEFAULT_EFFECT_GLOW_OPACITY)}
                          min={0}
                          max={100}
                          step={1}
                          value={activeLayer.glowOpacity ?? DEFAULT_EFFECT_GLOW_OPACITY}
                          onChange={(event) =>
                            applyEffectUpdates({
                              glowOpacity: clampValue(Number(event.target.value), 0, 100)
                            })
                          }
                        />
                        <span className="muted">
                          Opacity {activeLayer.glowOpacity ?? DEFAULT_EFFECT_GLOW_OPACITY}%
                        </span>
                      </div>
                      <div className="inspector-slider-row">
                        <input
                          className="inspector-slider"
                          type="range"
                          defaultValue={DEFAULT_EFFECT_GLOW_BLUR}
                          onDoubleClick={(event) => handleSliderReset(event, DEFAULT_EFFECT_GLOW_BLUR)}
                          min={0}
                          max={48}
                          step={1}
                          value={activeLayer.glowBlur ?? DEFAULT_EFFECT_GLOW_BLUR}
                          onChange={(event) =>
                            applyEffectUpdates({
                              glowBlur: clampValue(Number(event.target.value), 0, 48)
                            })
                          }
                        />
                        <span className="muted">
                          Blur {activeLayer.glowBlur ?? DEFAULT_EFFECT_GLOW_BLUR}px
                        </span>
                      </div>
                    </div>

                    {activeLayer.kind === "text" || activeLayer.kind === "shape" ? (
                      <div className="inspector-field-stack inspector-effect-card">
                        <label>Distort</label>
                        <div className="inspector-slider-row">
                          <input
                            className="inspector-slider"
                            type="range"
                            defaultValue={
                              activeLayer.kind === "text"
                                ? DEFAULT_TEXT_DISTORT
                                : DEFAULT_SHAPE_DISTORT
                            }
                            onDoubleClick={(event) =>
                              handleSliderReset(
                                event,
                                activeLayer.kind === "text"
                                  ? DEFAULT_TEXT_DISTORT
                                  : DEFAULT_SHAPE_DISTORT
                              )
                            }
                            min={0}
                            max={28}
                            step={1}
                            value={
                              activeLayer.kind === "text"
                                ? displayedDistort
                                : displayedDistort
                            }
                            onChange={(event) =>
                              applyEffectUpdates({
                                distort: clampValue(Number(event.target.value), 0, 28)
                              })
                            }
                          />
                          <span className="muted">
                            {displayedDistort}
                          </span>
                        </div>
                      </div>
                    ) : null}

                    {activeLayer.kind === "text" ||
                    activeLayer.kind === "shape" ||
                    activeLayer.kind === "image" ? (
                      <div className="inspector-field-stack inspector-effect-card">
                        <label>Noise</label>
                        <div className="inspector-slider-row">
                          <input
                            className="inspector-slider"
                            type="range"
                            defaultValue={DEFAULT_EFFECT_NOISE}
                            onDoubleClick={(event) => handleSliderReset(event, DEFAULT_EFFECT_NOISE)}
                            min={0}
                            max={100}
                            step={1}
                            value={activeLayer.noise ?? DEFAULT_EFFECT_NOISE}
                            onChange={(event) =>
                              applyEffectUpdates({
                                noise: clampValue(Number(event.target.value), 0, 100)
                              })
                            }
                          />
                          <span className="muted">
                            {activeLayer.noise ?? DEFAULT_EFFECT_NOISE}%
                          </span>
                        </div>
                      </div>
                    ) : null}

                    {activeLayer.kind === "image" ? (
                      <div className="inspector-field-stack inspector-effect-card">
                        <label>Pixelate</label>
                        <div className="inspector-slider-row">
                          <input
                            className="inspector-slider"
                            type="range"
                            defaultValue={DEFAULT_EFFECT_PIXELATE}
                            onDoubleClick={(event) => handleSliderReset(event, DEFAULT_EFFECT_PIXELATE)}
                            min={0}
                            max={24}
                            step={1}
                            value={activeLayer.pixelate ?? DEFAULT_EFFECT_PIXELATE}
                            onChange={(event) =>
                              applyEffectUpdates({
                                pixelate: clampValue(Number(event.target.value), 0, 24)
                              })
                            }
                          />
                          <span className="muted">
                            {activeLayer.pixelate ?? DEFAULT_EFFECT_PIXELATE}
                          </span>
                        </div>
                      </div>
                    ) : null}
                  </>
                )}
              </div>
            </div>
          ) : null}

          {activeLayer && activeSection === "animation" ? (
            <div className="rail-section">
              <div className="rail-title">Animation</div>
              <div className="property-block inspector-section">
                <div className="inspector-field-stack">
                  <label>Workspace</label>
                  <div className="muted">
                    Beat editing lives in the main workspace so `Start` and `Finish` can breathe.
                  </div>
                  <button className="btn primary" onClick={onToggleAnimationWorkspace}>
                    {isAnimationWorkspaceOpen ? "Return to design workspace" : "Open animation workspace"}
                  </button>
                </div>

                <div className="inspector-field-stack">
                  <label>Current beat</label>
                  <div className="muted">
                    {activeAnimationBeat && animationBeatIndex >= 0
                      ? `Beat ${animationBeatIndex + 1} · ${
                          activeAnimationSide === "start" ? "Start pose" : "Finish pose"
                        }`
                      : "The current slide will create its first beat when animation workspace opens."}
                  </div>
                </div>

                {activeAnimationBeat ? (
                  <>
                    <div className="inspector-field-stack">
                      <label>Preview</label>
                      <BeatPlaybackPreview
                        page={page}
                        beat={activeAnimationBeat}
                        progress={animationPreviewProgress}
                      />
                      <div className="inspector-segmented two-up" role="group" aria-label="Animation preview controls">
                        <button
                          type="button"
                          className="inspector-segment"
                          onClick={() => {
                            animationPreviewStartRef.current = null;
                            setAnimationPreviewProgress(0);
                            setIsAnimationPreviewPlaying(true);
                          }}
                        >
                          {animationPreviewProgress >= 1 && !isAnimationPreviewPlaying
                            ? "Play again"
                            : "Play preview"}
                        </button>
                        <button
                          type="button"
                          className="inspector-segment"
                          onClick={() => setIsAnimationPreviewPlaying(false)}
                          disabled={!isAnimationPreviewPlaying}
                        >
                          Stop preview
                        </button>
                      </div>
                    </div>

                    <div className="inspector-field-row">
                      <span>Duration</span>
                      <input
                        className="inspector-input"
                        type="number"
                        min={0.2}
                        max={60}
                        step={0.1}
                        value={activeAnimationBeat.durationSec}
                        onChange={(event) =>
                          onUpdateAnimationBeatDuration(
                            activeAnimationBeat.id,
                            Math.max(0.2, Number(event.target.value) || 0.2)
                          )
                        }
                      />
                    </div>

                    <div className="inspector-field-row">
                      <span>Easing</span>
                      <select
                        className="inspector-select"
                        value={activeAnimationBeat.easing}
                        onChange={(event) =>
                          onUpdateAnimationBeatEasing(
                            activeAnimationBeat.id,
                            event.target.value as MotionBeat["easing"]
                          )
                        }
                      >
                        {ANIMATION_EASING_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="inspector-field-stack">
                      <label>Beat actions</label>
                      <div className="inspector-segmented two-up" role="group" aria-label="Beat actions">
                        {animationBeatIndex > 0 ? (
                          <button
                            type="button"
                            className="inspector-segment"
                            onClick={() => onSeedAnimationBeatFromPrevious(activeAnimationBeat.id)}
                          >
                            Use previous finish
                          </button>
                        ) : (
                          <span className="inspector-segment disabled">First beat starts fresh</span>
                        )}
                        <button
                          type="button"
                          className="inspector-segment"
                          onClick={() => onInvertAnimationBeat(activeAnimationBeat.id)}
                        >
                          Invert beat
                        </button>
                        <button
                          type="button"
                          className="inspector-segment"
                          onClick={() => {
                            const nextBeatId = onAddAnimationBeatAfter(activeAnimationBeat.id);
                            if (!nextBeatId) return;
                            onSelectAnimationBeat(nextBeatId);
                            onSelectAnimationSide("finish");
                          }}
                        >
                          Add beat to end
                        </button>
                        <button
                          type="button"
                          className="inspector-segment"
                          onClick={() => {
                            const nextBeatId = onDuplicateAnimationBeat(activeAnimationBeat.id);
                            if (!nextBeatId) return;
                            onSelectAnimationBeat(nextBeatId);
                            onSelectAnimationSide("finish");
                          }}
                        >
                          Duplicate beat
                        </button>
                        <button
                          type="button"
                          className="inspector-segment"
                          onClick={() => onDeleteAnimationBeat(activeAnimationBeat.id)}
                          disabled={(page.motionBeats ?? []).length <= 1}
                        >
                          Delete beat
                        </button>
                      </div>
                    </div>
                  </>
                ) : null}

                <div className="inspector-field-stack">
                  <label>Rule</label>
                  <div className="muted">
                    Shared content edits still affect the layer everywhere. Animation-aware style
                    and effect controls write to the active beat side instead.
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {activeLayer && activeSection === "style" ? (
            <div className="rail-section">
              <div className="rail-title">
                {isMultiSelect ? "Style (multiple items)" : "Style"}
              </div>
              {isMultiSelect ? <div className="muted">{selectionSummary}</div> : null}
              <div className="property-block inspector-section">
                {!isMultiSelect ? (
                  <div className="inspector-color-row">
                    <span>Fill</span>
                    <div className="field-inline">
                      <input
                        type="color"
                        value={activeFillValue}
                        onChange={(event) =>
                          activeLayer.kind === "text"
                            ? onUpdateLayerStyle({ fill: event.target.value }, activeLayer.id)
                            : activeLayer.kind === "shape"
                              ? onUpdateLayerStyle({ fill: event.target.value }, activeLayer.id)
                            : onUpdateLayerFill(event.target.value, activeLayer.id)
                        }
                      />
                      <button
                        type="button"
                        className={`inspector-color-none ${
                          activeLayer.fill === "transparent" ? "active" : ""
                        }`}
                        onClick={() =>
                          activeLayer.kind === "text"
                            ? onUpdateLayerStyle({ fill: "transparent" }, activeLayer.id)
                            : activeLayer.kind === "shape"
                              ? onUpdateLayerStyle({ fill: "transparent" }, activeLayer.id)
                            : onUpdateLayerFill("transparent", activeLayer.id)
                        }
                      >
                        None
                      </button>
                      <span className="muted">{activeFillLabel}</span>
                    </div>
                  </div>
                ) : null}
                {!isMultiSelect && activeLayer.kind === "text" ? (
                  <>
                    <div className="inspector-field-row">
                      <span>Font</span>
                      <div className="inspector-font-picker" ref={fontPickerRef}>
                        <button
                          type="button"
                          className="inspector-font-trigger"
                          onClick={() => setFontPickerOpen((current) => !current)}
                        >
                          <span>{fontLabelForFamily(activeLayer.fontFamily ?? DEFAULT_TEXT_FONT)}</span>
                          <span className="muted">Browse</span>
                        </button>
                        {fontPickerOpen ? (
                          <div className="inspector-font-menu">
                            <input
                              className="inspector-font-search"
                              type="search"
                              value={fontQuery}
                              autoFocus
                              placeholder="Search fonts"
                              onChange={(event) => setFontQuery(event.target.value)}
                              onClick={(event) => event.stopPropagation()}
                              onMouseDown={(event) => event.stopPropagation()}
                            />
                            <div className="inspector-font-options">
                              {groupedFontOptions.length ? (
                                groupedFontOptions.map((entry) => (
                                  <div key={entry.group} className="inspector-font-group">
                                    <div className="inspector-font-group-title">{entry.group}</div>
                                    {entry.options.map((option) => (
                                      <button
                                        key={option.value}
                                        type="button"
                                        className={`inspector-font-option ${
                                          (activeLayer.fontFamily ?? DEFAULT_TEXT_FONT) === option.value
                                            ? "active"
                                            : ""
                                        }`}
                                        onClick={() => {
                                          onUpdateLayerStyle({ fontFamily: option.value }, activeLayer.id);
                                          setFontPickerOpen(false);
                                          setFontQuery("");
                                        }}
                                      >
                                        <span className="inspector-font-option-copy">
                                          <span>{option.label}</span>
                                          <span
                                            className="inspector-font-preview"
                                            style={{
                                              fontFamily: cssFontFamilyValue(option.value),
                                              fontWeight: activeLayer.fontWeight ?? DEFAULT_TEXT_WEIGHT
                                            }}
                                          >
                                            {fontPreviewText}
                                          </span>
                                        </span>
                                        <span className="inspector-font-source">{option.source}</span>
                                      </button>
                                    ))}
                                  </div>
                                ))
                              ) : (
                                <div className="muted inspector-font-empty">No matching fonts</div>
                              )}
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>
                    <div className="inspector-field-row">
                      <span>Size</span>
                      <div className="inspector-slider-row">
                        <input
                          className="inspector-slider"
                          type="range"
                          defaultValue={DEFAULT_TEXT_SIZE}
                          onDoubleClick={(event) => handleSliderReset(event, DEFAULT_TEXT_SIZE)}
                          min={10}
                          max={144}
                          step={1}
                          value={displayedTextSize}
                          onChange={(event) =>
                            applyInspectorUpdates(
                              { fontSize: clampValue(Number(event.target.value), 10, 144) },
                              { layerId: activeLayer.id }
                            )
                          }
                        />
                        <span className="muted">{displayedTextSize}px</span>
                      </div>
                    </div>
                    <div className="inspector-field-row">
                      <span>Weight</span>
                      <select
                        className="inspector-select"
                        value={String(activeLayer.fontWeight ?? DEFAULT_TEXT_WEIGHT)}
                        onChange={(event) =>
                          onUpdateLayerStyle(
                            { fontWeight: Number.parseInt(event.target.value, 10) || DEFAULT_TEXT_WEIGHT },
                            activeLayer.id
                          )
                        }
                      >
                        {textWeightOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="inspector-field-stack">
                      <button
                        type="button"
                        className="inspector-effect-reset"
                        aria-label="Reset text spacing"
                        title="Reset text spacing"
                        onClick={() =>
                          applyInspectorUpdates(
                            {
                              lineHeight: DEFAULT_TEXT_LINE_HEIGHT,
                              letterSpacing: DEFAULT_TEXT_LETTER_SPACING
                            },
                            { layerId: activeLayer.id }
                          )
                        }
                      />
                      <label>Spacing</label>
                      <div className="inspector-slider-row">
                        <input
                          className="inspector-slider"
                          type="range"
                          defaultValue={DEFAULT_TEXT_LINE_HEIGHT}
                          onDoubleClick={(event) => handleSliderReset(event, DEFAULT_TEXT_LINE_HEIGHT)}
                          min={0.8}
                          max={2.4}
                          step={0.05}
                          value={displayedLineHeight}
                          onChange={(event) =>
                            applyInspectorUpdates(
                              {
                                lineHeight: clampValue(Number(event.target.value), 0.8, 2.4)
                              },
                              { layerId: activeLayer.id }
                            )
                          }
                        />
                        <span className="muted">
                          Line height {displayedLineHeight.toFixed(2)}
                        </span>
                      </div>
                      <div className="inspector-slider-row">
                        <input
                          className="inspector-slider"
                          type="range"
                          defaultValue={DEFAULT_TEXT_LETTER_SPACING}
                          onDoubleClick={(event) => handleSliderReset(event, DEFAULT_TEXT_LETTER_SPACING)}
                          min={-4}
                          max={24}
                          step={0.25}
                          value={displayedLetterSpacing}
                          onChange={(event) =>
                            applyInspectorUpdates(
                              {
                                letterSpacing: clampValue(Number(event.target.value), -4, 24)
                              },
                              { layerId: activeLayer.id }
                            )
                          }
                        />
                        <span className="muted">
                          Letter spacing {displayedLetterSpacing.toFixed(2)}px
                        </span>
                      </div>
                    </div>
                    <div className="inspector-field-stack">
                      <label>Opacity</label>
                      <div className="inspector-slider-row">
                        <input
                          className="inspector-slider"
                          type="range"
                          defaultValue={DEFAULT_TEXT_OPACITY}
                          onDoubleClick={(event) => handleSliderReset(event, DEFAULT_TEXT_OPACITY)}
                          min={0}
                          max={100}
                          step={1}
                          value={displayedOpacity}
                          onChange={(event) =>
                            applyInspectorUpdates(
                              { opacity: clampValue(Number(event.target.value), 0, 100) },
                              { layerId: activeLayer.id }
                            )
                          }
                        />
                        <span className="muted">{displayedOpacity}%</span>
                      </div>
                    </div>
                    <div className="inspector-field-stack">
                      <label>Outline</label>
                      <div className="inspector-color-row">
                        <span>Outline color</span>
                        <div className="field-inline">
                          <input
                            type="color"
                            value={activeBorderValue}
                            onChange={(event) =>
                              onUpdateLayerStyle(
                                { borderColor: event.target.value },
                                activeLayer.id
                              )
                            }
                          />
                          <button
                            type="button"
                            className={`inspector-color-none ${
                              activeLayer.borderColor === "transparent" ? "active" : ""
                            }`}
                            onClick={() =>
                              onUpdateLayerStyle(
                                { borderColor: "transparent" },
                                activeLayer.id
                              )
                            }
                          >
                            None
                          </button>
                          <span className="muted">{activeBorderLabel}</span>
                        </div>
                      </div>
                      <div className="inspector-slider-row">
                        <input
                          className="inspector-slider"
                          type="range"
                          defaultValue={DEFAULT_TEXT_BORDER_WIDTH}
                          onDoubleClick={(event) => handleSliderReset(event, DEFAULT_TEXT_BORDER_WIDTH)}
                          min={0}
                          max={12}
                          step={1}
                          value={activeLayer.borderWidth ?? DEFAULT_TEXT_BORDER_WIDTH}
                          onChange={(event) =>
                            onUpdateLayerStyle(
                              { borderWidth: clampValue(Number(event.target.value), 0, 12) },
                              activeLayer.id
                            )
                          }
                        />
                        <span className="muted">
                          Outline width {activeLayer.borderWidth ?? DEFAULT_TEXT_BORDER_WIDTH}px
                        </span>
                      </div>
                    </div>
                    <div className="inspector-field-stack">
                      <label>Background</label>
                      <div className="inspector-color-row">
                        <span>Background color</span>
                        <div className="field-inline">
                          <input
                            type="color"
                            value={activeBackgroundValue}
                            onChange={(event) =>
                              onUpdateLayerStyle(
                                { backgroundFill: event.target.value },
                                activeLayer.id
                              )
                            }
                          />
                          <button
                            type="button"
                            className={`inspector-color-none ${
                              activeLayer.backgroundFill === "transparent" ? "active" : ""
                            }`}
                            onClick={() =>
                              onUpdateLayerStyle(
                                { backgroundFill: "transparent" },
                                activeLayer.id
                              )
                            }
                          >
                            None
                          </button>
                          <span className="muted">{activeBackgroundLabel}</span>
                        </div>
                      </div>
                      <div className="inspector-slider-row">
                        <input
                          className="inspector-slider"
                          type="range"
                          defaultValue={DEFAULT_TEXT_BACKGROUND_OPACITY}
                          onDoubleClick={(event) => handleSliderReset(event, DEFAULT_TEXT_BACKGROUND_OPACITY)}
                          min={0}
                          max={100}
                          step={1}
                          value={activeLayer.backgroundOpacity ?? DEFAULT_TEXT_BACKGROUND_OPACITY}
                          onChange={(event) =>
                            onUpdateLayerStyle(
                              {
                                backgroundOpacity: clampValue(
                                  Number(event.target.value),
                                  0,
                                  100
                                )
                              },
                              activeLayer.id
                            )
                          }
                        />
                        <span className="muted">
                          Background opacity{" "}
                          {activeLayer.backgroundOpacity ?? DEFAULT_TEXT_BACKGROUND_OPACITY}%
                        </span>
                      </div>
                    </div>
                    <div className="inspector-field-stack">
                      <label>Alignment</label>
                      <div className="inspector-segmented" role="group" aria-label="Text alignment">
                        {textAlignmentOptions.map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            className={`inspector-segment ${
                              (activeLayer.textAlign ?? DEFAULT_TEXT_ALIGN) === option.value
                                ? "active"
                                : ""
                            }`}
                            onClick={() =>
                              onUpdateLayerStyle({ textAlign: option.value }, activeLayer.id)
                            }
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                ) : null}
                {isTextMultiSelect ? (
                  <>
                  <div className="inspector-field-stack">
                    <label>Alignment</label>
                    <div className="inspector-segmented" role="group" aria-label="Text alignment">
                      {textAlignmentOptions.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          className={`inspector-segment ${
                            (activeLayer.textAlign ?? DEFAULT_TEXT_ALIGN) === option.value
                              ? "active"
                              : ""
                          }`}
                          onClick={() =>
                            onUpdateSelectedLayerStyles(
                              { textAlign: option.value },
                              { kind: "text" }
                            )
                          }
                        >
                          {option.label}
                        </button>
                        ))}
                      </div>
                  </div>
                  <div className="inspector-field-stack">
                    <button
                      type="button"
                      className="inspector-effect-reset"
                      aria-label="Reset text spacing"
                      title="Reset text spacing"
                      onClick={() =>
                        applyInspectorUpdates(
                          {
                            lineHeight: DEFAULT_TEXT_LINE_HEIGHT,
                            letterSpacing: DEFAULT_TEXT_LETTER_SPACING
                          },
                          { kind: "text" }
                        )
                      }
                    />
                    <label>Spacing</label>
                    <div className="inspector-slider-row">
                      <input
                        className="inspector-slider"
                        type="range"
                        defaultValue={DEFAULT_TEXT_LINE_HEIGHT}
                        onDoubleClick={(event) => handleSliderReset(event, DEFAULT_TEXT_LINE_HEIGHT)}
                        min={0.8}
                        max={2.4}
                        step={0.05}
                        value={displayedLineHeight}
                        onChange={(event) =>
                          applyInspectorUpdates(
                            {
                              lineHeight: clampValue(Number(event.target.value), 0.8, 2.4)
                            },
                            { kind: "text" }
                          )
                        }
                      />
                      <span className="muted">
                        Line height {displayedLineHeight.toFixed(2)}
                      </span>
                    </div>
                    <div className="inspector-slider-row">
                      <input
                        className="inspector-slider"
                        type="range"
                        defaultValue={DEFAULT_TEXT_LETTER_SPACING}
                        onDoubleClick={(event) => handleSliderReset(event, DEFAULT_TEXT_LETTER_SPACING)}
                        min={-4}
                        max={24}
                        step={0.25}
                        value={displayedLetterSpacing}
                        onChange={(event) =>
                          applyInspectorUpdates(
                            {
                              letterSpacing: clampValue(Number(event.target.value), -4, 24)
                            },
                            { kind: "text" }
                          )
                        }
                      />
                      <span className="muted">
                        Letter spacing {displayedLetterSpacing.toFixed(2)}px
                      </span>
                    </div>
                  </div>
                  </>
                ) : null}
                {!isMultiSelect && activeLayer.kind === "shape" ? (
                  <>
                    <div className="inspector-field-stack">
                      <label>Opacity</label>
                      <div className="inspector-slider-row">
                        <input
                          className="inspector-slider"
                          type="range"
                          defaultValue={DEFAULT_SHAPE_OPACITY}
                          onDoubleClick={(event) => handleSliderReset(event, DEFAULT_SHAPE_OPACITY)}
                          min={0}
                          max={100}
                          step={1}
                          value={displayedOpacity}
                          onChange={(event) =>
                            applyInspectorUpdates(
                              { opacity: clampValue(Number(event.target.value), 0, 100) },
                              { layerId: activeLayer.id }
                            )
                          }
                        />
                        <span className="muted">{displayedOpacity}%</span>
                      </div>
                    </div>
                    <div className="inspector-field-stack">
                      <label>Border</label>
                      <div className="inspector-color-row">
                        <span>Border color</span>
                        <div className="field-inline">
                          <input
                            type="color"
                            value={activeBorderValue}
                            onChange={(event) =>
                              onUpdateLayerStyle(
                                { borderColor: event.target.value },
                                activeLayer.id
                              )
                            }
                          />
                          <button
                            type="button"
                            className={`inspector-color-none ${
                              activeLayer.borderColor === "transparent" ? "active" : ""
                            }`}
                            onClick={() =>
                              onUpdateLayerStyle(
                                { borderColor: "transparent" },
                                activeLayer.id
                              )
                            }
                          >
                            None
                          </button>
                          <span className="muted">{activeBorderLabel}</span>
                        </div>
                      </div>
                      <div className="inspector-slider-row">
                        <input
                          className="inspector-slider"
                          type="range"
                          defaultValue={DEFAULT_SHAPE_BORDER_WIDTH}
                          onDoubleClick={(event) => handleSliderReset(event, DEFAULT_SHAPE_BORDER_WIDTH)}
                          min={0}
                          max={12}
                          step={1}
                          value={activeLayer.borderWidth ?? DEFAULT_SHAPE_BORDER_WIDTH}
                          onChange={(event) =>
                            onUpdateLayerStyle(
                              { borderWidth: clampValue(Number(event.target.value), 0, 12) },
                              activeLayer.id
                            )
                          }
                        />
                        <span className="muted">
                          Border width {activeLayer.borderWidth ?? DEFAULT_SHAPE_BORDER_WIDTH}px
                        </span>
                      </div>
                    </div>
                    <div className="inspector-field-stack">
                      <label>Corners</label>
                      <div className="inspector-slider-row">
                        <input
                          className="inspector-slider"
                          type="range"
                          defaultValue={DEFAULT_SHAPE_RADIUS}
                          onDoubleClick={(event) => handleSliderReset(event, DEFAULT_SHAPE_RADIUS)}
                          min={0}
                          max={48}
                          step={1}
                          value={activeLayer.cornerRadius ?? DEFAULT_SHAPE_RADIUS}
                          onChange={(event) =>
                            onUpdateLayerStyle(
                              { cornerRadius: clampValue(Number(event.target.value), 0, 48) },
                              activeLayer.id
                            )
                          }
                        />
                        <span className="muted">
                          {activeLayer.cornerRadius ?? DEFAULT_SHAPE_RADIUS}px
                        </span>
                      </div>
                    </div>
                  </>
                ) : null}
                {!isMultiSelect && activeLayer.kind === "image" ? (
                  <>
                    <div className="inspector-field-stack">
                      <label>Image</label>
                      <div className="inspector-segmented two-up" role="group" aria-label="Image actions">
                        <button
                          type="button"
                          className="inspector-segment"
                          onClick={() => replaceImageInputRef.current?.click()}
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          className="inspector-segment"
                          onClick={() =>
                            onUpdateLayerStyle(
                              {
                                imageFit: "fill",
                                imagePositionX: 50,
                                imagePositionY: 50
                              },
                              activeLayer.id
                            )
                          }
                        >
                          Reset crop
                        </button>
                      </div>
                      <div className="muted">
                        Crop on the canvas by resizing the image frame while crop mode is active.
                      </div>
                      <input
                        ref={replaceImageInputRef}
                        type="file"
                        accept="image/*"
                        style={{ display: "none" }}
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) {
                            onReplaceImage(activeLayer.id, file);
                          }
                          event.target.value = "";
                        }}
                      />
                    </div>
                    <div className="inspector-field-stack">
                      <label>Fit</label>
                      <div className="inspector-segmented" role="group" aria-label="Image fit mode">
                        {[
                          { label: "Fit", value: "fit" as const },
                          { label: "Fill", value: "fill" as const },
                          { label: "Stretch", value: "stretch" as const }
                        ].map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            className={`inspector-segment ${
                              (activeLayer.imageFit ?? "fit") === option.value ? "active" : ""
                            }`}
                            onClick={() =>
                              onUpdateLayerStyle(
                                { imageFit: option.value },
                                activeLayer.id
                              )
                            }
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="inspector-field-stack">
                      <label>Opacity</label>
                      <div className="inspector-slider-row">
                        <input
                          className="inspector-slider"
                          type="range"
                          defaultValue={DEFAULT_IMAGE_OPACITY}
                          onDoubleClick={(event) => handleSliderReset(event, DEFAULT_IMAGE_OPACITY)}
                          min={0}
                          max={100}
                          step={1}
                          value={displayedOpacity}
                          onChange={(event) =>
                            applyInspectorUpdates(
                              { opacity: clampValue(Number(event.target.value), 0, 100) },
                              { layerId: activeLayer.id }
                            )
                          }
                        />
                        <span className="muted">{displayedOpacity}%</span>
                      </div>
                    </div>
                  </>
                ) : null}
                {activeLayer.kind !== "canvas" ? (
                  <>
                    <div className="inspector-field-stack">
                      <label>Snap</label>
                      <div className="inspector-segmented two-up" role="group" aria-label="Snap to canvas center">
                        <button
                          type="button"
                          className="inspector-segment"
                          onClick={() =>
                            isMultiSelect
                              ? onSnapLayers("x")
                              : onUpdateLayerTransform(
                                  { x: (100 - activeLayer.width) / 2 },
                                  activeLayer.id
                                )
                          }
                        >
                          Center X
                        </button>
                        <button
                          type="button"
                          className="inspector-segment"
                          onClick={() =>
                            isMultiSelect
                              ? onSnapLayers("y")
                              : onUpdateLayerTransform(
                                  { y: (100 - activeLayer.height) / 2 },
                                  activeLayer.id
                                )
                          }
                        >
                          Center Y
                        </button>
                      </div>
                    </div>

                    <div className="inspector-field-stack">
                      <label>Arrange</label>
                      <div className="inspector-segmented two-up" role="group" aria-label="Arrange layer order">
                        <button
                          type="button"
                          className="inspector-segment"
                          onClick={() => onArrangeLayers("bringForward")}
                        >
                          Forward
                        </button>
                        <button
                          type="button"
                          className="inspector-segment"
                          onClick={() => onArrangeLayers("sendBackward")}
                        >
                          Backward
                        </button>
                        <button
                          type="button"
                          className="inspector-segment"
                          onClick={() => onArrangeLayers("bringToFront")}
                        >
                          To front
                        </button>
                        <button
                          type="button"
                          className="inspector-segment"
                          onClick={() => onArrangeLayers("sendToBack")}
                        >
                          To back
                        </button>
                      </div>
                    </div>

                    <div className="inspector-field-stack">
                      <label>Group</label>
                      <div className="inspector-segmented" role="group" aria-label="Group layers">
                        <button
                          type="button"
                          className="inspector-segment"
                          disabled={!canToggleGrouping}
                          onClick={() => onToggleGroupSelection()}
                        >
                          {fullySelectedGroupId ? "Ungroup" : "Group selection"}
                        </button>
                      </div>
                    </div>

                    <div className="inspector-field-stack">
                      <label>Align</label>
                      <div className="inspector-segmented" role="group" aria-label="Align layers">
                        <button
                          type="button"
                          className="inspector-segment"
                          onClick={() => onAlignLayers("left")}
                        >
                          Left
                        </button>
                        <button
                          type="button"
                          className="inspector-segment"
                          onClick={() => onAlignLayers("center")}
                        >
                          Center
                        </button>
                        <button
                          type="button"
                          className="inspector-segment"
                          onClick={() => onAlignLayers("right")}
                        >
                          Right
                        </button>
                        <button
                          type="button"
                          className="inspector-segment"
                          onClick={() => onAlignLayers("top")}
                        >
                          Top
                        </button>
                        <button
                          type="button"
                          className="inspector-segment"
                          onClick={() => onAlignLayers("middle")}
                        >
                          Middle
                        </button>
                        <button
                          type="button"
                          className="inspector-segment"
                          onClick={() => onAlignLayers("bottom")}
                        >
                          Bottom
                        </button>
                      </div>
                    </div>

                    <div className="inspector-field-stack">
                      <label>Distribute</label>
                      <div className="inspector-segmented two-up" role="group" aria-label="Distribute layers">
                        <button
                          type="button"
                          className="inspector-segment"
                          disabled={selectedNonCanvasCount < 3}
                          onClick={() => onDistributeLayers("horizontal")}
                        >
                          Horizontal
                        </button>
                        <button
                          type="button"
                          className="inspector-segment"
                          disabled={selectedNonCanvasCount < 3}
                          onClick={() => onDistributeLayers("vertical")}
                        >
                          Vertical
                        </button>
                      </div>
                    </div>
                  </>
                ) : null}
                {activeLayer.src ? (
                  <div className="inspector-field-stack">
                    <label>Source</label>
                    <div className="muted">
                      {activeLayer.src.startsWith("data:")
                        ? "Embedded project image"
                        : activeLayer.src}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </>
      )}
    </aside>
  );
}
