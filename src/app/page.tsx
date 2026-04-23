"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { HomeScreen } from "@/components/HomeScreen";
import {
  sampleProjects,
  templateLibrary,
  type Layer,
  type LayerKind,
  type PocketPage,
  type PocketProject,
  type ProjectNote,
  type ShapeType
} from "@/lib/mockData";
import { googleFontStylesheetHref, isGoogleFontFamily } from "@/lib/fontLibrary";

const makeId = () => `ps-${Math.random().toString(16).slice(2, 10)}`;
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
const IMAGE_IMPORT_PADDING = 20;
const MAX_HISTORY_ENTRIES = 50;

function makeCanvasLayer(layerSeed: string, fill: string): Layer {
  return {
    id: layerSeed,
    kind: "canvas",
    name: "Canvas",
    x: 0,
    y: 0,
    width: 100,
    height: 100,
    rotation: 0,
    visible: true,
    locked: true,
    zIndex: 0,
    fill
  };
}

function ensureCanvasLayer(page: PocketPage): PocketPage {
  const existingCanvas = page.layers.find((layer) => layer.kind === "canvas");
  const canvasFill = existingCanvas?.fill ?? page.background ?? "#ffffff";

  if (existingCanvas) {
    const normalizedCanvas: Layer = {
      ...existingCanvas,
      kind: "canvas",
      name: existingCanvas.name || "Canvas",
      x: existingCanvas.x ?? 0,
      y: existingCanvas.y ?? 0,
      width: existingCanvas.width ?? 100,
      height: existingCanvas.height ?? 100,
      rotation: existingCanvas.rotation ?? 0,
      visible: existingCanvas.visible ?? true,
      locked: existingCanvas.locked ?? true,
      zIndex: 0,
      fill: canvasFill
    };

  return {
    ...page,
    visible: page.visible ?? true,
    background: canvasFill,
    layers: [normalizedCanvas, ...page.layers.filter((layer) => layer.id !== existingCanvas.id).map((layer) => ({
      ...layer,
        zIndex: Math.max(layer.zIndex, 1)
      }))]
    };
  }

  return {
    ...page,
    visible: page.visible ?? true,
    background: canvasFill,
    layers: [makeCanvasLayer(`${page.id}-canvas`, canvasFill), ...page.layers.map((layer) => ({
      ...layer,
      zIndex: Math.max(layer.zIndex, 1)
    }))]
  };
}

function ensureCanvasLayerForProject(project: PocketProject): PocketProject {
  return {
    ...project,
    pages: project.pages.map(ensureCanvasLayer)
  };
}

function nextLayerIdFor(page: PocketPage, selectedLayerId?: string) {
  return (
    page.layers.find((layer) => layer.id === selectedLayerId)?.id ??
    page.layers.find((layer) => layer.kind === "canvas")?.id ??
    page.layers[0]?.id ??
    ""
  );
}

function ensureLayerIndex(page: PocketPage, selectedLayerId: string) {
  return page.layers.some((layer) => layer.id === selectedLayerId)
    ? selectedLayerId
    : page.layers.find((layer) => layer.kind === "canvas")?.id ?? "";
}

function canvasLayerIdFor(page: PocketPage) {
  return page.layers.find((layer) => layer.kind === "canvas")?.id ?? "";
}

function normalizeSelectedLayerIds(page: PocketPage, selectedLayerIds: string[]) {
  const validLayerIds = selectedLayerIds.filter((layerId) =>
    page.layers.some((layer) => layer.id === layerId)
  );

  if (validLayerIds.length > 0) return validLayerIds;

  const fallbackCanvasId = canvasLayerIdFor(page);
  return fallbackCanvasId ? [fallbackCanvasId] : [];
}

function groupedLayerIdsFor(page: PocketPage, layerId: string) {
  const targetLayer = page.layers.find((layer) => layer.id === layerId);
  if (!targetLayer || targetLayer.kind === "canvas") return [];
  if (!targetLayer.groupId) return [layerId];

  return page.layers
    .filter((layer) => layer.kind !== "canvas" && layer.groupId === targetLayer.groupId)
    .sort((a, b) => a.zIndex - b.zIndex)
    .map((layer) => layer.id);
}

function expandSelectionWithGroups(page: PocketPage, layerIds: string[]) {
  const expandedIds = new Set<string>();

  layerIds.forEach((layerId) => {
    groupedLayerIdsFor(page, layerId).forEach((groupedLayerId) => {
      expandedIds.add(groupedLayerId);
    });
  });

  return page.layers
    .filter((layer) => layer.kind !== "canvas" && expandedIds.has(layer.id))
    .sort((a, b) => a.zIndex - b.zIndex)
    .map((layer) => layer.id);
}

function fullySelectedGroupIdFor(page: PocketPage, selectedLayerIds: string[]) {
  const selectedLayers = nonCanvasLayersForSelection(page, selectedLayerIds);
  if (selectedLayers.length === 0) return null;

  const groupIds = Array.from(
    new Set(selectedLayers.map((layer) => layer.groupId).filter((groupId): groupId is string => Boolean(groupId)))
  );

  if (groupIds.length !== 1) return null;

  const [groupId] = groupIds;
  const groupMemberIds = page.layers
    .filter((layer) => layer.kind !== "canvas" && layer.groupId === groupId)
    .map((layer) => layer.id);

  if (
    groupMemberIds.length > 0 &&
    groupMemberIds.length === selectedLayers.length &&
    groupMemberIds.every((layerId) => selectedLayerIds.includes(layerId))
  ) {
    return groupId;
  }

  return null;
}

function nonCanvasLayersForSelection(page: PocketPage, selectedLayerIds: string[]) {
  return selectedLayerIds
    .map((layerId) => page.layers.find((layer) => layer.id === layerId))
    .filter((layer): layer is Layer => Boolean(layer) && layer.kind !== "canvas");
}

function nextZIndex(page: PocketPage) {
  return page.layers.reduce((max, layer) => Math.max(max, layer.zIndex), -1) + 1;
}

const fallbackPage: PocketPage = {
  id: "empty-page",
  name: "Empty page",
  aspect: "16:9",
  durationSec: 1,
  background: "#f8fafc",
  visible: true,
  layers: [makeCanvasLayer("empty-page-canvas", "#f8fafc")]
};

interface PageLocation {
  sectionIndex: number;
  itemIndex: number;
}

interface EditorSnapshot {
  projects: PocketProject[];
  activeProjectId: string;
  selectedPageId: string;
  selectedLayerId: string;
  selectedLayerIds: string[];
  playheadSeconds: number;
}

interface HistoryUpdateOptions {
  history?: "push" | "coalesce";
  historyKey?: string;
}

function cloneEditorSnapshot(snapshot: EditorSnapshot): EditorSnapshot {
  if (typeof structuredClone === "function") {
    return structuredClone(snapshot);
  }

  return JSON.parse(JSON.stringify(snapshot)) as EditorSnapshot;
}

function clampToRange(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function editorCanvasSizeFor(aspect: PocketPage["aspect"]) {
  if (aspect === "4:3") return { width: 1200, height: 900 };
  if (aspect === "1:1") return { width: 1080, height: 1080 };
  return { width: 1600, height: 900 };
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("Unable to read image file"));
    reader.readAsDataURL(file);
  });
}

function loadImageDimensions(src: string) {
  return new Promise<{ width: number; height: number }>((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => reject(new Error("Unable to load imported image"));
    image.src = src;
  });
}

function buildOrderedPages(project: PocketProject): PocketPage[] {
  const byId = new Map(project.pages.map((page) => [page.id, page] as const));
  const orderedPageIds = project.sections.flatMap((section) => section.pageIds);
  const orderedFromSections = orderedPageIds
    .map((pageId) => byId.get(pageId))
    .filter((page): page is PocketPage => Boolean(page));

  const orphans = project.pages.filter((page) => !orderedPageIds.includes(page.id));
  return [...orderedFromSections, ...orphans];
}

function findPageLocation(
  project: PocketProject,
  pageId: string
): PageLocation | null {
  for (let sectionIndex = 0; sectionIndex < project.sections.length; sectionIndex++) {
    const section = project.sections[sectionIndex];
    const itemIndex = section.pageIds.indexOf(pageId);
    if (itemIndex >= 0) {
      return { sectionIndex, itemIndex };
    }
  }
  return null;
}

function movePageInSections(project: PocketProject, sourcePageId: string, targetPageId: string | null): PocketProject {
  if (sourcePageId === targetPageId) return project;

  const sourceLocation = findPageLocation(project, sourcePageId);
  if (!sourceLocation) return project;

  const targetLocation = targetPageId === null ? null : findPageLocation(project, targetPageId);
  if (targetPageId && !targetLocation) return project;

  const nextSections = project.sections.map((section) => ({
    ...section,
    pageIds: [...section.pageIds]
  }));

  const sourceSection = nextSections[sourceLocation.sectionIndex];
  sourceSection.pageIds.splice(sourceLocation.itemIndex, 1);

  const fallbackIndex = nextSections.length - 1;
  const fallbackTargetSection = nextSections[fallbackIndex];

  const targetSectionIndex = targetLocation ? targetLocation.sectionIndex : fallbackIndex;
  const targetSection = targetLocation
    ? nextSections[targetLocation.sectionIndex]
    : fallbackTargetSection;

  if (!targetSection) {
    return {
      ...project,
      pages: [...project.pages],
      sections: nextSections
    };
  }

  let targetInsertIndex = targetLocation ? targetLocation.itemIndex : targetSection.pageIds.length;

  if (targetLocation && targetLocation.sectionIndex === sourceLocation.sectionIndex) {
    const adjusted =
      sourceLocation.itemIndex < targetLocation.itemIndex
        ? targetLocation.itemIndex - 1
        : targetLocation.itemIndex;
    targetInsertIndex = Math.max(0, adjusted);
  }

  targetSection.pageIds.splice(targetInsertIndex, 0, sourcePageId);

  const orderedPageIds = nextSections.flatMap((section) => section.pageIds);
  const byId = new Map(project.pages.map((page) => [page.id, page] as const));
  const orderedPages = orderedPageIds
    .map((pageId) => byId.get(pageId))
    .filter((page): page is PocketPage => Boolean(page));
  const remaining = project.pages.filter((page) => !orderedPageIds.includes(page.id));

  return {
    ...project,
    sections: nextSections,
    pages: [...orderedPages, ...remaining]
  };
}

function buildTimelineSegments(pages: PocketPage[]) {
  let cursor = 0;
  return pages.map((page) => {
    const segment = {
      pageId: page.id,
      start: cursor,
      end: cursor + page.durationSec
    };
    cursor = segment.end;
    return segment;
  });
}

function isPageVisible(page: PocketPage) {
  return page.visible !== false;
}

function pageIdAtTime(segments: ReturnType<typeof buildTimelineSegments>, seconds: number): string | null {
  if (segments.length === 0) return null;
  if (seconds <= segments[0].start) return segments[0].pageId;

  return (
    segments.find((entry) => seconds >= entry.start && seconds < entry.end)?.pageId ??
    segments[segments.length - 1]?.pageId ??
    null
  );
}

function buildPageStartMap(segments: ReturnType<typeof buildTimelineSegments>) {
  const startById = new Map<string, number>();
  for (const segment of segments) {
    startById.set(segment.pageId, segment.start);
  }
  return startById;
}

type PageMotionBeat = NonNullable<PocketPage["motionBeats"]>[number];
type PageMotionBeatSide = "start" | "finish";
type LayerMotionUpdates = Partial<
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
>;

function makeMotionBeatId() {
  return `beat-${crypto.randomUUID()}`;
}

function cloneMotionOverrides(state: PageMotionBeat["start"]) {
  return Object.fromEntries(
    Object.entries(state).map(([layerId, values]) => [layerId, { ...values }])
  );
}

function defaultMotionBeatFor(page: PocketPage): PageMotionBeat {
  return {
    id: makeMotionBeatId(),
    durationSec: Math.max(0.8, Number((page.durationSec || 1).toFixed(1))),
    easing: "ease-out",
    start: {},
    finish: {}
  };
}

function totalMotionBeatDuration(page: PocketPage, beats: PageMotionBeat[]) {
  const total = beats.reduce((sum, beat) => sum + Math.max(0.2, beat.durationSec), 0);
  return Number((total || page.durationSec || 1).toFixed(1));
}

function normalizeMotionBeats(page: PocketPage) {
  return page.motionBeats?.length ? page.motionBeats : [defaultMotionBeatFor(page)];
}

function updateMotionBeatLayerState(
  beat: PageMotionBeat,
  side: PageMotionBeatSide,
  layer: Layer,
  updates: LayerMotionUpdates
) {
  const current = beat[side][layer.id] ?? {};
  const merged = { ...current, ...updates };
  const nextLayerState: Record<string, number> = {};

  (
    [
      "x",
      "y",
      "width",
      "height",
      "rotation",
      "opacity",
      "fontSize",
      "lineHeight",
      "letterSpacing",
      "distort"
    ] as Array<keyof LayerMotionUpdates>
  ).forEach((key) => {
    const value = merged[key];
    const baseValue = layer[key] as number | undefined;

    if (typeof value === "number" && value !== baseValue) {
      nextLayerState[key] = value;
    }
  });

  const nextSideState = { ...beat[side] };

  if (Object.keys(nextLayerState).length) {
    nextSideState[layer.id] = nextLayerState;
  } else {
    delete nextSideState[layer.id];
  }

  return {
    ...beat,
    [side]: nextSideState
  };
}

export default function Home() {
  const [mode, setMode] = useState<"home" | "editor">("home");
  const [projects, setProjects] = useState<PocketProject[]>(() =>
    sampleProjects.map(ensureCanvasLayerForProject)
  );
  const [activeProjectId, setActiveProjectId] = useState<string>(sampleProjects[0].id);
  const [selectedPageId, setSelectedPageId] = useState<string>(
    sampleProjects[0].sections[0]?.pageIds?.[0] ?? ""
  );
  const [selectedLayerId, setSelectedLayerId] = useState<string>("");
  const [selectedLayerIds, setSelectedLayerIds] = useState<string[]>([]);
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [bottomStripOpen, setBottomStripOpen] = useState(true);
  const [showTemplateChooser, setShowTemplateChooser] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [isSaved, setIsSaved] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [playheadSeconds, setPlayheadSeconds] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const projectsRef = useRef(projects);
  const activeProjectIdRef = useRef(activeProjectId);
  const selectedPageIdRef = useRef(selectedPageId);
  const selectedLayerIdRef = useRef(selectedLayerId);
  const selectedLayerIdsRef = useRef(selectedLayerIds);
  const playheadSecondsRef = useRef(playheadSeconds);
  const undoStackRef = useRef<EditorSnapshot[]>([]);
  const redoStackRef = useRef<EditorSnapshot[]>([]);
  const historyCoalesceKeyRef = useRef<string | null>(null);
  const copiedLayerRef = useRef<Layer[]>([]);
  const [historyAvailability, setHistoryAvailability] = useState({
    canUndo: false,
    canRedo: false
  });

  projectsRef.current = projects;
  activeProjectIdRef.current = activeProjectId;
  selectedPageIdRef.current = selectedPageId;
  selectedLayerIdRef.current = selectedLayerId;
  selectedLayerIdsRef.current = selectedLayerIds;
  playheadSecondsRef.current = playheadSeconds;

  const activeProject = useMemo(
    () => projects.find((project) => project.id === activeProjectId) ?? sampleProjects[0],
    [projects, activeProjectId]
  );

  const orderedPages = useMemo(() => buildOrderedPages(activeProject), [activeProject]);

  const normalizedOrderedPages = useMemo(() => orderedPages.map(ensureCanvasLayer), [orderedPages]);
  const timelinePages = useMemo(
    () => normalizedOrderedPages.filter(isPageVisible),
    [normalizedOrderedPages]
  );
  const activeGoogleFonts = useMemo(
    () =>
      Array.from(
        new Set(
          normalizedOrderedPages.flatMap((page) =>
            page.layers
              .filter((layer) => layer.kind === "text" && isGoogleFontFamily(layer.fontFamily))
              .map((layer) => layer.fontFamily as string)
          )
        )
      ),
    [normalizedOrderedPages]
  );

  const selectedPage = useMemo(
    () =>
      normalizedOrderedPages.find((page) => page.id === selectedPageId) ??
      normalizedOrderedPages[0] ??
      fallbackPage,
    [normalizedOrderedPages, selectedPageId]
  );

  const selectedLayer = useMemo(
    () =>
      selectedPage.layers.find((layer) => layer.id === selectedLayerId) ??
      selectedPage.layers.find((layer) => layer.kind === "canvas") ??
      null,
    [selectedLayerId, selectedPage]
  );

  const timelineSegments = useMemo(() => buildTimelineSegments(timelinePages), [timelinePages]);

  const totalDuration = useMemo(
    () => timelineSegments.reduce((sum, segment) => sum + (segment.end - segment.start), 0),
    [timelineSegments]
  );

  const pageStartMap = useMemo(() => buildPageStartMap(timelineSegments), [timelineSegments]);

  useEffect(() => {
    if (orderedPages.length === 0) {
      setSelectedPageId("");
      setPlayheadSeconds(0);
      setIsPlaying(false);
      return;
    }

    if (!orderedPages.some((page) => page.id === selectedPageId)) {
      setSelectedPageId(orderedPages[0].id);
      setPlayheadSeconds(0);
      setIsPlaying(false);
    }
  }, [orderedPages, selectedPageId]);

  const selectedPageStart = useMemo(() => {
    if (!selectedPage) return null;
    return pageStartMap.get(selectedPage.id) ?? null;
  }, [selectedPage, pageStartMap]);

  useEffect(() => {
    if (!selectedPage) return;
    if (selectedPageStart === null) return;
    if (
      playheadSeconds < selectedPageStart ||
      playheadSeconds >= selectedPageStart + selectedPage.durationSec
    ) {
      setPlayheadSeconds(selectedPageStart);
    }
  }, [selectedPage?.id, selectedPageStart, selectedPage?.durationSec, playheadSeconds]);

  useEffect(() => {
    if (!isPlaying || totalDuration <= 0) return;

    const interval = window.setInterval(() => {
      setPlayheadSeconds((current) => {
        const next = Number((current + 0.1).toFixed(1));

        if (next >= totalDuration) {
          const firstPageId = timelinePages[0]?.id ?? "";
          if (firstPageId) {
            setSelectedPageId(firstPageId);
          }
          setIsPlaying(false);
          return 0;
        }

        const nextPageId = pageIdAtTime(timelineSegments, next);
        if (nextPageId && nextPageId !== selectedPageId) {
          setSelectedPageId(nextPageId);
        }

        return next;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [isPlaying, totalDuration, timelinePages, timelineSegments, selectedPageId]);

  const buildEditorSnapshot = (
    snapshotProjects: PocketProject[] = projectsRef.current
  ): EditorSnapshot =>
    cloneEditorSnapshot({
      projects: snapshotProjects,
      activeProjectId: activeProjectIdRef.current,
      selectedPageId: selectedPageIdRef.current,
      selectedLayerId: selectedLayerIdRef.current,
      selectedLayerIds: selectedLayerIdsRef.current,
      playheadSeconds: playheadSecondsRef.current
    });

  const pushUndoSnapshot = (snapshot: EditorSnapshot) => {
    undoStackRef.current.push(snapshot);
    if (undoStackRef.current.length > MAX_HISTORY_ENTRIES) {
      undoStackRef.current.shift();
    }
  };

  const pushRedoSnapshot = (snapshot: EditorSnapshot) => {
    redoStackRef.current.push(snapshot);
    if (redoStackRef.current.length > MAX_HISTORY_ENTRIES) {
      redoStackRef.current.shift();
    }
  };

  const syncHistoryAvailability = () => {
    setHistoryAvailability({
      canUndo: undoStackRef.current.length > 0,
      canRedo: redoStackRef.current.length > 0
    });
  };

  const applyEditorSnapshot = (snapshot: EditorSnapshot) => {
    setProjects(snapshot.projects);
    setActiveProjectId(snapshot.activeProjectId);
    setSelectedPageId(snapshot.selectedPageId);
    setSelectedLayerId(snapshot.selectedLayerId);
    setSelectedLayerIds(snapshot.selectedLayerIds);
    setPlayheadSeconds(snapshot.playheadSeconds);
    setIsPlaying(false);
  };

  const updateActiveProject = (
    updater: (project: PocketProject) => PocketProject,
    options?: HistoryUpdateOptions
  ) => {
    const historyMode = options?.history ?? "push";
    const historyKey = options?.historyKey ?? null;

    if (historyMode === "coalesce" && historyKey) {
      if (historyCoalesceKeyRef.current !== historyKey) {
        pushUndoSnapshot(buildEditorSnapshot());
        historyCoalesceKeyRef.current = historyKey;
      }
    } else {
      pushUndoSnapshot(buildEditorSnapshot());
      historyCoalesceKeyRef.current = null;
    }

    redoStackRef.current = [];
    syncHistoryAvailability();
    setProjects((currentProjects) =>
      currentProjects.map((project) =>
        project.id === activeProjectIdRef.current
          ? ensureCanvasLayerForProject(updater(project))
          : project
      )
    );
    setIsSaved(false);
  };

  const handleUndo = () => {
    const previousSnapshot = undoStackRef.current.pop();
    if (!previousSnapshot) return;

    historyCoalesceKeyRef.current = null;
    pushRedoSnapshot(buildEditorSnapshot());
    syncHistoryAvailability();
    applyEditorSnapshot(previousSnapshot);
    setIsSaved(false);
  };

  const handleRedo = () => {
    const nextSnapshot = redoStackRef.current.pop();
    if (!nextSnapshot) return;

    historyCoalesceKeyRef.current = null;
    pushUndoSnapshot(buildEditorSnapshot());
    syncHistoryAvailability();
    applyEditorSnapshot(nextSnapshot);
    setIsSaved(false);
  };

  useEffect(() => {
    const nextPage = selectedPage;
    if (!nextPage) return;
    const nextSelectedLayerIds = normalizeSelectedLayerIds(nextPage, selectedLayerIds);
    const nextSelectedLayerId = nextSelectedLayerIds.includes(selectedLayerId)
      ? selectedLayerId
      : ensureLayerIndex(nextPage, nextSelectedLayerIds[nextSelectedLayerIds.length - 1] ?? "");

    if (nextSelectedLayerIds.join("|") !== selectedLayerIds.join("|")) {
      setSelectedLayerIds(nextSelectedLayerIds);
    }

    if (nextSelectedLayerId !== selectedLayerId) {
      setSelectedLayerId(nextSelectedLayerId);
    }
  }, [selectedLayerId, selectedLayerIds, selectedPage?.id, selectedPage?.layers]);

  useEffect(() => {
    if (typeof document === "undefined") return;

    const activeFontSet = new Set(activeGoogleFonts);
    const existingLinks = Array.from(
      document.head.querySelectorAll<HTMLLinkElement>("link[data-pocket-google-font='true']")
    );

    for (const link of existingLinks) {
      const family = link.dataset.fontFamily ?? "";
      if (!activeFontSet.has(family)) {
        link.remove();
      }
    }

    for (const family of activeGoogleFonts) {
      const id = `pocket-google-font-${family.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
      let link = document.getElementById(id) as HTMLLinkElement | null;

      if (!link) {
        link = document.createElement("link");
        link.id = id;
        link.rel = "stylesheet";
        link.dataset.pocketGoogleFont = "true";
        link.dataset.fontFamily = family;
        document.head.appendChild(link);
      }

      link.href = googleFontStylesheetHref(family);
    }
  }, [activeGoogleFonts]);

  const handleOpenProject = (projectId: string) => {
    setActiveProjectId(projectId);
    const project = projects.find((item) => item.id === projectId);
    if (project) {
      const firstPage = project.sections[0]?.pageIds?.[0] ?? project.pages[0]?.id;
      setSelectedPageId(firstPage ?? "");
      setPlayheadSeconds(0);
      setIsPlaying(false);
    }
    setMode("editor");
  };

  const handleOpenTemplate = () => setShowTemplateChooser(true);

  const handleCreateFromTemplate = (templateId: string) => {
    const template = templateLibrary.find((item) => item.id === templateId);
    if (!template || !activeProject || !selectedPage) return;

    const newLayer: Layer = {
      id: makeId(),
      kind: "text",
      name: `Template block (${template.name})`,
      x: 8,
      y: 18,
      width: 84,
      height: 20,
      rotation: 0,
      visible: true,
      locked: false,
      zIndex: nextZIndex(selectedPage),
      content: `A fresh ${template.name.toLowerCase()} scene. Replace this text.`,
      fill: "#0f172a",
      fontFamily: DEFAULT_TEXT_FONT,
      fontSize: DEFAULT_TEXT_SIZE,
      fontWeight: DEFAULT_TEXT_WEIGHT,
      textAlign: DEFAULT_TEXT_ALIGN,
      lineHeight: DEFAULT_TEXT_LINE_HEIGHT,
      letterSpacing: DEFAULT_TEXT_LETTER_SPACING,
      backgroundFill: DEFAULT_TEXT_BACKGROUND_FILL,
      backgroundOpacity: DEFAULT_TEXT_BACKGROUND_OPACITY,
      backgroundRadius: DEFAULT_TEXT_BACKGROUND_RADIUS,
      opacity: DEFAULT_TEXT_OPACITY,
      borderColor: DEFAULT_TEXT_BORDER_COLOR,
      borderWidth: DEFAULT_TEXT_BORDER_WIDTH
    };

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) =>
        page.id === selectedPage.id
          ? {
              ...page,
              layers: [...page.layers, { ...newLayer, zIndex: nextZIndex(page) }],
              aspect: template.defaultAspect
            }
          : page
      )
    }));

    setSelectedLayerId(newLayer.id);
    setShowTemplateChooser(false);
  };

  const handleRenamePage = (pageId: string, title: string) => {
    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) => (page.id === pageId ? { ...page, name: title || page.name } : page))
    }));
  };

  const handleAddPage = (projectId: string) => {
    const newPageId = makeId();
    const newCanvasId = `${newPageId}-canvas`;
    const newPage: PocketPage = {
      id: newPageId,
      name: `Slide ${Math.floor(Math.random() * 1000)}`,
      aspect: "16:9",
      durationSec: 8,
      background: "#ffffff",
      visible: true,
      layers: [makeCanvasLayer(newCanvasId, "#ffffff")]
    };

    updateActiveProject((project) => {
      const section = project.sections[0] ?? { id: makeId(), name: "General", pageIds: [] };
      const sections = project.sections.length
        ? project.sections.map((item, index) =>
            index === 0 ? { ...item, pageIds: [...item.pageIds, newPage.id] } : item
          )
        : [{ ...section, pageIds: [newPage.id] }];
      return {
        ...project,
        sections,
        pages: [...project.pages, newPage]
      };
    });

    setSelectedPageId(newPage.id);
    setSelectedLayerId(newCanvasId);
  };

  const handleTogglePageVisible = (pageId: string) => {
    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) =>
        page.id === pageId ? { ...page, visible: page.visible === false } : page
      )
    }));

    setIsPlaying(false);
  };

  const handleSelectPage = (pageId: string) => {
    setSelectedPageId(pageId);
    const nextPage = orderedPages.find((page) => page.id === pageId);
    const nextSelectedLayerId = nextPage
      ? nextLayerIdFor(nextPage, nextPage.layers.find((layer) => layer.kind === "canvas")?.id)
      : "";
    setSelectedLayerId(nextSelectedLayerId);
    setSelectedLayerIds(nextSelectedLayerId ? [nextSelectedLayerId] : []);
    const nextStart = pageStartMap.get(pageId);
    if (nextStart !== undefined) {
      setPlayheadSeconds(nextStart);
      setIsPlaying(false);
    }
  };

  const handleSelectLayer = (
    layerId: string,
    options?: { additive?: boolean; preserveSelection?: boolean }
  ) => {
    if (!selectedPage) return;

    const targetLayer = selectedPage.layers.find((layer) => layer.id === layerId);
    if (!targetLayer) return;
    const targetSelectionIds =
      targetLayer.kind === "canvas" ? [layerId] : expandSelectionWithGroups(selectedPage, [layerId]);

    if (options?.preserveSelection && selectedLayerIds.includes(layerId)) {
      setSelectedLayerId(layerId);
      return;
    }

    if (!options?.additive || targetLayer.kind === "canvas") {
      setSelectedLayerId(layerId);
      setSelectedLayerIds(targetSelectionIds);
      return;
    }

    const nextSelectionBase = nonCanvasLayersForSelection(selectedPage, selectedLayerIds).map(
      (layer) => layer.id
    );

    if (targetSelectionIds.every((id) => nextSelectionBase.includes(id))) {
      const nextSelectedLayerIds = nextSelectionBase.filter((id) => !targetSelectionIds.includes(id));
      const fallbackLayerId = nextSelectedLayerIds[nextSelectedLayerIds.length - 1] ?? layerId;
      setSelectedLayerIds(nextSelectedLayerIds.length > 0 ? nextSelectedLayerIds : [layerId]);
      setSelectedLayerId(
        nextSelectedLayerIds.length > 0
          ? selectedLayerId === layerId
            ? fallbackLayerId
            : selectedLayerId
          : layerId
      );
      return;
    }

    setSelectedLayerId(layerId);
    setSelectedLayerIds(
      [...nextSelectionBase, ...targetSelectionIds].filter(
        (selectedId, index, source) => source.indexOf(selectedId) === index
      )
    );
  };

  const handleSelectLayers = (layerIds: string[], options?: { additive?: boolean }) => {
    if (!selectedPage) return;

    const orderedLayerIds = expandSelectionWithGroups(selectedPage, layerIds);

    if (options?.additive) {
      const nextLayerIds = [
        ...nonCanvasLayersForSelection(selectedPage, selectedLayerIds).map((layer) => layer.id),
        ...orderedLayerIds
      ].filter((layerId, index, source) => source.indexOf(layerId) === index);

      if (nextLayerIds.length === 0) return;

      setSelectedLayerIds(nextLayerIds);
      setSelectedLayerId(nextLayerIds[nextLayerIds.length - 1] ?? "");
      return;
    }

    const fallbackCanvasId = canvasLayerIdFor(selectedPage);
    const nextLayerIds =
      orderedLayerIds.length > 0 ? orderedLayerIds : fallbackCanvasId ? [fallbackCanvasId] : [];
    setSelectedLayerIds(nextLayerIds);
    setSelectedLayerId(nextLayerIds[nextLayerIds.length - 1] ?? "");
  };

  const handleAddLayer = (kind: LayerKind, options?: { shapeType?: ShapeType }) => {
    const shapeType = options?.shapeType ?? "square";
    const nextLayer: Layer = {
      id: makeId(),
      kind,
      name:
        kind === "text"
          ? "New text"
          : kind === "image"
            ? "Image"
            : kind === "video"
              ? "Video"
              : shapeType.charAt(0).toUpperCase() + shapeType.slice(1),
      x: 14,
      y: 24,
      width:
        kind === "text"
          ? 36
          : kind === "shape"
            ? shapeType === "triangle"
              ? 22
              : shapeType === "hexagon" || shapeType === "octagon"
                ? 20
                : 18
            : 42,
      height:
        kind === "text"
          ? 12
          : kind === "shape"
            ? shapeType === "triangle"
              ? 20
              : 18
            : 24,
      rotation: 0,
      visible: true,
      locked: false,
      zIndex: nextZIndex(selectedPage),
      fill: kind === "text" ? "#0f172a" : kind === "shape" ? "#1f2937" : "#ffffff",
      fontFamily: kind === "text" ? DEFAULT_TEXT_FONT : undefined,
      fontSize: kind === "text" ? DEFAULT_TEXT_SIZE : undefined,
      fontWeight: kind === "text" ? DEFAULT_TEXT_WEIGHT : undefined,
      textAlign: kind === "text" ? DEFAULT_TEXT_ALIGN : undefined,
      lineHeight: kind === "text" ? DEFAULT_TEXT_LINE_HEIGHT : undefined,
      letterSpacing: kind === "text" ? DEFAULT_TEXT_LETTER_SPACING : undefined,
      backgroundFill: kind === "text" ? DEFAULT_TEXT_BACKGROUND_FILL : undefined,
      backgroundOpacity: kind === "text" ? DEFAULT_TEXT_BACKGROUND_OPACITY : undefined,
      backgroundRadius: kind === "text" ? DEFAULT_TEXT_BACKGROUND_RADIUS : undefined,
      opacity:
        kind === "text"
          ? DEFAULT_TEXT_OPACITY
          : kind === "image"
            ? DEFAULT_IMAGE_OPACITY
          : kind === "shape"
            ? DEFAULT_SHAPE_OPACITY
            : undefined,
      borderColor:
        kind === "text"
          ? DEFAULT_TEXT_BORDER_COLOR
          : kind === "shape"
            ? DEFAULT_SHAPE_BORDER_COLOR
            : undefined,
      borderWidth:
        kind === "text"
          ? DEFAULT_TEXT_BORDER_WIDTH
          : kind === "shape"
            ? DEFAULT_SHAPE_BORDER_WIDTH
            : undefined,
      cornerRadius:
        kind === "shape"
            ? DEFAULT_SHAPE_RADIUS
            : undefined,
      distort: kind === "shape" ? DEFAULT_SHAPE_DISTORT : undefined,
      shapeType: kind === "shape" ? shapeType : undefined,
      content: kind === "text" ? "Double-click to edit" : undefined,
      imageFit: kind === "image" ? "fit" : undefined,
      imagePositionX: kind === "image" ? 50 : undefined,
      imagePositionY: kind === "image" ? 50 : undefined,
      src:
        kind === "image"
          ? "https://images.unsplash.com/photo-1432821596592-e2c18b78144f?auto=format&fit=crop&w=900&q=60"
          : undefined
    };

    if (!selectedPage) return;

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) =>
        page.id === selectedPage.id
          ? {
              ...page,
              layers: [...page.layers, nextLayer]
            }
            : page
      )
    }));

    setSelectedLayerId(nextLayer.id);
    setSelectedLayerIds([nextLayer.id]);
  };

  const handleImportImage = async (file: File) => {
    if (!selectedPage || !file.type.startsWith("image/")) return;

    const targetPage = selectedPage;
    const targetPageId = targetPage.id;

    try {
      const src = await readFileAsDataUrl(file);
      const { width: naturalWidth, height: naturalHeight } = await loadImageDimensions(src);
      const canvasSize = editorCanvasSizeFor(targetPage.aspect);
      const availableWidth = Math.max(1, canvasSize.width - IMAGE_IMPORT_PADDING);
      const availableHeight = Math.max(1, canvasSize.height - IMAGE_IMPORT_PADDING);
      const scale = Math.min(1, availableWidth / naturalWidth, availableHeight / naturalHeight);
      const placedWidthPercent = clampToRange((naturalWidth * scale / canvasSize.width) * 100, 1, 100);
      const placedHeightPercent = clampToRange((naturalHeight * scale / canvasSize.height) * 100, 1, 100);
      const nextLayerId = makeId();
      const layerName = file.name.replace(/\.[^/.]+$/, "") || "Image";
      const imageLayerBase: Layer = {
        id: nextLayerId,
        kind: "image",
        name: layerName,
        x: clampToRange((100 - placedWidthPercent) / 2, 0, 99),
        y: clampToRange((100 - placedHeightPercent) / 2, 0, 99),
        width: placedWidthPercent,
        height: placedHeightPercent,
        rotation: 0,
        visible: true,
        locked: false,
        zIndex: nextZIndex(targetPage),
        opacity: DEFAULT_IMAGE_OPACITY,
        imageFit: "fit",
        imagePositionX: 50,
        imagePositionY: 50,
        src
      };

      updateActiveProject((project) => ({
        ...project,
        pages: project.pages.map((page) =>
          page.id === targetPageId
            ? {
                ...page,
                layers: [
                  ...page.layers,
                  {
                    ...imageLayerBase,
                    zIndex: nextZIndex(page)
                  }
                ]
              }
            : page
        )
      }));

      setSelectedLayerId(nextLayerId);
      setSelectedLayerIds([nextLayerId]);
    } catch (error) {
      console.error("Pocket image import failed", error);
    }
  };

  const handleReplaceImage = async (layerId: string, file: File) => {
    if (!selectedPage || !file.type.startsWith("image/")) return;

    const targetPage = selectedPage;
    const targetLayer = targetPage.layers.find(
      (layer) => layer.id === layerId && layer.kind === "image"
    );
    if (!targetLayer) return;

    try {
      const src = await readFileAsDataUrl(file);

      updateActiveProject((project) => ({
        ...project,
        pages: project.pages.map((page) =>
          page.id === targetPage.id
            ? {
                ...page,
                layers: page.layers.map((layer) =>
                  layer.id === layerId && layer.kind === "image"
                    ? {
                        ...layer,
                        src
                      }
                    : layer
                )
              }
            : page
        )
      }));

      setSelectedLayerId(layerId);
      setSelectedLayerIds([layerId]);
    } catch (error) {
      console.error("Pocket image replace failed", error);
    }
  };

  const handleUpdateLayerName = (name: string, layerId?: string) => {
    if (!selectedPage) return;
    const targetLayerId = layerId ?? selectedLayer?.id;
    if (!targetLayerId) return;

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) =>
        page.id === selectedPage.id
          ? {
              ...page,
              layers: page.layers.map((layer) =>
                layer.id === targetLayerId ? { ...layer, name } : layer
              )
            }
          : page
      )
    }));
  };

  const handleUpdateLayerContent = (content: string, layerId?: string) => {
    if (!selectedPage) return;
    const targetLayerId = layerId ?? selectedLayer?.id;
    if (!targetLayerId) return;

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) =>
        page.id === selectedPage.id
          ? {
              ...page,
              layers: page.layers.map((layer) =>
                layer.id === targetLayerId ? { ...layer, content } : layer
              )
            }
          : page
      )
    }));
  };

  const handleUpdateLayerStyle = (
    values: Partial<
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
  ) => {
    if (!selectedPage) return;
    const targetLayerId = layerId ?? selectedLayer?.id;
    if (!targetLayerId) return;

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) =>
        page.id === selectedPage.id
          ? {
              ...page,
              layers: page.layers.map((layer) =>
                layer.id === targetLayerId ? { ...layer, ...values } : layer
              )
            }
          : page
      )
    }));
  };

  const handleUpdateLayerFill = (fill: string, layerId?: string) => {
    if (!selectedPage) return;
    const targetLayerId = layerId ?? selectedLayer?.id;
    if (!targetLayerId) return;

    const isCanvasLayer = selectedPage.layers.some(
      (layer) => layer.id === targetLayerId && layer.kind === "canvas"
    );

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) =>
        page.id === selectedPage.id
          ? {
              ...page,
              ...(isCanvasLayer ? { background: fill } : {}),
              layers: page.layers.map((layer) =>
                layer.id === targetLayerId ? { ...layer, fill } : layer
              )
            }
          : page
      )
    }));
  };

  const handleUpdateLayerTransform = (
    values: Partial<Pick<Layer, "x" | "y" | "width" | "height" | "rotation">>,
    layerId?: string,
    options?: HistoryUpdateOptions
  ) => {
    if (!selectedPage) return;
    const targetLayerId = layerId ?? selectedLayer?.id;
    if (!targetLayerId) return;
    const isCanvasLayer = selectedPage.layers.some(
      (layer) => layer.id === targetLayerId && layer.kind === "canvas"
    );
    const normalizedValues = isCanvasLayer
      ? {
          ...values,
          x: 0,
          y: 0
        }
      : values;

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) =>
        page.id === selectedPage.id
          ? {
              ...page,
              layers: page.layers.map((layer) =>
                layer.id === targetLayerId ? { ...layer, ...normalizedValues } : layer
              )
            }
          : page
      )
    }), options);
  };

  const handleUpdateMultipleLayerTransforms = (
    updates: Array<{
      layerId: string;
      values: Partial<Pick<Layer, "x" | "y" | "width" | "height" | "rotation">>;
    }>,
    options?: HistoryUpdateOptions
  ) => {
    if (!selectedPage || updates.length === 0) return;

    const updatesByLayerId = new Map(
      updates.map((entry) => [entry.layerId, entry.values] as const)
    );

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) =>
        page.id === selectedPage.id
          ? {
              ...page,
              layers: page.layers.map((layer) => {
                const nextValues = updatesByLayerId.get(layer.id);
                if (!nextValues) return layer;
                if (layer.kind === "canvas") {
                  return {
                    ...layer,
                    ...nextValues,
                    x: 0,
                    y: 0
                  };
                }
                return {
                  ...layer,
                  ...nextValues
                };
              })
            }
          : page
      )
    }), options);
  };

  const handleUpdateSelectedLayerStyles = (
    values: Partial<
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
  ) => {
    if (!selectedPage) return;

    const targetLayerIds = new Set(
      nonCanvasLayersForSelection(selectedPage, selectedLayerIds)
        .filter((layer) => !layer.locked)
        .filter((layer) => (options?.kind ? layer.kind === options.kind : true))
        .map((layer) => layer.id)
    );
    if (targetLayerIds.size === 0) return;

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) =>
        page.id === selectedPage.id
          ? {
              ...page,
              layers: page.layers.map((layer) =>
                targetLayerIds.has(layer.id) ? { ...layer, ...values } : layer
              )
            }
          : page
      )
    }));
  };

  const handleSnapSelectedLayers = (axis: "x" | "y") => {
    if (!selectedPage) return;

    const targetLayers = nonCanvasLayersForSelection(selectedPage, selectedLayerIds).filter(
      (layer) => !layer.locked
    );
    if (targetLayers.length === 0) return;

    const start = Math.min(...targetLayers.map((layer) => (axis === "x" ? layer.x : layer.y)));
    const end = Math.max(
      ...targetLayers.map((layer) =>
        axis === "x" ? layer.x + layer.width : layer.y + layer.height
      )
    );
    const selectionSize = end - start;
    const targetStart = (100 - selectionSize) / 2;
    const delta = targetStart - start;

    handleUpdateMultipleLayerTransforms(
      targetLayers.map((layer) => ({
        layerId: layer.id,
        values:
          axis === "x"
            ? { x: layer.x + delta }
            : { y: layer.y + delta }
      }))
    );
  };

  const handleArrangeSelectedLayers = (
    action: "bringForward" | "sendBackward" | "bringToFront" | "sendToBack"
  ) => {
    if (!selectedPage) return;

    const selectedIds = new Set(
      nonCanvasLayersForSelection(selectedPage, selectedLayerIds)
        .filter((layer) => !layer.locked)
        .map((layer) => layer.id)
    );
    if (selectedIds.size === 0) return;

    const orderedLayers = [...selectedPage.layers]
      .filter((layer) => layer.kind !== "canvas")
      .sort((a, b) => a.zIndex - b.zIndex);

    let nextOrderedLayers = [...orderedLayers];

    if (action === "bringToFront") {
      nextOrderedLayers = [
        ...orderedLayers.filter((layer) => !selectedIds.has(layer.id)),
        ...orderedLayers.filter((layer) => selectedIds.has(layer.id))
      ];
    } else if (action === "sendToBack") {
      nextOrderedLayers = [
        ...orderedLayers.filter((layer) => selectedIds.has(layer.id)),
        ...orderedLayers.filter((layer) => !selectedIds.has(layer.id))
      ];
    } else if (action === "bringForward") {
      for (let index = nextOrderedLayers.length - 2; index >= 0; index--) {
        if (
          selectedIds.has(nextOrderedLayers[index].id) &&
          !selectedIds.has(nextOrderedLayers[index + 1].id)
        ) {
          [nextOrderedLayers[index], nextOrderedLayers[index + 1]] = [
            nextOrderedLayers[index + 1],
            nextOrderedLayers[index]
          ];
        }
      }
    } else {
      for (let index = 1; index < nextOrderedLayers.length; index++) {
        if (
          selectedIds.has(nextOrderedLayers[index].id) &&
          !selectedIds.has(nextOrderedLayers[index - 1].id)
        ) {
          [nextOrderedLayers[index - 1], nextOrderedLayers[index]] = [
            nextOrderedLayers[index],
            nextOrderedLayers[index - 1]
          ];
        }
      }
    }

    const zIndexByLayerId = new Map(
      nextOrderedLayers.map((layer, index) => [layer.id, index + 1] as const)
    );

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) =>
        page.id === selectedPage.id
          ? {
              ...page,
              layers: page.layers.map((layer) =>
                layer.kind === "canvas"
                  ? { ...layer, zIndex: 0 }
                  : { ...layer, zIndex: zIndexByLayerId.get(layer.id) ?? layer.zIndex }
              )
            }
          : page
      )
    }));
  };

  const handleAlignSelectedLayers = (
    action: "left" | "center" | "right" | "top" | "middle" | "bottom"
  ) => {
    if (!selectedPage) return;

    const selectedLayers = nonCanvasLayersForSelection(selectedPage, selectedLayerIds).filter(
      (layer) => !layer.locked
    );
    if (selectedLayers.length === 0) return;

    const selectedGroupId = fullySelectedGroupIdFor(selectedPage, selectedLayerIds);
    const shouldAlignAsGroup = Boolean(selectedGroupId) && selectedLayers.length > 1;

    if (selectedLayers.length === 1 || shouldAlignAsGroup) {
      const minX = Math.min(...selectedLayers.map((layer) => layer.x));
      const maxX = Math.max(...selectedLayers.map((layer) => layer.x + layer.width));
      const minY = Math.min(...selectedLayers.map((layer) => layer.y));
      const maxY = Math.max(...selectedLayers.map((layer) => layer.y + layer.height));
      const selectionWidth = maxX - minX;
      const selectionHeight = maxY - minY;
      const nextX =
        action === "left"
          ? 0
          : action === "center"
            ? (100 - selectionWidth) / 2
            : action === "right"
              ? 100 - selectionWidth
              : minX;
      const nextY =
        action === "top"
          ? 0
          : action === "middle"
            ? (100 - selectionHeight) / 2
            : action === "bottom"
              ? 100 - selectionHeight
              : minY;

      if (shouldAlignAsGroup) {
        const deltaX = nextX - minX;
        const deltaY = nextY - minY;

        handleUpdateMultipleLayerTransforms(
          selectedLayers.map((layer) => ({
            layerId: layer.id,
            values:
              action === "left" || action === "center" || action === "right"
                ? { x: layer.x + deltaX }
                : { y: layer.y + deltaY }
          }))
        );
        return;
      }

      const layer = selectedLayers[0];
      const values =
        action === "left"
          ? { x: nextX }
          : action === "center"
            ? { x: nextX }
            : action === "right"
              ? { x: nextX }
              : action === "top"
                ? { y: nextY }
                : action === "middle"
                  ? { y: nextY }
                  : { y: nextY };

      handleUpdateLayerTransform(values, layer.id);
      return;
    }

    const minX = Math.min(...selectedLayers.map((layer) => layer.x));
    const maxX = Math.max(...selectedLayers.map((layer) => layer.x + layer.width));
    const minY = Math.min(...selectedLayers.map((layer) => layer.y));
    const maxY = Math.max(...selectedLayers.map((layer) => layer.y + layer.height));
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    handleUpdateMultipleLayerTransforms(
      selectedLayers.map((layer) => ({
        layerId: layer.id,
        values:
          action === "left"
            ? { x: minX }
            : action === "center"
              ? { x: centerX - layer.width / 2 }
              : action === "right"
                ? { x: maxX - layer.width }
                : action === "top"
                  ? { y: minY }
                  : action === "middle"
                    ? { y: centerY - layer.height / 2 }
                    : { y: maxY - layer.height }
      }))
    );
  };

  const handleDistributeSelectedLayers = (axis: "horizontal" | "vertical") => {
    if (!selectedPage) return;

    const selectedLayers = nonCanvasLayersForSelection(selectedPage, selectedLayerIds)
      .filter((layer) => !layer.locked)
      .sort((a, b) => (axis === "horizontal" ? a.x - b.x : a.y - b.y));

    if (selectedLayers.length < 3) return;

    const start =
      axis === "horizontal"
        ? Math.min(...selectedLayers.map((layer) => layer.x))
        : Math.min(...selectedLayers.map((layer) => layer.y));
    const end =
      axis === "horizontal"
        ? Math.max(...selectedLayers.map((layer) => layer.x + layer.width))
        : Math.max(...selectedLayers.map((layer) => layer.y + layer.height));
    const totalSize = selectedLayers.reduce(
      (sum, layer) => sum + (axis === "horizontal" ? layer.width : layer.height),
      0
    );
    const gap = (end - start - totalSize) / (selectedLayers.length - 1);
    let cursor = start;

    handleUpdateMultipleLayerTransforms(
      selectedLayers.map((layer) => {
        const values =
          axis === "horizontal"
            ? { x: cursor }
            : { y: cursor };
        cursor += (axis === "horizontal" ? layer.width : layer.height) + gap;
        return {
          layerId: layer.id,
          values
        };
      })
    );
  };

  const handleToggleLayerVisible = (layerId: string) => {
    if (!selectedPage) return;

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) =>
        page.id === selectedPage.id
          ? {
              ...page,
              layers: page.layers.map((layer) =>
                layer.id === layerId && layer.kind !== "canvas"
                  ? { ...layer, visible: !layer.visible }
                  : layer.kind === "canvas"
                    ? { ...layer, visible: true }
                    : layer
              )
            }
          : page
      )
    }));
  };

  const handleToggleLayerLocked = (layerId: string) => {
    if (!selectedPage) return;

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) =>
        page.id === selectedPage.id
          ? {
              ...page,
              layers: page.layers.map((layer) =>
                layer.id === layerId && layer.kind !== "canvas"
                  ? { ...layer, locked: !layer.locked }
                  : layer.kind === "canvas"
                    ? { ...layer, locked: true, zIndex: 0 }
                    : layer
              )
            }
          : page
      )
    }));
  };

  const buildLayerCopy = (sourceLayer: Layer, page: PocketPage) => {
    const duplicatedLayerId = makeId();
    const minVisible = 4;

    return {
      ...sourceLayer,
      id: duplicatedLayerId,
      groupId: undefined,
      name: `${sourceLayer.name} copy`,
      x: clampToRange(sourceLayer.x + 3, -sourceLayer.width + minVisible, 100 - minVisible),
      y: clampToRange(sourceLayer.y + 3, -sourceLayer.height + minVisible, 100 - minVisible),
      locked: false,
      visible: true,
      zIndex: nextZIndex(page)
    };
  };

  const buildLayerCopies = (sourceLayers: Layer[], page: PocketPage) => {
    const baseZIndex = nextZIndex(page);
    const sourceGroupCounts = sourceLayers.reduce((counts, layer) => {
      if (!layer.groupId) return counts;
      counts.set(layer.groupId, (counts.get(layer.groupId) ?? 0) + 1);
      return counts;
    }, new Map<string, number>());
    const duplicatedGroupIds = new Map<string, string>();

    return [...sourceLayers]
      .filter((layer) => layer.kind !== "canvas")
      .sort((a, b) => a.zIndex - b.zIndex)
      .map((sourceLayer, index) => {
        const duplicatedLayer = buildLayerCopy(sourceLayer, page);

        if (sourceLayer.groupId && (sourceGroupCounts.get(sourceLayer.groupId) ?? 0) > 1) {
          const duplicatedGroupId =
            duplicatedGroupIds.get(sourceLayer.groupId) ?? `group-${makeId()}`;
          duplicatedGroupIds.set(sourceLayer.groupId, duplicatedGroupId);
          duplicatedLayer.groupId = duplicatedGroupId;
        }

        return {
          ...duplicatedLayer,
          zIndex: baseZIndex + index
        };
      });
  };

  const handleToggleGroupSelection = () => {
    if (!selectedPage) return;

    const selectedLayers = nonCanvasLayersForSelection(selectedPage, selectedLayerIds);
    if (selectedLayers.length === 0) return;

    const selectedGroupId = fullySelectedGroupIdFor(selectedPage, selectedLayerIds);

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) => {
        if (page.id !== selectedPage.id) return page;

        if (selectedGroupId) {
          return {
            ...page,
            layers: page.layers.map((layer) =>
              layer.groupId === selectedGroupId ? { ...layer, groupId: undefined } : layer
            )
          };
        }

        if (selectedLayers.length < 2) return page;

        const nextGroupId = `group-${makeId()}`;
        const selectedIds = new Set(selectedLayers.map((layer) => layer.id));
        return {
          ...page,
          layers: page.layers.map((layer) =>
            selectedIds.has(layer.id) ? { ...layer, groupId: nextGroupId } : layer
          )
        };
      })
    }));
  };

  const handleDeleteLayer = (layerId: string) => {
    if (!selectedPage) return;

    const layerToDelete = selectedPage.layers.find((layer) => layer.id === layerId);
    if (!layerToDelete || layerToDelete.kind === "canvas") return;

    const remainingLayers = selectedPage.layers.filter((layer) => layer.id !== layerId);
    const fallbackLayerId =
      [...remainingLayers]
        .filter((layer) => layer.kind !== "canvas")
        .sort((a, b) => b.zIndex - a.zIndex)[0]?.id ??
      remainingLayers.find((layer) => layer.kind === "canvas")?.id ??
      "";

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) =>
        page.id === selectedPage.id
          ? {
              ...page,
              layers: page.layers.filter((layer) => layer.id !== layerId || layer.kind === "canvas")
            }
          : page
      )
    }));

    const remainingSelectedLayerIds = selectedLayerIds.filter((selectedId) => selectedId !== layerId);
    const nextSelectedLayerIds = normalizeSelectedLayerIds(
      { ...selectedPage, layers: remainingLayers },
      remainingSelectedLayerIds
    );

    setSelectedLayerIds(nextSelectedLayerIds);
    setSelectedLayerId(
      nextSelectedLayerIds.includes(selectedLayerId)
        ? selectedLayerId
        : nextSelectedLayerIds[nextSelectedLayerIds.length - 1] ?? fallbackLayerId
    );
  };

  const handleDuplicateLayer = (layerId: string) => {
    if (!selectedPage) return;

    const sourceLayer = selectedPage.layers.find((layer) => layer.id === layerId);
    if (!sourceLayer || sourceLayer.kind === "canvas") return;
    const duplicatedLayer = buildLayerCopy(sourceLayer, selectedPage);

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) => {
        if (page.id !== selectedPage.id) return page;

        const layerToDuplicate = page.layers.find((layer) => layer.id === layerId);
        if (!layerToDuplicate || layerToDuplicate.kind === "canvas") return page;

        return {
          ...page,
          layers: [...page.layers, { ...duplicatedLayer, zIndex: nextZIndex(page) }]
        };
      })
    }));

    setSelectedLayerId(duplicatedLayer.id);
    setSelectedLayerIds([duplicatedLayer.id]);
  };

  const handleDuplicateSelectedLayers = () => {
    if (!selectedPage) return;

    const sourceLayers = [...nonCanvasLayersForSelection(selectedPage, selectedLayerIds)].sort(
      (a, b) => a.zIndex - b.zIndex
    );
    if (sourceLayers.length === 0) return;
    const duplicatedLayers = buildLayerCopies(sourceLayers, selectedPage);
    if (duplicatedLayers.length === 0) return;

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) =>
        page.id === selectedPage.id
          ? {
              ...page,
              layers: [...page.layers, ...duplicatedLayers]
            }
          : page
      )
    }));

    const primarySourceIndex = sourceLayers.findIndex((layer) => layer.id === selectedLayerId);
    const primaryDuplicateId =
      primarySourceIndex >= 0
        ? duplicatedLayers[primarySourceIndex]?.id
        : duplicatedLayers[duplicatedLayers.length - 1]?.id;

    setSelectedLayerIds(duplicatedLayers.map((layer) => layer.id));
    setSelectedLayerId(primaryDuplicateId ?? duplicatedLayers[duplicatedLayers.length - 1]?.id ?? "");
  };

  const handleCopySelectedLayer = () => {
    if (!selectedPage) return;
    copiedLayerRef.current = [...nonCanvasLayersForSelection(selectedPage, selectedLayerIds)]
      .sort((a, b) => a.zIndex - b.zIndex)
      .map((layer) => ({
        ...layer
      }));
  };

  const handlePasteLayer = () => {
    if (!selectedPage || copiedLayerRef.current.length === 0) return;
    const duplicatedLayers = buildLayerCopies(copiedLayerRef.current, selectedPage);
    if (duplicatedLayers.length === 0) return;

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) =>
        page.id === selectedPage.id
          ? {
              ...page,
              layers: [...page.layers, ...duplicatedLayers]
            }
          : page
      )
    }));

    copiedLayerRef.current = copiedLayerRef.current.map((layer, index) => ({
      ...layer,
      x: duplicatedLayers[index]?.x ?? layer.x,
      y: duplicatedLayers[index]?.y ?? layer.y
    }));
    setSelectedLayerIds(duplicatedLayers.map((layer) => layer.id));
    setSelectedLayerId(duplicatedLayers[duplicatedLayers.length - 1]?.id ?? "");
  };

  const handleNudgeSelectedLayer = (deltaX: number, deltaY: number) => {
    if (!selectedPage) return;

    const minVisible = 4;
    const movableLayerIds = new Set(
      nonCanvasLayersForSelection(selectedPage, selectedLayerIds)
        .filter((layer) => !layer.locked)
        .map((layer) => layer.id)
    );
    if (movableLayerIds.size === 0) return;

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) =>
        page.id === selectedPage.id
          ? {
              ...page,
              layers: page.layers.map((layer) =>
                movableLayerIds.has(layer.id)
                  ? {
                      ...layer,
                      x: clampToRange(layer.x + deltaX, -layer.width + minVisible, 100 - minVisible),
                      y: clampToRange(layer.y + deltaY, -layer.height + minVisible, 100 - minVisible)
                    }
                  : layer
              )
            }
          : page
      )
    }));
  };

  const handleDeleteSelectedLayers = () => {
    if (!selectedPage) return;

    const deletableLayerIds = new Set(
      nonCanvasLayersForSelection(selectedPage, selectedLayerIds).map((layer) => layer.id)
    );
    if (deletableLayerIds.size === 0) return;

    const remainingLayers = selectedPage.layers.filter((layer) => !deletableLayerIds.has(layer.id));
    const fallbackLayerId =
      [...remainingLayers]
        .filter((layer) => layer.kind !== "canvas")
        .sort((a, b) => b.zIndex - a.zIndex)[0]?.id ??
      remainingLayers.find((layer) => layer.kind === "canvas")?.id ??
      "";

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) =>
        page.id === selectedPage.id
          ? {
              ...page,
              layers: page.layers.filter((layer) => !deletableLayerIds.has(layer.id))
            }
          : page
      )
    }));

    setSelectedLayerIds(fallbackLayerId ? [fallbackLayerId] : []);
    setSelectedLayerId(fallbackLayerId);
  };

  useEffect(() => {
    if (mode !== "editor") return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.isContentEditable ||
        target?.closest("input, textarea, select")
      ) {
        return;
      }

      if (!(event.metaKey || event.ctrlKey)) return;

      const key = event.key.toLowerCase();

      if (key === "z" && event.shiftKey) {
        event.preventDefault();
        handleRedo();
        return;
      }

      if (key === "z") {
        event.preventDefault();
        handleUndo();
        return;
      }

      if (key === "y") {
        event.preventDefault();
        handleRedo();
        return;
      }

      if (key === "c") {
        event.preventDefault();
        handleCopySelectedLayer();
        return;
      }

      if (key === "v") {
        event.preventDefault();
        handlePasteLayer();
        return;
      }

      if (key === "d") {
        if (nonCanvasLayersForSelection(selectedPage, selectedLayerIds).length === 0) return;
        event.preventDefault();
        handleDuplicateSelectedLayers();
        return;
      }

      if (key === "g") {
        if (nonCanvasLayersForSelection(selectedPage, selectedLayerIds).length === 0) return;
        event.preventDefault();
        handleToggleGroupSelection();
      }
    };

    const handleNonModifiedKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.isContentEditable ||
        target?.closest("input, textarea, select")
      ) {
        return;
      }

      if (event.metaKey || event.ctrlKey || event.altKey) return;

      if (
        (event.key === "Backspace" || event.key === "Delete") &&
        nonCanvasLayersForSelection(selectedPage, selectedLayerIds).length > 0
      ) {
        event.preventDefault();
        handleDeleteSelectedLayers();
        return;
      }

      const nudgeAmount = event.shiftKey ? 2 : 0.5;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        handleNudgeSelectedLayer(-nudgeAmount, 0);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        handleNudgeSelectedLayer(nudgeAmount, 0);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        handleNudgeSelectedLayer(0, -nudgeAmount);
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        handleNudgeSelectedLayer(0, nudgeAmount);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keydown", handleNonModifiedKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keydown", handleNonModifiedKeyDown);
    };
  }, [
    mode,
    selectedPage,
    selectedLayerIds,
    selectedLayer,
    handleUndo,
    handleRedo,
    handleCopySelectedLayer,
    handlePasteLayer,
    handleDuplicateSelectedLayers,
    handleToggleGroupSelection,
    handleDeleteSelectedLayers,
    handleNudgeSelectedLayer
  ]);

  const handleReorderLayer = (sourceLayerId: string, targetLayerId: string | null) => {
    if (!selectedPage || sourceLayerId === targetLayerId) return;

    const sourceLayer = selectedPage.layers.find((layer) => layer.id === sourceLayerId);
    if (!sourceLayer || sourceLayer.kind === "canvas" || sourceLayer.locked) return;

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) => {
        if (page.id !== selectedPage.id) return page;

        const topToBottom = page.layers
          .filter((layer) => layer.kind !== "canvas")
          .sort((a, b) => b.zIndex - a.zIndex);
        const movingLayer = topToBottom.find((layer) => layer.id === sourceLayerId);
        if (!movingLayer) return page;

        const sourceIndex = topToBottom.findIndex((layer) => layer.id === sourceLayerId);
        const targetIndex = targetLayerId
          ? topToBottom.findIndex((layer) => layer.id === targetLayerId)
          : -1;
        const nextTopToBottom = topToBottom.filter((layer) => layer.id !== sourceLayerId);
        const targetIndexAfterRemoval = targetLayerId
          ? nextTopToBottom.findIndex((layer) => layer.id === targetLayerId)
          : nextTopToBottom.length;
        const insertIndex =
          targetIndexAfterRemoval >= 0
            ? targetIndexAfterRemoval + (sourceIndex < targetIndex ? 1 : 0)
            : nextTopToBottom.length;

        nextTopToBottom.splice(insertIndex, 0, movingLayer);

        const zIndexByLayerId = new Map(
          [...nextTopToBottom]
            .reverse()
            .map((layer, index) => [layer.id, index + 1] as const)
        );

        return {
          ...page,
          layers: page.layers.map((layer) =>
            layer.kind === "canvas"
              ? { ...layer, locked: true, zIndex: 0 }
              : { ...layer, zIndex: zIndexByLayerId.get(layer.id) ?? Math.max(layer.zIndex, 1) }
          )
        };
      })
    }));

    setSelectedLayerId(sourceLayerId);
  };

  const handleSetPageDuration = (pageId: string, durationSec: number) => {
    const safeDuration = Math.max(1, Math.round(durationSec || 1));
    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) =>
        page.id === pageId ? { ...page, durationSec: safeDuration } : page
      )
    }));
  };

  const handleReorderPage = (sourcePageId: string, targetPageId: string | null) => {
    updateActiveProject((project) => movePageInSections(project, sourcePageId, targetPageId));
  };

  const handleAddNote = (body: string) => {
    const trimmed = body.trim();
    if (!trimmed || !selectedPageId) return;
    const newNote: ProjectNote = {
      id: makeId(),
      pageId: selectedPageId,
      author: "You",
      createdAt: "Just now",
      body: trimmed
    };
    updateActiveProject((project) => ({
      ...project,
      notes: [...project.notes, newNote]
    }));
  };

  const handleDeleteNote = (noteId: string) => {
    updateActiveProject((project) => ({
      ...project,
      notes: project.notes.filter((note) => note.id !== noteId)
    }));
  };

  const handleEnsureAnimationBeats = (pageId: string) => {
    if (!selectedPage || selectedPage.id !== pageId) return;
    if (selectedPage.motionBeats?.length) return;

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) =>
        page.id === pageId
          ? {
              ...page,
              motionBeats: [defaultMotionBeatFor(page)]
            }
          : page
      )
    }));
  };

  const handleUpdateAnimationBeatDuration = (beatId: string, durationSec: number) => {
    if (!selectedPage) return;

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) => {
        if (page.id !== selectedPage.id) return page;

        const beats = normalizeMotionBeats(page).map((beat) =>
          beat.id === beatId
            ? { ...beat, durationSec: Number(Math.max(0.2, durationSec).toFixed(1)) }
            : beat
        );

        return {
          ...page,
          motionBeats: beats,
          durationSec: totalMotionBeatDuration(page, beats)
        };
      })
    }));
  };

  const handleUpdateAnimationBeatEasing = (
    beatId: string,
    easing: PageMotionBeat["easing"]
  ) => {
    if (!selectedPage) return;

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) => {
        if (page.id !== selectedPage.id) return page;

        const beats = normalizeMotionBeats(page).map((beat) =>
          beat.id === beatId ? { ...beat, easing } : beat
        );

        return {
          ...page,
          motionBeats: beats,
          durationSec: totalMotionBeatDuration(page, beats)
        };
      })
    }));
  };

  const handleUpdateAnimationBeatLayerState = (
    beatId: string,
    side: PageMotionBeatSide,
    layerId: string,
    updates: LayerMotionUpdates,
    options?: HistoryUpdateOptions
  ) => {
    if (!selectedPage) return;

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) => {
        if (page.id !== selectedPage.id) return page;

        const layer = page.layers.find((entry) => entry.id === layerId);
        if (!layer || layer.kind === "canvas") return page;

        const beats = normalizeMotionBeats(page).map((beat) =>
          beat.id === beatId ? updateMotionBeatLayerState(beat, side, layer, updates) : beat
        );

        return {
          ...page,
          motionBeats: beats,
          durationSec: totalMotionBeatDuration(page, beats)
        };
      })
    }), options);
  };

  const handleSeedAnimationBeatFromPrevious = (beatId: string) => {
    if (!selectedPage) return;

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) => {
        if (page.id !== selectedPage.id) return page;

        const beats = normalizeMotionBeats(page);
        const beatIndex = beats.findIndex((beat) => beat.id === beatId);
        if (beatIndex <= 0) return page;

        const previousBeat = beats[beatIndex - 1];
        const nextBeats = beats.map((beat, index) =>
          index === beatIndex
            ? {
                ...beat,
                start: cloneMotionOverrides(previousBeat.finish)
              }
            : beat
        );

        return {
          ...page,
          motionBeats: nextBeats,
          durationSec: totalMotionBeatDuration(page, nextBeats)
        };
      })
    }));
  };

  const handleAddAnimationBeatAfter = (beatId: string) => {
    if (!selectedPage) return null;
    const newBeatId = makeMotionBeatId();

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) => {
        if (page.id !== selectedPage.id) return page;

        const beats = normalizeMotionBeats(page);
        const sourceBeat = beats[beats.length - 1] ?? beats[0] ?? defaultMotionBeatFor(page);
        const seededStart = cloneMotionOverrides(sourceBeat.finish);
        const newBeat: PageMotionBeat = {
          id: newBeatId,
          durationSec: Math.max(0.8, Number(sourceBeat.durationSec.toFixed(1))),
          easing: sourceBeat.easing,
          start: seededStart,
          finish: cloneMotionOverrides(sourceBeat.finish)
        };
        const nextBeats = [...beats, newBeat];

        return {
          ...page,
          motionBeats: nextBeats,
          durationSec: totalMotionBeatDuration(page, nextBeats)
        };
      })
    }));

    return newBeatId;
  };

  const handleInvertAnimationBeat = (beatId: string) => {
    if (!selectedPage) return;

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) => {
        if (page.id !== selectedPage.id) return page;

        const beats = normalizeMotionBeats(page).map((beat) =>
          beat.id === beatId
            ? {
                ...beat,
                start: cloneMotionOverrides(beat.finish),
                finish: cloneMotionOverrides(beat.start)
              }
            : beat
        );

        return {
          ...page,
          motionBeats: beats,
          durationSec: totalMotionBeatDuration(page, beats)
        };
      })
    }));
  };

  const handleDuplicateAnimationBeat = (beatId: string) => {
    if (!selectedPage) return null;
    const duplicatedBeatId = makeMotionBeatId();

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) => {
        if (page.id !== selectedPage.id) return page;

        const beats = normalizeMotionBeats(page);
        const duplicateIndex = Math.max(0, beats.findIndex((beat) => beat.id === beatId));
        const sourceBeat = beats[duplicateIndex] ?? beats[beats.length - 1];
        const duplicatedBeat: PageMotionBeat = {
          id: duplicatedBeatId,
          durationSec: sourceBeat.durationSec,
          easing: sourceBeat.easing,
          start: cloneMotionOverrides(sourceBeat.start),
          finish: cloneMotionOverrides(sourceBeat.finish)
        };
        const nextBeats = [
          ...beats.slice(0, duplicateIndex + 1),
          duplicatedBeat,
          ...beats.slice(duplicateIndex + 1)
        ];

        return {
          ...page,
          motionBeats: nextBeats,
          durationSec: totalMotionBeatDuration(page, nextBeats)
        };
      })
    }));

    return duplicatedBeatId;
  };

  const handleDeleteAnimationBeat = (beatId: string) => {
    if (!selectedPage) return;

    updateActiveProject((project) => ({
      ...project,
      pages: project.pages.map((page) => {
        if (page.id !== selectedPage.id) return page;

        const beats = normalizeMotionBeats(page);
        if (beats.length <= 1) return page;

        const nextBeats = beats.filter((beat) => beat.id !== beatId);

        return {
          ...page,
          motionBeats: nextBeats,
          durationSec: totalMotionBeatDuration(page, nextBeats)
        };
      })
    }));
  };

  const handleExport = () => setShowExport(true);

  const handleTogglePlayback = () => {
    if (!selectedPage || totalDuration <= 0) return;

    const start = pageStartMap.get(selectedPage.id) ?? 0;
    if (!isPlaying) {
      setPlayheadSeconds(start);
    }
    setIsPlaying((current) => !current);
  };

  const handleScrub = (value: number) => {
    const safeValue = clampToRange(value, 0, totalDuration);
    setPlayheadSeconds(safeValue);

    const nextPageId = pageIdAtTime(timelineSegments, safeValue);
    if (nextPageId) {
      setSelectedPageId(nextPageId);
    }
    setIsPlaying(false);
  };

  if (mode === "home") {
    return (
      <HomeScreen
        projects={projects}
        onOpenProject={handleOpenProject}
        onCreateFromTemplate={() => {
          setMode("editor");
          setShowTemplateChooser(true);
        }}
        onStartBlank={() => setMode("editor")}
        searchOpen={searchOpen}
        onToggleSearch={() => setSearchOpen((current) => !current)}
        onReturnHome={() => setMode("home")}
      />
    );
  }

  return (
    <AppShell
      project={activeProject}
      orderedPages={timelinePages}
      page={selectedPage ?? orderedPages[0]}
      pageLayers={selectedPage?.layers ?? orderedPages[0]?.layers ?? []}
      selectedLayer={selectedLayer}
      selectedLayerIds={selectedLayerIds}
      isSaved={isSaved}
      leftCollapsed={leftCollapsed}
      rightCollapsed={rightCollapsed}
      searchOpen={searchOpen}
      canUndo={historyAvailability.canUndo}
      canRedo={historyAvailability.canRedo}
      onBackToHome={() => setMode("home")}
      onSearch={() => setSearchOpen((current) => !current)}
      onUndo={handleUndo}
      onRedo={handleRedo}
      onToggleLeftRail={() => setLeftCollapsed((current) => !current)}
      onToggleRightRail={() => setRightCollapsed((current) => !current)}
      onOpenTemplate={handleOpenTemplate}
      onExport={handleExport}
      onSelectPage={handleSelectPage}
      onRenamePage={handleRenamePage}
      onTogglePageVisible={handleTogglePageVisible}
      onAddPage={handleAddPage}
      onSelectLayer={handleSelectLayer}
      onSelectLayers={handleSelectLayers}
      onAddLayer={handleAddLayer}
      onImportImage={handleImportImage}
      onReplaceImage={handleReplaceImage}
      onUpdateLayerName={handleUpdateLayerName}
      onUpdateLayerContent={handleUpdateLayerContent}
      onUpdateLayerStyle={handleUpdateLayerStyle}
      onUpdateLayerFill={handleUpdateLayerFill}
      onUpdateLayerTransform={handleUpdateLayerTransform}
      onUpdateSelectedLayerStyles={handleUpdateSelectedLayerStyles}
      onUpdateMultipleLayerTransforms={handleUpdateMultipleLayerTransforms}
      onSnapLayers={handleSnapSelectedLayers}
      onArrangeLayers={handleArrangeSelectedLayers}
      onAlignLayers={handleAlignSelectedLayers}
      onDistributeLayers={handleDistributeSelectedLayers}
      onToggleGroupSelection={handleToggleGroupSelection}
      onToggleLayerVisible={handleToggleLayerVisible}
      onToggleLayerLocked={handleToggleLayerLocked}
      onDuplicateLayer={handleDuplicateLayer}
      onDeleteLayer={handleDeleteLayer}
      onReorderLayer={handleReorderLayer}
      onReorderPage={handleReorderPage}
      onSetPageDuration={handleSetPageDuration}
      onEnsureAnimationBeats={handleEnsureAnimationBeats}
      onUpdateAnimationBeatDuration={handleUpdateAnimationBeatDuration}
      onUpdateAnimationBeatEasing={handleUpdateAnimationBeatEasing}
      onUpdateAnimationBeatLayerState={handleUpdateAnimationBeatLayerState}
      onSeedAnimationBeatFromPrevious={handleSeedAnimationBeatFromPrevious}
      onAddAnimationBeatAfter={handleAddAnimationBeatAfter}
      onInvertAnimationBeat={handleInvertAnimationBeat}
      onDuplicateAnimationBeat={handleDuplicateAnimationBeat}
      onDeleteAnimationBeat={handleDeleteAnimationBeat}
      pageNotes={
        activeProject.notes.filter((note) => note.pageId === (selectedPage?.id ?? ""))
      }
      onAddNote={handleAddNote}
      onDeleteNote={handleDeleteNote}
      bottomStripOpen={bottomStripOpen}
      onToggleBottomStrip={() => setBottomStripOpen((current) => !current)}
      isPlaying={isPlaying}
      playheadSeconds={playheadSeconds}
      totalDuration={totalDuration}
      onTogglePlayback={handleTogglePlayback}
      onScrub={handleScrub}
      onCloseTemplateChooser={() => setShowTemplateChooser(false)}
      showTemplateChooser={showTemplateChooser}
      onUseTemplate={handleCreateFromTemplate}
      onCloseExport={() => setShowExport(false)}
      showExport={showExport}
    />
  );
}
