import { useEffect, useRef, useState } from "react";
import { projects, type Project, type ProjectStatus } from "../data/projects";

export function ProjectsSection() {
  const [active, setActive] = useState<Project | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (active && !dialog.open) dialog.showModal();
    if (!active && dialog.open) dialog.close();
  }, [active]);

  return (
    <section id="work" className="border-t border-line">
      <div className="mx-auto max-w-6xl px-5 py-16 md:py-24">
        <p className="kicker">02 — Work</p>
        <h2 className="mt-3 max-w-xl font-display text-4xl font-semibold tracking-tight md:text-5xl">Project showcase</h2>
        <p className="mt-4 max-w-2xl text-muted">
          Four apps on the same shape: a small API on Container Apps, a free-tier database, and Microsoft Foundry
          where a model actually helps. Status and links live in <span className="font-mono text-sm">src/data/projects.ts</span>.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {projects.map((project) => (
            <article key={project.slug} className="panel flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="min-w-0 font-display text-2xl font-semibold tracking-tight">{project.name}</h3>
                <StatusBadge status={project.status} />
              </div>
              <p className="mt-3 text-muted">{project.summary}</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {project.stack.map((item) => (
                  <li key={item} className="chip">
                    {item}
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex flex-wrap gap-2">
                <button type="button" className="btn btn-solid" onClick={() => setActive(project)}>
                  Architecture
                </button>
                {project.liveUrl ? (
                  <a className="btn" href={project.liveUrl} target="_blank" rel="noreferrer">
                    Live Demo
                  </a>
                ) : (
                  <button type="button" className="btn" disabled>
                    Live Demo · Coming soon
                  </button>
                )}
                {project.repoUrl ? (
                  <a className="btn" href={project.repoUrl} target="_blank" rel="noreferrer">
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
      </div>

      <dialog
        ref={dialogRef}
        className="modal"
        aria-labelledby="project-arch-title"
        onClose={() => setActive(null)}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) setActive(null);
        }}
      >
        {active ? <ArchitectureDialog project={active} onClose={() => setActive(null)} /> : null}
      </dialog>
    </section>
  );
}

function StatusBadge({ status }: { status: ProjectStatus }) {
  const tone = status === "Live" ? "chip chip-live" : status === "In Progress" ? "chip chip-progress" : "chip";
  return <span className={`${tone} shrink-0 whitespace-nowrap`}>{status}</span>;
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
