import { useEffect, useMemo, useRef, useState } from "react";
import {
  type Layer,
  type LayerMotionOverride,
  type MotionBeat,
  type MotionBeatSide,
  type PocketPage
} from "@/lib/mockData";
import { cssFontFamilyValue } from "@/lib/fontLibrary";

const DEFAULT_TEXT_SIZE = 24;
const DEFAULT_TEXT_LINE_HEIGHT = 1.2;
const DEFAULT_TEXT_LETTER_SPACING = 0;
const DEFAULT_TEXT_DISTORT = 0;

interface AnimationWorkspaceProps {
  page: PocketPage;
  selectedLayerId: string;
  selectedLayerIds: string[];
  activeBeatId: string | null;
  activeSide: MotionBeatSide;
  onClose: () => void;
  onSelectBeat: (beatId: string) => void;
  onSelectSide: (side: MotionBeatSide) => void;
  onSelectLayer: (layerId: string) => void;
  onUpdateBeatLayerState: (
    beatId: string,
    side: MotionBeatSide,
    layerId: string,
    updates: Partial<
      Pick<
        Layer,
        | "x"
        | "y"
        | "width"
        | "height"
        | "rotation"
        | "opacity"
        | "fontSize"
        | "lineHeight"
        | "letterSpacing"
        | "distort"
      >
    >,
    options?: { history?: "push" | "coalesce"; historyKey?: string }
  ) => void;
}

const WORKSPACE_INSET = 10;
const OUTPUT_SIZE = 80;
const EASING_OPTIONS: Array<{ value: MotionBeat["easing"]; label: string }> = [
  { value: "ease-out", label: "Ease out" },
  { value: "ease-in-out", label: "Ease in-out" },
  { value: "ease-in", label: "Ease in" },
  { value: "linear", label: "Linear" }
];
const RESIZE_HANDLES = ["nw", "ne", "sw", "se"] as const;
type ResizeHandle = (typeof RESIZE_HANDLES)[number];
type PreviewInteractionMode = "move" | "resize" | "rotate";

function aspectRatioValueFor(page: PocketPage) {
  if (page.aspect === "4:3") return "4 / 3";
  if (page.aspect === "1:1") return "1 / 1";
  return "16 / 9";
}

function withAlpha(hex: string | undefined, opacity: number | undefined) {
  if (!hex || hex === "transparent") return "transparent";
  const alpha = Math.max(0, Math.min(1, (opacity ?? 100) / 100));

  if (!/^#([0-9a-f]{6})$/i.test(hex)) {
    return hex;
  }

  const clean = hex.slice(1);
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);

  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function cloneMotionState(state: Record<string, LayerMotionOverride>) {
  return Object.fromEntries(
    Object.entries(state).map(([layerId, value]) => [layerId, { ...value }])
  );
}

function resolvedLayerForSide(layer: Layer, beat: MotionBeat, side: MotionBeatSide) {
  const overrides = beat[side][layer.id];
  if (!overrides) return layer;

  return {
    ...layer,
    ...overrides
  };
}

function easedProgressFor(beat: MotionBeat, progress: number) {
  const clamped = Math.max(0, Math.min(1, progress));

  switch (beat.easing) {
    case "ease-in":
      return clamped * clamped;
    case "ease-in-out":
      return clamped < 0.5
        ? 2 * clamped * clamped
        : 1 - Math.pow(-2 * clamped + 2, 2) / 2;
    case "ease-out":
      return 1 - Math.pow(1 - clamped, 2);
    case "linear":
    default:
      return clamped;
  }
}

function interpolatedLayerForBeat(layer: Layer, beat: MotionBeat, progress: number) {
  const easedProgress = easedProgressFor(beat, progress);
  const start = beat.start[layer.id] ?? {};
  const finish = beat.finish[layer.id] ?? {};
  const interpolate = (key: keyof LayerMotionOverride, fallback: number) => {
    const startValue = start[key] ?? fallback;
    const finishValue = finish[key] ?? fallback;
    return startValue + (finishValue - startValue) * easedProgress;
  };

  return {
    ...layer,
    x: interpolate("x", layer.x),
    y: interpolate("y", layer.y),
    width: interpolate("width", layer.width),
    height: interpolate("height", layer.height),
    rotation: interpolate("rotation", layer.rotation),
    opacity: interpolate("opacity", layer.opacity ?? 100),
    fontSize: interpolate("fontSize", layer.fontSize ?? DEFAULT_TEXT_SIZE),
    lineHeight: interpolate("lineHeight", layer.lineHeight ?? DEFAULT_TEXT_LINE_HEIGHT),
    letterSpacing: interpolate(
      "letterSpacing",
      layer.letterSpacing ?? DEFAULT_TEXT_LETTER_SPACING
    ),
    distort: interpolate("distort", layer.distort ?? DEFAULT_TEXT_DISTORT)
  };
}

function canvasFillFor(page: PocketPage) {
  return page.layers.find((layer) => layer.kind === "canvas")?.fill ?? page.background;
}

function shapeClipPathFor(layer: Layer) {
  if (layer.shapeType === "triangle") return "polygon(50% 0%, 100% 100%, 0% 100%)";
  if (layer.shapeType === "hexagon") {
    return "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)";
  }
  if (layer.shapeType === "octagon") {
    return "polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)";
  }

  return undefined;
}

interface BeatPlaybackPreviewProps {
  page: PocketPage;
  beat: MotionBeat;
  progress: number;
}

export function BeatPlaybackPreview({ page, beat, progress }: BeatPlaybackPreviewProps) {
  const resolvedLayers = useMemo(
    () =>
      page.layers
        .map((layer) => interpolatedLayerForBeat(layer, beat, progress))
        .sort((a, b) => a.zIndex - b.zIndex),
    [beat, page, progress]
  );

  const canvasLayer = resolvedLayers.find((layer) => layer.kind === "canvas") ?? null;
  const visibleLayers = resolvedLayers.filter((layer) => layer.kind !== "canvas" && layer.visible);

  return (
    <div className="animation-beat-playback">
      <div className="animation-beat-playback-head">
        <strong>Preview</strong>
        <span>{Math.round(progress * 100)}%</span>
      </div>
      <div className="animation-preview-stage playback" style={{ aspectRatio: aspectRatioValueFor(page) }}>
        <div className="animation-preview-workspace">
          <div
            className="animation-preview-output"
            style={{
              left: `${WORKSPACE_INSET}%`,
              top: `${WORKSPACE_INSET}%`,
              width: `${OUTPUT_SIZE}%`,
              height: `${OUTPUT_SIZE}%`
            }}
          >
            <span
              className="animation-preview-canvas"
              style={{ background: canvasLayer?.fill ?? canvasFillFor(page) }}
            />
            {visibleLayers.map((layer) => {
              const shapeClipPath = shapeClipPathFor(layer);
              const backgroundFill =
                layer.kind === "text"
                  ? withAlpha(layer.backgroundFill, layer.backgroundOpacity)
                  : layer.kind === "shape"
                    ? layer.fill ?? "#1f2937"
                    : "transparent";

              return (
                <span
                  key={layer.id}
                  className={`animation-preview-layer ${layer.kind}`}
                  style={{
                    left: `${layer.x}%`,
                    top: `${layer.y}%`,
                    width: `${layer.width}%`,
                    height: `${layer.height}%`,
                    transform: `rotate(${layer.rotation}deg)`,
                    opacity:
                      layer.kind === "text" || layer.kind === "image" || layer.kind === "shape"
                        ? (layer.opacity ?? 100) / 100
                        : 1
                  }}
                >
                  {layer.kind === "text" ? (
                    <span
                      className="animation-preview-text"
                      style={{
                        color: layer.fill ?? "#0f172a",
                        background: backgroundFill,
                        fontFamily: cssFontFamilyValue(layer.fontFamily),
                        fontSize: `${Math.max(0.8, (layer.fontSize ?? 24) / 10)}cqw`,
                        fontWeight: layer.fontWeight ?? 600,
                        textAlign: layer.textAlign ?? "left",
                        lineHeight: String(layer.lineHeight ?? 1.2),
                        letterSpacing: `${(layer.letterSpacing ?? 0) / 20}cqw`,
                        WebkitTextStrokeColor:
                          layer.borderColor && layer.borderColor !== "transparent"
                            ? layer.borderColor
                            : "transparent",
                        WebkitTextStrokeWidth: `${Math.max(0, (layer.borderWidth ?? 0) / 26)}cqw`,
                        borderRadius: `${Math.max(0, (layer.backgroundRadius ?? 0) / 14)}cqw`,
                        filter:
                          (layer.distort ?? DEFAULT_TEXT_DISTORT) > 0
                            ? `blur(${Math.min(1.4, (layer.distort ?? DEFAULT_TEXT_DISTORT) * 0.06)}px)`
                            : "none"
                      }}
                    >
                      {layer.content}
                    </span>
                  ) : layer.kind === "image" ? (
                    layer.src ? (
                      <img
                        className="animation-preview-image"
                        src={layer.src}
                        alt={layer.name}
                        style={{
                          objectFit: layer.imageFit ?? "contain",
                          objectPosition: `${layer.imagePositionX ?? 50}% ${layer.imagePositionY ?? 50}%`
                        }}
                      />
                    ) : (
                      <span className="animation-preview-placeholder">Image</span>
                    )
                  ) : layer.kind === "shape" ? (
                    <span
                      className="animation-preview-shape"
                      style={{
                        background: backgroundFill,
                        border:
                          (layer.borderWidth ?? 0) > 0 && layer.borderColor !== "transparent"
                            ? `${Math.max(1, (layer.borderWidth ?? 0) * 0.5)}px solid ${layer.borderColor}`
                            : "none",
                        borderRadius:
                          layer.shapeType === "circle"
                            ? "999px"
                            : `${Math.max(0, (layer.cornerRadius ?? 0) * 0.45)}px`,
                        clipPath: shapeClipPath
                      }}
                    />
                  ) : (
                    <span className="animation-preview-placeholder">{layer.kind}</span>
                  )}
                </span>
              );
            })}
          </div>
          <span className="animation-preview-fade" aria-hidden>
            <span className="animation-preview-fade-pane top" />
            <span className="animation-preview-fade-pane left" />
            <span className="animation-preview-fade-pane right" />
            <span className="animation-preview-fade-pane bottom" />
          </span>
        </div>
      </div>
    </div>
  );
}

interface BeatSidePreviewProps {
  page: PocketPage;
  beat: MotionBeat;
  side: MotionBeatSide;
  isActive: boolean;
  selectedLayerId: string;
  selectedLayerIds: string[];
  onActivate: () => void;
  onSelectLayer: (layerId: string) => void;
  onUpdateBeatLayerState: (
    beatId: string,
    side: MotionBeatSide,
    layerId: string,
    updates: Partial<
      Pick<
        Layer,
        | "x"
        | "y"
        | "width"
        | "height"
        | "rotation"
        | "opacity"
        | "fontSize"
        | "lineHeight"
        | "letterSpacing"
        | "distort"
      >
    >
  ) => void;
}

function BeatSidePreview({
  page,
  beat,
  side,
  isActive,
  selectedLayerId,
  selectedLayerIds,
  onActivate,
  onSelectLayer,
  onUpdateBeatLayerState
}: BeatSidePreviewProps) {
  const outputRef = useRef<HTMLDivElement | null>(null);
  const interactionStateRef = useRef<{
    pointerId: number;
    layerId: string;
    mode: PreviewInteractionMode;
    handle?: ResizeHandle;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    startWidth: number;
    startHeight: number;
    startRotation: number;
    centerClientX: number;
    centerClientY: number;
    startAngleRad: number;
    historyKey: string;
  } | null>(null);

  const resolvedLayers = useMemo(
    () =>
      page.layers
        .map((layer) => resolvedLayerForSide(layer, beat, side))
        .sort((a, b) => a.zIndex - b.zIndex),
    [beat, page, side]
  );

  const canvasLayer = resolvedLayers.find((layer) => layer.kind === "canvas") ?? null;
  const visibleLayers = resolvedLayers.filter((layer) => layer.kind !== "canvas" && layer.visible);

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const dragState = interactionStateRef.current;
      const output = outputRef.current;
      if (!dragState || dragState.pointerId !== event.pointerId || !output) return;

      const deltaX = ((event.clientX - dragState.startClientX) / output.clientWidth) * 100;
      const deltaY = ((event.clientY - dragState.startClientY) / output.clientHeight) * 100;

      if (dragState.mode === "move") {
        onUpdateBeatLayerState(beat.id, side, dragState.layerId, {
          x: Number((dragState.startX + deltaX).toFixed(2)),
          y: Number((dragState.startY + deltaY).toFixed(2))
        }, { history: "coalesce", historyKey: dragState.historyKey });
        return;
      }

      if (dragState.mode === "resize") {
        let nextX = dragState.startX;
        let nextY = dragState.startY;
        let nextWidth = dragState.startWidth;
        let nextHeight = dragState.startHeight;

        switch (dragState.handle) {
          case "nw":
            nextX = dragState.startX + deltaX;
            nextY = dragState.startY + deltaY;
            nextWidth = dragState.startWidth - deltaX;
            nextHeight = dragState.startHeight - deltaY;
            break;
          case "ne":
            nextY = dragState.startY + deltaY;
            nextWidth = dragState.startWidth + deltaX;
            nextHeight = dragState.startHeight - deltaY;
            break;
          case "sw":
            nextX = dragState.startX + deltaX;
            nextWidth = dragState.startWidth - deltaX;
            nextHeight = dragState.startHeight + deltaY;
            break;
          case "se":
          default:
            nextWidth = dragState.startWidth + deltaX;
            nextHeight = dragState.startHeight + deltaY;
            break;
        }

        if (nextWidth < 4) {
          if (dragState.handle === "nw" || dragState.handle === "sw") {
            nextX -= 4 - nextWidth;
          }
          nextWidth = 4;
        }

        if (nextHeight < 4) {
          if (dragState.handle === "nw" || dragState.handle === "ne") {
            nextY -= 4 - nextHeight;
          }
          nextHeight = 4;
        }

        onUpdateBeatLayerState(beat.id, side, dragState.layerId, {
          x: Number(nextX.toFixed(2)),
          y: Number(nextY.toFixed(2)),
          width: Number(nextWidth.toFixed(2)),
          height: Number(nextHeight.toFixed(2))
        }, { history: "coalesce", historyKey: dragState.historyKey });
        return;
      }

      const angle = Math.atan2(
        event.clientY - dragState.centerClientY,
        event.clientX - dragState.centerClientX
      );
      const deltaAngle = ((angle - dragState.startAngleRad) * 180) / Math.PI;
      onUpdateBeatLayerState(beat.id, side, dragState.layerId, {
        rotation: Number((dragState.startRotation + deltaAngle).toFixed(2))
      }, { history: "coalesce", historyKey: dragState.historyKey });
    };

    const handlePointerUp = (event: PointerEvent) => {
      const dragState = interactionStateRef.current;
      if (!dragState || dragState.pointerId !== event.pointerId) return;
      interactionStateRef.current = null;
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [beat.id, onUpdateBeatLayerState, side]);

  const startInteraction = (
    event: React.PointerEvent<HTMLElement>,
    layer: Layer,
    mode: PreviewInteractionMode,
    handle?: ResizeHandle
  ) => {
    const output = outputRef.current;
    if (!output) return;

    const outputRect = output.getBoundingClientRect();
    const centerClientX = outputRect.left + ((layer.x + layer.width / 2) / 100) * outputRect.width;
    const centerClientY = outputRect.top + ((layer.y + layer.height / 2) / 100) * outputRect.height;

    interactionStateRef.current = {
      pointerId: event.pointerId,
      layerId: layer.id,
      mode,
      handle,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: layer.x,
      startY: layer.y,
      startWidth: layer.width,
      startHeight: layer.height,
      startRotation: layer.rotation,
      centerClientX,
      centerClientY,
      startAngleRad: Math.atan2(event.clientY - centerClientY, event.clientX - centerClientX),
      historyKey: crypto.randomUUID()
    };
  };

  return (
    <button
      type="button"
      className={`animation-beat-side ${isActive ? "active" : ""}`}
      onClick={onActivate}
    >
      <span className="animation-beat-side-label">{side === "start" ? "Start" : "Finish"}</span>
      <span
        className="animation-preview-stage"
        style={{ aspectRatio: aspectRatioValueFor(page) }}
      >
        {isActive ? (
          <span className="animation-preview-active-badge">
            Editing {side === "start" ? "start" : "finish"} pose
          </span>
        ) : null}
        <span className="animation-preview-workspace">
          <span
            className="animation-preview-output"
            ref={outputRef}
            style={{
              left: `${WORKSPACE_INSET}%`,
              top: `${WORKSPACE_INSET}%`,
              width: `${OUTPUT_SIZE}%`,
              height: `${OUTPUT_SIZE}%`
            }}
          >
            <span
              className="animation-preview-canvas"
              style={{ background: canvasLayer?.fill ?? canvasFillFor(page) }}
            />
            {visibleLayers.map((layer) => {
              const isSelected = selectedLayerIds.includes(layer.id);
              const isPrimarySelected = selectedLayerId === layer.id;
              const shapeClipPath = shapeClipPathFor(layer);
              const backgroundFill =
                layer.kind === "text"
                  ? withAlpha(layer.backgroundFill, layer.backgroundOpacity)
                  : layer.kind === "shape"
                    ? layer.fill ?? "#1f2937"
                    : "transparent";

              return (
                <span
                  key={layer.id}
                  className={`animation-preview-layer ${layer.kind} ${isSelected ? "selected" : ""} ${
                    isActive ? "interactive" : ""
                  }`}
                  style={{
                    left: `${layer.x}%`,
                    top: `${layer.y}%`,
                    width: `${layer.width}%`,
                    height: `${layer.height}%`,
                    transform: `rotate(${layer.rotation}deg)`,
                    opacity:
                      layer.kind === "text" || layer.kind === "image" || layer.kind === "shape"
                        ? (layer.opacity ?? 100) / 100
                        : 1
                  }}
                  onClick={(event) => {
                    event.stopPropagation();
                    onActivate();
                    onSelectLayer(layer.id);
                  }}
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    onActivate();
                    onSelectLayer(layer.id);

                    if (!isActive || layer.kind === "canvas" || layer.locked) return;

                    startInteraction(event, layer, "move");
                  }}
                >
                  {layer.kind === "text" ? (
                    <span
                      className="animation-preview-text"
                      style={{
                        color: layer.fill ?? "#0f172a",
                        background: backgroundFill,
                        fontFamily: cssFontFamilyValue(layer.fontFamily),
                        fontSize: `${Math.max(0.8, (layer.fontSize ?? 24) / 10)}cqw`,
                        fontWeight: layer.fontWeight ?? 600,
                        textAlign: layer.textAlign ?? "left",
                        lineHeight: String(layer.lineHeight ?? 1.2),
                        letterSpacing: `${(layer.letterSpacing ?? 0) / 20}cqw`,
                        WebkitTextStrokeColor:
                          layer.borderColor && layer.borderColor !== "transparent"
                            ? layer.borderColor
                            : "transparent",
                        WebkitTextStrokeWidth: `${Math.max(0, (layer.borderWidth ?? 0) / 26)}cqw`,
                        borderRadius: `${Math.max(0, (layer.backgroundRadius ?? 0) / 14)}cqw`,
                        filter:
                          (layer.distort ?? DEFAULT_TEXT_DISTORT) > 0
                            ? `blur(${Math.min(1.4, (layer.distort ?? DEFAULT_TEXT_DISTORT) * 0.06)}px)`
                            : "none"
                      }}
                    >
                      {layer.content}
                    </span>
                  ) : layer.kind === "image" ? (
                    layer.src ? (
                      <img
                        className="animation-preview-image"
                        src={layer.src}
                        alt={layer.name}
                        style={{
                          objectFit: layer.imageFit ?? "contain",
                          objectPosition: `${layer.imagePositionX ?? 50}% ${layer.imagePositionY ?? 50}%`
                        }}
                      />
                    ) : (
                      <span className="animation-preview-placeholder">Image</span>
                    )
                  ) : layer.kind === "shape" ? (
                    <span
                      className="animation-preview-shape"
                      style={{
                        background: backgroundFill,
                        border:
                          (layer.borderWidth ?? 0) > 0 && layer.borderColor !== "transparent"
                            ? `${Math.max(1, (layer.borderWidth ?? 0) * 0.5)}px solid ${layer.borderColor}`
                            : "none",
                        borderRadius:
                          layer.shapeType === "circle"
                            ? "999px"
                            : `${Math.max(0, (layer.cornerRadius ?? 0) * 0.45)}px`,
                        clipPath: shapeClipPath
                      }}
                    />
                  ) : (
                    <span className="animation-preview-placeholder">{layer.kind}</span>
                  )}
                  {isSelected ? <span className="animation-preview-selection" /> : null}
                  {isActive && isPrimarySelected && !layer.locked ? (
                    <span className="animation-preview-handles" aria-hidden>
                      {RESIZE_HANDLES.map((handle) => (
                        <span
                          key={handle}
                          className={`animation-preview-resize-handle ${handle}`}
                          onPointerDown={(event) => {
                            event.stopPropagation();
                            startInteraction(event, layer, "resize", handle);
                          }}
                        />
                      ))}
                      <span
                        className="animation-preview-rotate-handle"
                        onPointerDown={(event) => {
                          event.stopPropagation();
                          startInteraction(event, layer, "rotate");
                        }}
                      />
                    </span>
                  ) : null}
                </span>
              );
            })}
          </span>
          <span className="animation-preview-fade" aria-hidden>
            <span className="animation-preview-fade-pane top" />
            <span className="animation-preview-fade-pane left" />
            <span className="animation-preview-fade-pane right" />
            <span className="animation-preview-fade-pane bottom" />
          </span>
        </span>
      </span>
    </button>
  );
}

export function AnimationWorkspace({
  page,
  selectedLayerId,
  selectedLayerIds,
  activeBeatId,
  activeSide,
  onClose,
  onSelectBeat,
  onSelectSide,
  onSelectLayer,
  onUpdateBeatLayerState,
}: AnimationWorkspaceProps) {
  const beats = page.motionBeats ?? [];
  const activeBeat = beats.find((beat) => beat.id === activeBeatId) ?? beats[0] ?? null;

  if (!activeBeat) {
    return (
      <section className="animation-workspace empty">
        <div className="animation-workspace-header">
          <div>
            <h2>Animation workspace</h2>
            <p>Motion beats will show up here once the current slide has animation data.</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="animation-workspace">
      <div className="animation-workspace-header">
        <div>
          <h2>Animation workspace</h2>
          <p>
            Edit one transition at a time. Shared content stays linked; animation-aware styling and
            pose changes belong to the active side.
          </p>
        </div>
        <div className="animation-workspace-summary">
          <span>{beats.length} beat{beats.length === 1 ? "" : "s"}</span>
          <span>{selectedLayerId ? `Selected: ${selectedLayerId}` : "No layer selected"}</span>
          <button className="btn ghost" onClick={onClose}>
            Back to design
          </button>
        </div>
      </div>

      <div className="animation-beat-list">
        {beats.map((beat, index) => {
          const isActiveBeat = beat.id === activeBeat.id;
          const totalDuration = beats.reduce((sum, entry) => sum + entry.durationSec, 0);

          return (
            <article
              key={beat.id}
              className={`animation-beat-row ${isActiveBeat ? "active" : "collapsed"}`}
            >
              <header className="animation-beat-header">
                <div className="animation-beat-title">
                  <strong>Beat {index + 1}</strong>
                  {isActiveBeat ? <span className="animation-active-pill">Active</span> : null}
                </div>
                <div className="animation-beat-summary">
                  <span>{beat.durationSec.toFixed(1)}s</span>
                  <span>{EASING_OPTIONS.find((option) => option.value === beat.easing)?.label ?? beat.easing}</span>
                  <span>Total slide {totalDuration.toFixed(1)}s</span>
                </div>
              </header>

              <div className="animation-beat-previews">
                <BeatSidePreview
                  page={page}
                  beat={beat}
                  side="start"
                  isActive={isActiveBeat && activeSide === "start"}
                  selectedLayerId={selectedLayerId}
                  selectedLayerIds={selectedLayerIds}
                  onActivate={() => {
                    onSelectBeat(beat.id);
                    onSelectSide("start");
                  }}
                  onSelectLayer={onSelectLayer}
                  onUpdateBeatLayerState={onUpdateBeatLayerState}
                />
                <BeatSidePreview
                  page={page}
                  beat={beat}
                  side="finish"
                  isActive={isActiveBeat && activeSide === "finish"}
                  selectedLayerId={selectedLayerId}
                  selectedLayerIds={selectedLayerIds}
                  onActivate={() => {
                    onSelectBeat(beat.id);
                    onSelectSide("finish");
                  }}
                  onSelectLayer={onSelectLayer}
                  onUpdateBeatLayerState={onUpdateBeatLayerState}
                />
              </div>

              {!isActiveBeat ? (
                <div className="animation-collapsed-hint">
                  Click either side to expand this beat and edit the transition.
                </div>
              ) : null}
              {isActiveBeat ? (
                <div className="animation-beat-tip">
                  Drag to move. Corner handles resize. The top handle rotates the selected object.
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
