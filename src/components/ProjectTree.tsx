import { useState } from "react";
import { type PocketProject } from "@/lib/mockData";

interface ProjectTreeProps {
  project: PocketProject;
  selectedPageId: string;
  collapsed: boolean;
  onToggle: () => void;
  onSelectPage: (pageId: string) => void;
  onRenamePage: (pageId: string, title: string) => void;
  onTogglePageVisible: (pageId: string) => void;
  onAddPage: () => void;
}

export function ProjectTree({
  project,
  selectedPageId,
  collapsed,
  onToggle,
  onSelectPage,
  onRenamePage,
  onTogglePageVisible,
  onAddPage
}: ProjectTreeProps) {
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [editingPageName, setEditingPageName] = useState("");

  const startRename = (pageId: string, currentName: string) => {
    setEditingPageId(pageId);
    setEditingPageName(currentName);
  };

  const submitRename = (pageId: string) => {
    const trimmed = editingPageName.trim();
    if (trimmed) {
      onRenamePage(pageId, trimmed);
    }
    setEditingPageId(null);
    setEditingPageName("");
  };

  return (
    <aside className={`left-rail ${collapsed ? "collapsed" : ""}`}>
      <div className="rail-header">
        <span>{collapsed ? "☰" : "Project"}</span>
        <button className="btn ghost" onClick={onToggle}>
          {collapsed ? "»" : "«"}
        </button>
      </div>

      {collapsed ? (
        <div className="rail-collapsed-actions">
          <button className="btn icon-only">＋</button>
        </div>
      ) : (
        <>
          <div className="rail-section">
            <div className="rail-title">
              <span>Slides</span>
              <button className="btn ghost" onClick={onAddPage}>
                +
              </button>
            </div>
            {project.sections.map((section) => (
              <div className="tree-section" key={section.id}>
                <div className="tree-section-title">{section.name}</div>
                {section.pageIds.map((pageId) => {
                  const page = project.pages.find((item) => item.id === pageId);
                  if (!page) return null;
                  const isVisible = page.visible !== false;
                  const isEditing = editingPageId === page.id;
                  return (
                    <div
                      className={`tree-page ${page.id === selectedPageId ? "active" : ""} ${
                        isVisible ? "" : "draft"
                      }`}
                      key={page.id}
                    >
                      {isEditing ? (
                        <input
                          className="tree-page-name-input"
                          value={editingPageName}
                          autoFocus
                          onChange={(event) => setEditingPageName(event.target.value)}
                          onBlur={() => submitRename(page.id)}
                          onClick={(event) => event.stopPropagation()}
                          onMouseDown={(event) => event.stopPropagation()}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault();
                              submitRename(page.id);
                            } else if (event.key === "Escape") {
                              setEditingPageId(null);
                              setEditingPageName("");
                            }
                          }}
                        />
                      ) : (
                        <button
                          type="button"
                          className="tree-page-main"
                          onClick={() => onSelectPage(page.id)}
                          onDoubleClick={() => startRename(page.id, page.name)}
                        >
                          <span>{page.name}</span>
                          <span className="page-meta">{page.layers.length}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className={`tree-page-visibility ${isVisible ? "active" : ""}`}
                        title={isVisible ? "Move slide to drafts" : "Include slide in timeline"}
                        aria-label={isVisible ? "Move slide to drafts" : "Include slide in timeline"}
                        onClick={() => onTogglePageVisible(page.id)}
                      >
                        {isVisible ? "●" : "○"}
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="rail-section">
            <div className="rail-title">Templates</div>
            <button className="btn ghost">New blank slide</button>
          </div>
        </>
      )}

      {collapsed || (
        null
      )}
    </aside>
  );
}
