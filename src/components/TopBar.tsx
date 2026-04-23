interface TopBarProps {
  projectName: string;
  isSaved: boolean;
  searchOpen: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onBackToHome: () => void;
  onSearch: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenTemplate: () => void;
  onExport: () => void;
  bottomStripOpen: boolean;
  onToggleBottomStrip: () => void;
}

export function TopBar({
  projectName,
  isSaved,
  searchOpen,
  canUndo,
  canRedo,
  onBackToHome,
  onSearch,
  onUndo,
  onRedo,
  onOpenTemplate,
  onExport,
  bottomStripOpen,
  onToggleBottomStrip
}: TopBarProps) {
  return (
    <header className="top-bar">
      <div className="title-block">
        <button className="btn ghost" onClick={onBackToHome}>
          PocketSized
        </button>
        <span className="title-sub">/ {projectName}</span>
        <span className="save-pill">{isSaved ? "Saved" : "Unsaved"}</span>
      </div>
      <div className="top-actions">
        <button className="btn ghost" onClick={onSearch}>
          {searchOpen ? "Search open" : "Search"}
        </button>
        <button className="btn ghost" onClick={onUndo} disabled={!canUndo}>
          Undo
        </button>
        <button className="btn ghost" onClick={onRedo} disabled={!canRedo}>
          Redo
        </button>
        <button className="btn ghost" onClick={onToggleBottomStrip}>
          {bottomStripOpen ? "Hide details" : "Show details"}
        </button>
        <button className="btn" onClick={onOpenTemplate}>
          Templates
        </button>
        <button className="btn primary" onClick={onExport}>
          Export
        </button>
      </div>
    </header>
  );
}
