import { credentials, site } from "../data/site";
import { trackEvent } from "../lib/analytics";

export function AboutSection() {
  const linkedin = site.linkedin.includes("/in/") ? site.linkedin : "https://www.linkedin.com/";

  return (
    <section id="about" className="border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] md:py-24">
        <div>
          <p className="kicker">04 — About</p>
          <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-5xl">About & credentials</h2>
          <p className="mt-4 text-lg text-muted">
            Microsoft Certified AI Developer. The engineering background is enterprise .NET and Azure cloud
            architecture, with current work in Python, FastAPI, and Microsoft Foundry.
          </p>
          <p className="mt-4 text-muted">
            Day to day that means GitHub, Azure DevOps, and Atlassian: issues, pipelines, and the systems they ship.
            This site is the public map of that practice — the trends pipeline, the platform diagram, and the apps
            queued behind it.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <a
              className="btn btn-solid"
              href={site.github}
              target="_blank"
              rel="noreferrer"
              onClick={() =>
                trackEvent("portfolio_cta_clicked", { label: `GitHub · ${site.githubHandle}`, target: site.github })
              }
            >
              GitHub · {site.githubHandle}
            </a>
            <a
              className="btn"
              href={linkedin}
              target="_blank"
              rel="noreferrer"
              onClick={() => trackEvent("portfolio_cta_clicked", { label: "LinkedIn", target: linkedin })}
            >
              LinkedIn
            </a>
            <a
              className="btn"
              href={`mailto:${site.email}`}
              onClick={() => trackEvent("portfolio_cta_clicked", { label: "Email", target: `mailto:${site.email}` })}
            >
              {site.email}
            </a>
          </div>
        </div>
        <ul className="grid content-start gap-2 sm:grid-cols-2">
          {credentials.map((item) => (
            <li key={item} className="panel px-4 py-3 text-sm">
              {item}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
