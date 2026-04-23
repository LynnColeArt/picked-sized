import { useEffect, useState } from "react";
import {
  type Layer,
  type MotionBeat,
  type MotionBeatSide,
  type PocketPage,
  type PocketProject,
  type ShapeType
} from "@/lib/mockData";
import { type ProjectNote } from "@/lib/mockData";
import { ProjectTree } from "@/components/ProjectTree";
import { CanvasStage } from "@/components/CanvasStage";
import { InspectorPanel } from "@/components/InspectorPanel";
import { TopBar } from "@/components/TopBar";
import { TemplateChooser } from "@/components/TemplateChooser";
import { ExportDialog } from "@/components/ExportDialog";
import { BottomStrip } from "@/components/BottomStrip";
import { AnimationWorkspace } from "@/components/AnimationWorkspace";

interface AppShellProps {
  project: PocketProject;
  orderedPages: PocketPage[];
  page: PocketPage;
  pageLayers: Layer[];
  selectedLayer: Layer | null;
  selectedLayerIds: string[];
  isSaved: boolean;
  leftCollapsed: boolean;
  rightCollapsed: boolean;
  searchOpen: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onBackToHome: () => void;
  onSearch: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleLeftRail: () => void;
  onToggleRightRail: () => void;
  onOpenTemplate: () => void;
  onExport: () => void;
  onSelectPage: (pageId: string) => void;
  onRenamePage: (pageId: string, title: string) => void;
  onTogglePageVisible: (pageId: string) => void;
  onAddPage: (projectId: string) => void;
  onSelectLayer: (
    layerId: string,
    options?: { additive?: boolean; preserveSelection?: boolean }
  ) => void;
  onSelectLayers: (layerIds: string[], options?: { additive?: boolean }) => void;
  onAddLayer: (kind: Layer["kind"], options?: { shapeType?: ShapeType }) => void;
  onImportImage: (file: File) => void;
  onReplaceImage: (layerId: string, file: File) => void;
  onUpdateLayerName: (name: string, layerId?: string) => void;
  onUpdateLayerContent: (content: string, layerId?: string) => void;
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
    layerId?: string,
    options?: { history?: "push" | "coalesce"; historyKey?: string }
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
  onUpdateMultipleLayerTransforms: (
    updates: Array<{
      layerId: string;
      values: Partial<Pick<Layer, "x" | "y" | "width" | "height" | "rotation">>;
    }>,
    options?: { history?: "push" | "coalesce"; historyKey?: string }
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
  onToggleLayerVisible: (layerId: string) => void;
  onToggleLayerLocked: (layerId: string) => void;
  onDuplicateLayer: (layerId: string) => void;
  onDeleteLayer: (layerId: string) => void;
  onReorderLayer: (sourceLayerId: string, targetLayerId: string | null) => void;
  onReorderPage: (sourcePageId: string, targetPageId: string | null) => void;
  onSetPageDuration: (pageId: string, durationSec: number) => void;
  onEnsureAnimationBeats: (pageId: string) => void;
  onUpdateAnimationBeatDuration: (beatId: string, durationSec: number) => void;
  onUpdateAnimationBeatEasing: (beatId: string, easing: MotionBeat["easing"]) => void;
  onUpdateAnimationBeatLayerState: (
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
  onSeedAnimationBeatFromPrevious: (beatId: string) => void;
  onAddAnimationBeatAfter: (beatId: string) => string | null;
  onInvertAnimationBeat: (beatId: string) => void;
  onDuplicateAnimationBeat: (beatId: string) => string | null;
  onDeleteAnimationBeat: (beatId: string) => void;
  pageNotes: ProjectNote[];
  onAddNote: (body: string) => void;
  onDeleteNote: (noteId: string) => void;
  bottomStripOpen: boolean;
  onToggleBottomStrip: () => void;
  isPlaying: boolean;
  playheadSeconds: number;
  totalDuration: number;
  onTogglePlayback: () => void;
  onScrub: (value: number) => void;
  showTemplateChooser: boolean;
  onCloseTemplateChooser: () => void;
  onUseTemplate: (templateId: string) => void;
  showExport: boolean;
  onCloseExport: () => void;
}

export function AppShell({
  project,
  orderedPages,
  page,
  pageLayers,
  selectedLayer,
  selectedLayerIds,
  isSaved,
  leftCollapsed,
  rightCollapsed,
  searchOpen,
  canUndo,
  canRedo,
  onBackToHome,
  onSearch,
  onUndo,
  onRedo,
  onToggleLeftRail,
  onToggleRightRail,
  onOpenTemplate,
  onExport,
  onSelectPage,
  onRenamePage,
  onTogglePageVisible,
  onAddPage,
  onSelectLayer,
  onSelectLayers,
  onAddLayer,
  onImportImage,
  onReplaceImage,
  onUpdateLayerName,
  onUpdateLayerContent,
  onUpdateLayerStyle,
  onUpdateLayerFill,
  onUpdateLayerTransform,
  onUpdateSelectedLayerStyles,
  onUpdateMultipleLayerTransforms,
  onSnapLayers,
  onArrangeLayers,
  onAlignLayers,
  onDistributeLayers,
  onToggleGroupSelection,
  onToggleLayerVisible,
  onToggleLayerLocked,
  onDuplicateLayer,
  onDeleteLayer,
  onReorderLayer,
  onReorderPage,
  onSetPageDuration,
  onEnsureAnimationBeats,
  onUpdateAnimationBeatDuration,
  onUpdateAnimationBeatEasing,
  onUpdateAnimationBeatLayerState,
  onSeedAnimationBeatFromPrevious,
  onAddAnimationBeatAfter,
  onInvertAnimationBeat,
  onDuplicateAnimationBeat,
  onDeleteAnimationBeat,
  pageNotes,
  onAddNote,
  onDeleteNote,
  bottomStripOpen,
  onToggleBottomStrip,
  isPlaying,
  playheadSeconds,
  totalDuration,
  onTogglePlayback,
  onScrub,
  showTemplateChooser,
  onCloseTemplateChooser,
  onUseTemplate,
  showExport,
  onCloseExport
}: AppShellProps) {
  const [workspaceMode, setWorkspaceMode] = useState<"design" | "animation">("design");
  const [activeBeatId, setActiveBeatId] = useState<string | null>(page.motionBeats?.[0]?.id ?? null);
  const [activeBeatSide, setActiveBeatSide] = useState<MotionBeatSide>("start");

  useEffect(() => {
    if (workspaceMode !== "animation") return;
    onEnsureAnimationBeats(page.id);
  }, [workspaceMode, page.id, onEnsureAnimationBeats]);

  useEffect(() => {
    const beats = page.motionBeats ?? [];

    if (!beats.length) {
      setActiveBeatId(null);
      return;
    }

    setActiveBeatId((current) => (current && beats.some((beat) => beat.id === current) ? current : beats[0].id));
  }, [page.id, page.motionBeats]);

  const activeBeat =
    (page.motionBeats ?? []).find((beat) => beat.id === activeBeatId) ?? page.motionBeats?.[0] ?? null;

  const handleToggleAnimationWorkspace = () => {
    if (workspaceMode === "design") {
      onEnsureAnimationBeats(page.id);
      setWorkspaceMode("animation");
      return;
    }

    setWorkspaceMode("design");
  };

  return (
    <div className="app-shell">
      <TopBar
        projectName={project.name}
        isSaved={isSaved}
        searchOpen={searchOpen}
        canUndo={canUndo}
        canRedo={canRedo}
        onBackToHome={onBackToHome}
        onSearch={onSearch}
        onUndo={onUndo}
        onRedo={onRedo}
        onOpenTemplate={onOpenTemplate}
        onExport={onExport}
        bottomStripOpen={bottomStripOpen}
        onToggleBottomStrip={onToggleBottomStrip}
      />

      <div className="editor-body">
        <div className="workspace">
          <ProjectTree
            project={project}
            selectedPageId={page.id}
            collapsed={leftCollapsed}
            onToggle={onToggleLeftRail}
            onSelectPage={onSelectPage}
            onRenamePage={onRenamePage}
            onTogglePageVisible={onTogglePageVisible}
            onAddPage={() => onAddPage(project.id)}
          />

          {workspaceMode === "animation" ? (
            <AnimationWorkspace
              page={page}
              selectedLayerId={selectedLayer?.id ?? ""}
              selectedLayerIds={selectedLayerIds}
              activeBeatId={activeBeat?.id ?? null}
              activeSide={activeBeatSide}
              onClose={() => setWorkspaceMode("design")}
              onSelectBeat={(beatId) => setActiveBeatId(beatId)}
              onSelectSide={setActiveBeatSide}
              onSelectLayer={(layerId) => onSelectLayer(layerId)}
              onUpdateBeatLayerState={onUpdateAnimationBeatLayerState}
            />
          ) : (
            <CanvasStage
              page={page}
              selectedLayerId={selectedLayer?.id ?? ""}
              selectedLayerIds={selectedLayerIds}
              onSelectLayer={onSelectLayer}
              onSelectLayers={onSelectLayers}
              onAddLayer={onAddLayer}
              onImportImage={onImportImage}
              onReplaceImage={onReplaceImage}
              onUpdateLayerContent={onUpdateLayerContent}
              onUpdateLayerStyle={onUpdateLayerStyle}
              onUpdateLayerTransform={onUpdateLayerTransform}
              onUpdateMultipleLayerTransforms={onUpdateMultipleLayerTransforms}
            />
          )}

          <InspectorPanel
            page={page}
            selectedLayer={selectedLayer}
            selectedLayerIds={selectedLayerIds}
            layers={pageLayers}
            onSelectLayer={onSelectLayer}
            pageName={page.name}
            collapsed={rightCollapsed}
            onToggle={onToggleRightRail}
            onRenameLayer={onUpdateLayerName}
            onUpdateLayerStyle={onUpdateLayerStyle}
            onUpdateLayerFill={onUpdateLayerFill}
            onUpdateLayerTransform={onUpdateLayerTransform}
            onUpdateSelectedLayerStyles={onUpdateSelectedLayerStyles}
            onSnapLayers={onSnapLayers}
            onArrangeLayers={onArrangeLayers}
            onAlignLayers={onAlignLayers}
            onDistributeLayers={onDistributeLayers}
            onToggleGroupSelection={onToggleGroupSelection}
            onToggleLayerVisible={onToggleLayerVisible}
            onToggleLayerLocked={onToggleLayerLocked}
            onReplaceImage={onReplaceImage}
            onDuplicateLayer={onDuplicateLayer}
            onDeleteLayer={onDeleteLayer}
            onReorderLayer={onReorderLayer}
            isAnimationWorkspaceOpen={workspaceMode === "animation"}
            activeAnimationBeat={activeBeat}
            activeAnimationSide={activeBeatSide}
            onSelectAnimationBeat={setActiveBeatId}
            onSelectAnimationSide={setActiveBeatSide}
            onUpdateAnimationBeatDuration={onUpdateAnimationBeatDuration}
            onUpdateAnimationBeatEasing={onUpdateAnimationBeatEasing}
            onUpdateAnimationBeatLayerState={onUpdateAnimationBeatLayerState}
            onSeedAnimationBeatFromPrevious={onSeedAnimationBeatFromPrevious}
            onAddAnimationBeatAfter={onAddAnimationBeatAfter}
            onInvertAnimationBeat={onInvertAnimationBeat}
            onDuplicateAnimationBeat={onDuplicateAnimationBeat}
            onDeleteAnimationBeat={onDeleteAnimationBeat}
            onToggleAnimationWorkspace={handleToggleAnimationWorkspace}
          />
        </div>

        <BottomStrip
          isOpen={bottomStripOpen}
          onToggle={onToggleBottomStrip}
          pages={orderedPages}
          selectedPageId={page.id}
          onSelectPage={onSelectPage}
          onRenamePage={onRenamePage}
          onReorderPage={onReorderPage}
          onSetPageDuration={onSetPageDuration}
          notes={pageNotes}
          onAddNote={onAddNote}
          onDeleteNote={onDeleteNote}
          isPlaying={isPlaying}
          playheadSeconds={playheadSeconds}
          totalDuration={totalDuration}
          onTogglePlayback={onTogglePlayback}
          onScrub={onScrub}
        />
      </div>

      <TemplateChooser
        isOpen={showTemplateChooser}
        onClose={onCloseTemplateChooser}
        onUseTemplate={onUseTemplate}
      />

      <ExportDialog isOpen={showExport} onClose={onCloseExport} page={page} />
    </div>
  );
}
