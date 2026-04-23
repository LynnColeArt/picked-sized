import { templateLibrary, type PocketProject } from "@/lib/mockData";

interface HomeScreenProps {
  projects: PocketProject[];
  onOpenProject: (projectId: string) => void;
  onCreateFromTemplate: () => void;
  onStartBlank: () => void;
  searchOpen: boolean;
  onToggleSearch: () => void;
  onReturnHome: () => void;
}

export function HomeScreen({
  projects,
  onOpenProject,
  onCreateFromTemplate,
  onStartBlank,
  searchOpen,
  onToggleSearch,
  onReturnHome
}: HomeScreenProps) {
  return (
    <div className="home-shell">
      <header className="top-bar home-top-bar">
        <div className="title-block">
          <h1>PocketSized</h1>
          <span className="muted">Creative presentations for teams</span>
        </div>
        <div className="top-actions">
          <button className="btn ghost" onClick={onReturnHome}>
            Home
          </button>
          <button className="btn" onClick={onToggleSearch}>
            {searchOpen ? "Close search" : "Search"}
          </button>
        </div>
      </header>

      <main className="home-content">
        <section className="home-column">
          <div className="home-section-title">Recent work</div>
          {projects.map((project) => (
            <button
              className="project-card"
              key={project.id}
              onClick={() => onOpenProject(project.id)}
            >
              <div className="card-title">{project.name}</div>
              <div className="muted">{project.updatedAt}</div>
              <div className="card-meta">{project.collaborators.map((user) => user.name).join(", ")}</div>
            </button>
          ))}
          <button className="project-card add" onClick={onStartBlank}>
            + Start blank
          </button>
        </section>

        <section className="home-column">
          <div className="home-section-title">Start fast</div>
          <div className="template-grid">
            {templateLibrary.map((template) => (
              <article className="template-card" key={template.id}>
                <div
                  className="template-cover"
                  style={{ background: template.preview }}
                  aria-hidden="true"
                />
                <div>
                  <div className="card-title">{template.name}</div>
                  <div className="muted">{template.category}</div>
                </div>
              </article>
            ))}
          </div>
          <button className="btn primary" onClick={onCreateFromTemplate}>
            Start from template
          </button>
        </section>
      </main>
    </div>
  );
}
