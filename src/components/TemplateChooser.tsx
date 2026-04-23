import { templateLibrary } from "@/lib/mockData";

interface TemplateChooserProps {
  isOpen: boolean;
  onClose: () => void;
  onUseTemplate: (templateId: string) => void;
}

export function TemplateChooser({ isOpen, onClose, onUseTemplate }: TemplateChooserProps) {
  if (!isOpen) return null;

  return (
    <div className="modal-wrap">
      <div className="modal">
        <div className="modal-header">
          <h2>Template chooser</h2>
          <button className="btn ghost" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="template-grid modal-grid">
          {templateLibrary.map((template) => (
            <article className="template-card" key={template.id}>
              <div className="template-cover" style={{ background: template.preview }} />
              <div>
                <div className="card-title">{template.name}</div>
                <div className="muted">{template.category}</div>
                <button className="btn" onClick={() => onUseTemplate(template.id)}>
                  Use template
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
