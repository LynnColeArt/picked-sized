import { useEffect, useMemo, useRef, useState } from "react";
import type {
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent
} from "react";
import { type PocketPage, type ProjectNote } from "@/lib/mockData";

interface BottomStripProps {
  isOpen: boolean;
  onToggle: () => void;
  pages: PocketPage[];
  selectedPageId: string;
  onSelectPage: (pageId: string) => void;
  onRenamePage: (pageId: string, title: string) => void;
  onReorderPage: (sourcePageId: string, targetPageId: string | null) => void;
  onSetPageDuration: (pageId: string, durationSec: number) => void;
  notes: ProjectNote[];
  onAddNote: (body: string) => void;
  onDeleteNote: (noteId: string) => void;
  isPlaying: boolean;
  playheadSeconds: number;
  totalDuration: number;
  onTogglePlayback: () => void;
  onScrub: (value: number) => void;
}

interface TimelineItem {
  id: string;
  name: string;
  duration: number;
  start: number;
}

interface TimelineDragState {
  pageId: string;
  pointerId: number | null;
  startX: number;
  startY: number;
  hasMoved: boolean;
}

export function BottomStrip({
  isOpen,
  onToggle,
  pages,
  selectedPageId,
  onSelectPage,
  onRenamePage,
  onReorderPage,
  onSetPageDuration,
  notes,
  onAddNote,
  onDeleteNote,
  isPlaying,
  playheadSeconds,
  totalDuration,
  onTogglePlayback,
  onScrub
}: BottomStripProps) {
  const [mode, setMode] = useState<"timeline" | "notes">("timeline");
  const [draft, setDraft] = useState("");
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [editingPageName, setEditingPageName] = useState("");
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [resizingId, setResizingId] = useState<string | null>(null);

  const timelineRef = useRef<HTMLDivElement | null>(null);
  const timelineDragState = useRef<TimelineDragState | null>(null);
  const suppressTimelineClick = useRef(false);
  const resizeStartXRef = useRef(0);
  const resizeStartDurationRef = useRef(0);
  const resizeSecondsPerPixelRef = useRef(0);

  const timelineItems = useMemo<TimelineItem[]>(() => {
    let cursor = 0;

    return pages.map((page) => {
      const item = {
        id: page.id,
        name: page.name,
        duration: page.durationSec,
        start: cursor
      };
      cursor += page.durationSec;
      return item;
    });
  }, [pages]);

  useEffect(() => {
    if (!resizingId) return;

    const onPointerMove = (event: globalThis.PointerEvent) => {
      const pageId = resizingId;
      const deltaPx = event.clientX - resizeStartXRef.current;
      const candidate = Math.round(
        resizeStartDurationRef.current + deltaPx * resizeSecondsPerPixelRef.current
      );
      const safeDuration = Math.max(1, candidate);
      onSetPageDuration(pageId, safeDuration);
    };

    const onPointerUp = () => {
      setResizingId(null);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp, { once: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [resizingId, onSetPageDuration]);

  useEffect(() => {
    return () => {
      window.removeEventListener("pointermove", handleTimelinePointerMove);
      window.removeEventListener("pointerup", handleTimelinePointerUp);
      window.removeEventListener("pointercancel", cancelTimelineDrag);
      window.removeEventListener("mousemove", handleTimelineMouseMove);
      window.removeEventListener("mouseup", handleTimelineMouseUp);
    };
  }, [timelineItems]);

  const activeTimelineItem = useMemo(() => {
    if (totalDuration <= 0 || timelineItems.length === 0) return timelineItems.at(0) ?? null;

    return (
      timelineItems.find(
        (entry) => playheadSeconds >= entry.start && playheadSeconds < entry.start + entry.duration
      ) ?? timelineItems.at(-1) ?? null
    );
  }, [playheadSeconds, timelineItems, totalDuration]);

  const handleResizeStart = (pageId: string, event: ReactPointerEvent<HTMLSpanElement>) => {
    event.preventDefault();
    event.stopPropagation();

    if (totalDuration <= 0) {
      return;
    }

    const startItem = timelineItems.find((item) => item.id === pageId);
    if (!startItem) {
      return;
    }

    const trackWidth = timelineRef.current?.clientWidth || 1;
    resizeStartXRef.current = event.clientX;
    resizeStartDurationRef.current = startItem.duration;
    resizeSecondsPerPixelRef.current = totalDuration / trackWidth;
    setResizingId(pageId);
  };

  const startRename = (pageId: string, currentName: string) => {
    setEditingPageId(pageId);
    setEditingPageName(currentName);
  };

  const cancelRename = () => {
    setEditingPageId(null);
    setEditingPageName("");
  };

  const submitRename = (pageId: string) => {
    const trimmed = editingPageName.trim();
    if (trimmed) {
      onRenamePage(pageId, trimmed);
    }
    cancelRename();
  };

  const cancelTimelineDrag = () => {
    timelineDragState.current = null;
    setDraggingId(null);
    setDropTargetId(null);
    window.removeEventListener("pointermove", handleTimelinePointerMove);
    window.removeEventListener("pointerup", handleTimelinePointerUp);
    window.removeEventListener("pointercancel", cancelTimelineDrag);
    window.removeEventListener("mousemove", handleTimelineMouseMove);
    window.removeEventListener("mouseup", handleTimelineMouseUp);
  };

  const updateTimelineDragMove = (clientX: number, clientY: number) => {
    const dragState = timelineDragState.current;
    if (!dragState) return false;

    const deltaX = clientX - dragState.startX;
    const deltaY = clientY - dragState.startY;
    if (!dragState.hasMoved && Math.hypot(deltaX, deltaY) > 4) {
      dragState.hasMoved = true;
      setDraggingId(dragState.pageId);
    }

    if (!dragState.hasMoved) return false;

    const hitTarget = document
      .elementsFromPoint(clientX, clientY)
      .map((element) => element.closest<HTMLElement>("[data-timeline-id], [data-timeline-end]"))
      .find((element): element is HTMLElement => Boolean(element));

    if (hitTarget?.dataset.timelineEnd === "true") {
      setDropTargetId("__end__");
    } else {
      setDropTargetId(hitTarget?.dataset.timelineId ?? null);
    }

    return true;
  };

  const finishTimelineDrag = (clientX: number, clientY: number) => {
    const dragState = timelineDragState.current;
    if (!dragState) return;

    if (dragState.hasMoved) {
      suppressTimelineClick.current = true;

      const hitTarget = document
        .elementsFromPoint(clientX, clientY)
        .map((element) => element.closest<HTMLElement>("[data-timeline-id], [data-timeline-end]"))
        .find((element): element is HTMLElement => Boolean(element));

      if (hitTarget?.dataset.timelineEnd === "true") {
        onReorderPage(dragState.pageId, null);
      } else {
        const targetPageId = hitTarget?.dataset.timelineId ?? null;
        if (targetPageId && targetPageId !== dragState.pageId) {
          const sourceIndex = timelineItems.findIndex((item) => item.id === dragState.pageId);
          const targetIndex = timelineItems.findIndex((item) => item.id === targetPageId);
          const destinationId =
            sourceIndex < targetIndex
              ? timelineItems[targetIndex + 1]?.id ?? null
              : targetPageId;
          onReorderPage(dragState.pageId, destinationId);
        }
      }
    }

    cancelTimelineDrag();
  };

  const handleTimelinePointerMove = (event: globalThis.PointerEvent) => {
    const dragState = timelineDragState.current;
    if (!dragState || dragState.pointerId !== event.pointerId) return;
    if (updateTimelineDragMove(event.clientX, event.clientY)) event.preventDefault();
  };

  const handleTimelinePointerUp = (event: globalThis.PointerEvent) => {
    const dragState = timelineDragState.current;
    if (!dragState || dragState.pointerId !== event.pointerId) return;
    finishTimelineDrag(event.clientX, event.clientY);
  };

  const handleTimelineMouseMove = (event: MouseEvent) => {
    const dragState = timelineDragState.current;
    if (!dragState || dragState.pointerId !== null) return;
    if (updateTimelineDragMove(event.clientX, event.clientY)) event.preventDefault();
  };

  const handleTimelineMouseUp = (event: MouseEvent) => {
    const dragState = timelineDragState.current;
    if (!dragState || dragState.pointerId !== null) return;
    finishTimelineDrag(event.clientX, event.clientY);
  };

  const startTimelineDrag = (
    event: ReactPointerEvent<HTMLDivElement> | ReactMouseEvent<HTMLDivElement>,
    pageId: string
  ) => {
    if (timelineDragState.current || resizingId) return;
    if (
      event.target instanceof Element &&
      event.target.closest("[data-timeline-interactive='true']")
    ) {
      return;
    }

    timelineDragState.current = {
      pageId,
      pointerId: "pointerId" in event ? event.pointerId : null,
      startX: event.clientX,
      startY: event.clientY,
      hasMoved: false
    };

    if ("pointerId" in event) {
      window.addEventListener("pointermove", handleTimelinePointerMove);
      window.addEventListener("pointerup", handleTimelinePointerUp);
      window.addEventListener("pointercancel", cancelTimelineDrag);
    } else {
      window.addEventListener("mousemove", handleTimelineMouseMove);
      window.addEventListener("mouseup", handleTimelineMouseUp);
    }
  };

  const safeParseDuration = (value: string) => {
    const parsed = Number.parseInt(value, 10);
    if (!Number.isFinite(parsed)) return 1;
    return parsed;
  };

  if (!isOpen) {
    return (
      <section className="bottom-strip collapsed">
        <div className="bottom-strip-tabbar">
          <div className="bottom-strip-title">Details</div>
          <div className="bottom-strip-modes">
            <button
              className={`btn ghost ${mode === "timeline" ? "active" : ""}`}
              onClick={() => {
                setMode("timeline");
                onToggle();
              }}
            >
              Timeline
            </button>
            <button
              className={`btn ghost ${mode === "notes" ? "active" : ""}`}
              onClick={() => {
                setMode("notes");
                onToggle();
              }}
            >
              Notes
            </button>
          </div>
          <button className="btn ghost" onClick={onToggle}>
            Show
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="bottom-strip open">
      <div className="bottom-strip-tabbar">
        <div className="bottom-strip-title">Details</div>
        <div className="bottom-strip-modes">
          <button
            className={`btn ghost ${mode === "timeline" ? "active" : ""}`}
            onClick={() => setMode("timeline")}
          >
            Timeline
          </button>
          <button
            className={`btn ghost ${mode === "notes" ? "active" : ""}`}
            onClick={() => setMode("notes")}
          >
            Notes
          </button>
        </div>
        <button className="btn ghost" onClick={onToggle}>
          Hide
        </button>
      </div>

      {mode === "timeline" ? (
        <div className="timeline-wrap">
          <div className="timeline-controls">
            <button className="btn" onClick={onTogglePlayback} disabled={totalDuration <= 0}>
              {isPlaying ? "Pause" : "Play"}
            </button>
            <input
              type="range"
              min={0}
              max={totalDuration || 0}
              value={playheadSeconds}
              step={0.1}
              onChange={(event) => onScrub(Number.parseFloat(event.target.value))}
              className="timeline-range"
              disabled={totalDuration <= 0}
            />
            <span className="muted timeline-timecode">
              {playheadSeconds.toFixed(1)}s / {totalDuration.toFixed(1)}s
            </span>
          </div>

          <div
            className="timeline-track"
            ref={timelineRef}
          >
            {timelineItems.length === 0 ? (
              <div className="timeline-empty">
                No slides in the timeline. Re-enable a draft slide from the slide list.
              </div>
            ) : null}
            {timelineItems.map((item) => {
              const ratio = totalDuration
                ? (item.duration / totalDuration) * 100
                : 100 / (timelineItems.length || 1);
              const isActive = activeTimelineItem?.id === item.id;
              const isSelected = item.id === selectedPageId;
              const isDropTarget = dropTargetId === item.id;
              const isResizing = resizingId === item.id;

              return (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  data-timeline-id={item.id}
                  className={`timeline-track-item ${isActive ? "active" : ""} ${
                    isSelected ? "selected" : ""
                  } ${isDropTarget ? "drop-target" : ""} ${draggingId === item.id ? "dragging" : ""}`}
                  style={{ width: `${ratio}%`, minWidth: "48px" }}
                  onPointerDownCapture={(event) => {
                    if (event.button !== 0) return;
                    startTimelineDrag(event, item.id);
                  }}
                  onMouseDownCapture={(event) => {
                    if (event.button !== 0) return;
                    startTimelineDrag(event, item.id);
                  }}
                  onClick={() => {
                    if (suppressTimelineClick.current) {
                      suppressTimelineClick.current = false;
                      return;
                    }
                    onSelectPage(item.id);
                    onScrub(item.start);
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" && event.key !== " ") return;
                    event.preventDefault();
                    onSelectPage(item.id);
                    onScrub(item.start);
                  }}
                >
                  {editingPageId === item.id ? (
                    <input
                      className="timeline-name-input"
                      data-timeline-interactive="true"
                      value={editingPageName}
                      autoFocus
                      onChange={(event) => setEditingPageName(event.target.value)}
                      onBlur={() => submitRename(item.id)}
                      onClick={(event) => event.stopPropagation()}
                      onPointerDown={(event) => event.stopPropagation()}
                      onMouseDown={(event) => event.stopPropagation()}
                      onKeyDown={(event) => {
                        event.stopPropagation();
                        if (event.key === "Enter") {
                          event.preventDefault();
                          submitRename(item.id);
                        } else if (event.key === "Escape") {
                          event.preventDefault();
                          cancelRename();
                        }
                      }}
                    />
                  ) : (
                    <span
                      className="timeline-name"
                      title={item.name}
                      onDoubleClick={(event) => {
                        event.stopPropagation();
                        startRename(item.id, item.name);
                      }}
                    >
                      {item.name}
                    </span>
                  )}
                  <input
                    className="timeline-duration-input"
                    data-timeline-interactive="true"
                    type="number"
                    min={1}
                    max={60}
                    value={item.duration}
                    onClick={(event) => event.stopPropagation()}
                    onPointerDown={(event) => event.stopPropagation()}
                    onMouseDown={(event) => event.stopPropagation()}
                    onKeyDown={(event) => event.stopPropagation()}
                    onChange={(event) => {
                      onSetPageDuration(item.id, safeParseDuration(event.target.value));
                    }}
                  />
                  <span className="muted">{item.duration}s</span>
                  <span
                    className={`timeline-resize-handle ${isResizing ? "active" : ""}`}
                    data-timeline-interactive="true"
                    draggable={false}
                    onPointerDown={(event) => handleResizeStart(item.id, event)}
                    onClick={(event) => event.stopPropagation()}
                    aria-label="Adjust frame duration"
                    title="Drag horizontally to change this scene duration"
                  >
                    <span />
                    <span />
                    <span />
                  </span>
                </div>
              );
            })}

            {draggingId ? (
              <div className={`timeline-dropzone ${dropTargetId === "__end__" ? "active" : ""}`} data-timeline-end="true">
                Drop here to move to end
              </div>
            ) : null}
          </div>

          <p className="muted timeline-footnote">
            Drag a frame to reorder and use the right-hand handle to change its length. Total
            duration updates automatically as you resize. 
          </p>
        </div>
      ) : (
        <div className="notes-wrap">
          <div className="notes-list">
            {notes.length ? (
              notes.map((note) => (
                <article className="note-card" key={note.id}>
                  <div className="note-head">
                    <strong>{note.author}</strong>
                    <span className="muted">{note.createdAt}</span>
                    <button className="btn ghost" onClick={() => onDeleteNote(note.id)}>
                      Delete
                    </button>
                  </div>
                  <div>{note.body}</div>
                </article>
              ))
            ) : (
              <p className="muted">No notes yet for this slide.</p>
            )}
          </div>

          <div className="notes-composer">
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Add a note for this slide"
            />
            <button
              className="btn"
              onClick={() => {
                onAddNote(draft);
                setDraft("");
              }}
            >
              Add note
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
