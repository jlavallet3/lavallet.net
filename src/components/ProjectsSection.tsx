import { useEffect, useRef, useState } from "react";
import { projects, type Project, type ProjectStatus } from "../data/projects";
import { trackClick } from "../lib/analytics";
import { SectionHeadingBar, SectionPanel, useSectionCollapse } from "./SectionCollapse";

export function ProjectsSection() {
  const [active, setActive] = useState<Project | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { expanded } = useSectionCollapse("work");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (active && !dialog.open) dialog.showModal();
    if (!active && dialog.open) dialog.close();
  }, [active]);

  return (
    <section
      id="work"
      className={`border-t border-line${expanded ? "" : " is-collapsed"}`}
      aria-labelledby="work-heading"
    >
      <div className={`section-shell mx-auto max-w-6xl px-5 ${expanded ? "" : "is-collapsed"}`}>
        <SectionHeadingBar sectionId="work" kicker="02 — Work" title="Project showcase" updated />
        <SectionPanel sectionId="work">
        <p className="mt-4 max-w-2xl text-muted">
          Four apps the family can actually use. Each one keeps household data in its own store, and each one has a
          one-click Demo Mode: pre-seeded sample data, isolated from the real rows, so every feature can be tried
          without touching personal data. Status and links live in{" "}
          <span className="font-mono text-sm">src/data/projects.ts</span>.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {projects.map((project) => (
            <article key={project.slug} className={`panel flex flex-col p-5 ${cardHighlightClass(project.status)}`}>
              <div className="flex items-start justify-between gap-3">
                <h3 className="min-w-0 font-display text-2xl font-semibold tracking-tight">{project.name}</h3>
                <StatusBadge status={project.status} />
              </div>
              <p className="mt-3 text-muted">{project.summary}</p>
              <p className="mt-3 rounded-xl border border-line px-3 py-2 text-sm text-muted">
                <span className="font-semibold text-ink">Demo Mode.</span> {project.demoMode}
              </p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {project.stack.map((item) => (
                  <li key={item} className="chip">
                    {item}
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-solid"
                  onClick={() => {
                    trackClick(`/clicks/${project.slug}/architecture`, "project_architecture_opened", {
                      projectId: project.slug,
                      projectTitle: project.name,
                    });
                    setActive(project);
                  }}
                >
                  Architecture
                </button>
                {project.liveUrl ? (
                  <a
                    className="btn"
                    href={project.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() =>
                      trackClick(`/clicks/${project.slug}/demo`, "portfolio_cta_clicked", {
                        label: "Live Demo",
                        target: project.liveUrl ?? "",
                        projectId: project.slug,
                        clickType: "demo",
                      })
                    }
                  >
                    Live Demo
                  </a>
                ) : (
                  <button type="button" className="btn" disabled>
                    Live Demo · Coming soon
                  </button>
                )}
                {project.repoUrl ? (
                  <a
                    className="btn"
                    href={project.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() =>
                      trackClick(`/clicks/${project.slug}/repo`, "portfolio_cta_clicked", {
                        label: "GitHub Repo",
                        target: project.repoUrl ?? "",
                        projectId: project.slug,
                        clickType: "repo",
                      })
                    }
                  >
                    GitHub Repo
                  </a>
                ) : (
                  <button type="button" className="btn" disabled>
                    GitHub · Coming soon
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
        </SectionPanel>
      </div>

      <dialog
        ref={dialogRef}
        className="modal"
        aria-labelledby="project-arch-title"
        onClose={() => setActive(null)}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            trackClick("/clicks/projects/architecture/close", "project_architecture_closed");
            setActive(null);
          }
        }}
      >
        {active ? (
          <ArchitectureDialog
            project={active}
            onClose={() => {
              trackClick("/clicks/projects/architecture/close", "project_architecture_closed");
              setActive(null);
            }}
          />
        ) : null}
      </dialog>
    </section>
  );
}

function cardHighlightClass(status: ProjectStatus): string {
  switch (status) {
    case "Preview":
      return "panel-preview";
    case "Live":
    case "In Progress":
      return "panel-complete";
    case "Planned":
      return "";
  }
}

function statusChipClass(status: ProjectStatus): string {
  switch (status) {
    case "Live":
      return "chip chip-live";
    case "Preview":
      return "chip chip-preview";
    case "In Progress":
      return "chip chip-progress";
    case "Planned":
      return "chip";
  }
}

function StatusBadge({ status }: { status: ProjectStatus }) {
  return <span className={`${statusChipClass(status)} shrink-0 whitespace-nowrap`}>{status}</span>;
}

function ArchitectureDialog({ project, onClose }: { project: Project; onClose: () => void }) {
  return (
    <div className="max-h-[min(86vh,50rem)] overflow-y-auto p-5 md:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="kicker">Architecture</p>
          <h3 id="project-arch-title" className="mt-2 font-display text-3xl font-semibold tracking-tight">
            {project.name}
          </h3>
        </div>
        <button type="button" className="btn" onClick={onClose}>
          Close
        </button>
      </div>
      <p className="mt-4 text-muted">{project.architecture.summary}</p>
      <p className="mt-4 rounded-xl border border-line bg-paper-2 px-4 py-3 text-sm">
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-signal">Real app · Demo Mode</span>
        <span className="mt-2 block text-ink">
          This is a usable personal app for one family. Demo Mode is one click and loads pre-seeded sample data in an
          isolated workspace. Employers can exercise every feature. The family's own data stays untouched.
        </span>
        <span className="mt-2 block text-muted">{project.demoMode}</span>
      </p>
      <ul className="mt-4 flex flex-wrap gap-2">
        {project.stack.map((item) => (
          <li key={item} className="chip">
            {item}
          </li>
        ))}
      </ul>

      <ol className="rail">
        {project.architecture.flow.map((step, index) => (
          <li key={step.title}>
            <span className="rail-index">{index + 1}</span>
            <h4 className="font-display text-lg font-semibold">{step.title}</h4>
            <p className="text-sm text-muted">{step.detail}</p>
          </li>
        ))}
      </ol>

      <div className="mt-2 grid gap-3 md:grid-cols-2">
        <article className="rounded-xl border border-line p-4">
          <h4 className="font-mono text-[11px] uppercase tracking-[0.14em] text-signal">Foundry role</h4>
          <p className="mt-2 text-sm">{project.architecture.foundry}</p>
        </article>
        <article className="rounded-xl border border-line p-4">
          <h4 className="font-mono text-[11px] uppercase tracking-[0.14em] text-signal">Grounding</h4>
          <p className="mt-2 text-sm">{project.architecture.grounding}</p>
        </article>
      </div>

      <h4 className="mt-6 font-display text-lg font-semibold">Cost design · $0/mo free tiers</h4>
      <table className="mt-3 w-full border-collapse text-left text-sm">
        <caption className="sr-only">Free-tier cost design for {project.name}</caption>
        <thead>
          <tr className="border-b border-line text-faint">
            <th className="py-2 pr-3 font-mono text-[11px] font-normal uppercase tracking-[0.14em]" scope="col">
              Piece
            </th>
            <th className="py-2 font-mono text-[11px] font-normal uppercase tracking-[0.14em]" scope="col">
              Target
            </th>
          </tr>
        </thead>
        <tbody>
          {project.architecture.cost.map((line) => (
            <tr key={line.piece} className="border-b border-line">
              <th className="py-2 pr-3 font-medium" scope="row">
                {line.piece}
              </th>
              <td className="py-2 text-muted">{line.tier}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-sm text-muted">{project.architecture.costNote}</p>
    </div>
  );
}
