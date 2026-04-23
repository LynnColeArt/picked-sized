import { useState } from "react";
import { buildExportSummary } from "@/lib/exportContract";
import { exportCurrentPage, type ExportFormat } from "@/lib/exportRenderer";
import { type PocketPage } from "@/lib/mockData";

interface ExportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  page: PocketPage;
}

export function ExportDialog({ isOpen, onClose, page }: ExportDialogProps) {
  const [format, setFormat] = useState<ExportFormat>("PDF");
  const [quality, setQuality] = useState(8);
  const [isRendering, setIsRendering] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [statusTone, setStatusTone] = useState<"success" | "error">("success");
  const exportSummary = buildExportSummary(page);

  const handleRender = async () => {
    setStatusMessage("");
    setIsRendering(true);

    try {
      const result = await exportCurrentPage(page, format, quality);
      setStatusTone("success");
      setStatusMessage(
        `${result.fileName} downloaded at ${result.pixelWidth} × ${result.pixelHeight}.`
      );
    } catch (error) {
      setStatusTone("error");
      setStatusMessage(error instanceof Error ? error.message : "Pocket couldn’t finish export.");
    } finally {
      setIsRendering(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-wrap">
      <div className="modal">
        <div className="modal-header">
          <h2>Export</h2>
          <button className="btn ghost" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="property-block">
          <label>Output format</label>
          <div className="format-row">
            <button
              className={`btn ghost ${format === "PNG" ? "active" : ""}`}
              onClick={() => setFormat("PNG")}
            >
              PNG
            </button>
            <button
              className={`btn ghost ${format === "PDF" ? "active" : ""}`}
              onClick={() => setFormat("PDF")}
            >
              PDF
            </button>
            <button
              className={`btn ghost ${format === "MP4" ? "active" : ""}`}
              onClick={() => setFormat("MP4")}
            >
              MP4
            </button>
          </div>
          <div className="export-summary-grid">
            <div className="export-summary-card">
              <span className="export-summary-label">Canvas frame</span>
              <strong>
                {exportSummary.aspect} · {exportSummary.pixelWidth} × {exportSummary.pixelHeight}
              </strong>
            </div>
            <div className="export-summary-card">
              <span className="export-summary-label">Visible layers</span>
              <strong>{exportSummary.visibleLayerCount}</strong>
            </div>
            <div className="export-summary-card">
              <span className="export-summary-label">Rendering on canvas</span>
              <strong>{exportSummary.onCanvasLayerCount}</strong>
            </div>
            <div className="export-summary-card">
              <span className="export-summary-label">Clipped at export edge</span>
              <strong>{exportSummary.clippedLayerCount}</strong>
            </div>
          </div>
          {exportSummary.overflowOnlyLayerCount > 0 ? (
            <div className="export-rule-note">
              {exportSummary.overflowOnlyLayerCount} visible layer
              {exportSummary.overflowOnlyLayerCount === 1 ? "" : "s"} currently sit entirely
              outside the canvas and will not render in export.
            </div>
          ) : null}
          <div className="export-rule-note">
            Export uses only the slide canvas. Workspace overflow, crop staging, guides, handles,
            and editor chrome are excluded.
          </div>
          {statusMessage ? (
            <div className={`export-status-note ${statusTone}`} aria-live="polite">
              {statusMessage}
            </div>
          ) : null}
          <label>Quality</label>
          <input
            type="range"
            min={1}
            max={10}
            value={quality}
            onChange={(event) => setQuality(Number(event.target.value))}
            onDoubleClick={() => setQuality(8)}
          />
          <button className="btn primary" onClick={handleRender} disabled={isRendering}>
            {isRendering ? "Rendering…" : format === "MP4" ? "Explain MP4" : `Download ${format}`}
          </button>
        </div>
      </div>
    </div>
  );
}
