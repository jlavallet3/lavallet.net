import { site } from "../data/site";
import { trackClick } from "../lib/analytics";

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
          <a
            href={site.github}
            target="_blank"
            rel="noreferrer"
            onClick={() => trackClick("/clicks/github", "portfolio_cta_clicked", { label: "GitHub", target: site.github })}
          >
            GitHub
          </a>
          <a
            href={linkedin}
            target="_blank"
            rel="noreferrer"
            onClick={() =>
              trackClick("/clicks/linkedin", "portfolio_cta_clicked", { label: "LinkedIn", target: linkedin })
            }
          >
            LinkedIn
          </a>
          <a
            href={`mailto:${site.email}`}
            onClick={() =>
              trackClick("/clicks/email", "portfolio_cta_clicked", { label: "Email", target: `mailto:${site.email}` })
            }
          >
            {site.email}
          </a>
        </p>
      </div>
    </footer>
  );
}
