import { site } from "../data/site";

export function Footer() {
  const year = new Date().getFullYear();
  const linkedin = site.linkedin.includes("/in/") ? site.linkedin : "https://www.linkedin.com/";

  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-sm text-muted">
        <p>
          © {year} {site.name} · {site.domain}
        </p>
        <p className="flex flex-wrap gap-4">
          <a href={site.github} target="_blank" rel="noreferrer">
            GitHub
          </a>
          <a href={linkedin} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
          <a href={`mailto:${site.email}`}>{site.email}</a>
        </p>
      </div>
    </footer>
  );
}
