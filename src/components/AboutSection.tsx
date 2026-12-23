import { credentials, site } from "../data/site";
import { trackClick } from "../lib/analytics";
import { SectionHeadingBar, SectionPanel, useSectionCollapse } from "./SectionCollapse";

const CERTIFICATIONS = [
  {
    id: "AI-901",
    href: "https://learn.microsoft.com/api/credentials/share/en-us/JackLavallet-7287/AA54C61BE11A3E3B?sharingId=580C8C4A607409DA",
  },
  {
    id: "AI-103",
    href: "https://learn.microsoft.com/api/credentials/share/en-us/JackLavallet-7287/A6D2C3FE4C97B75F?sharingId=580C8C4A607409DA",
  },
  {
    id: "AI-500",
    href: "https://learn.microsoft.com/en-us/credentials/certifications/multi-agent-ai-solutions-expert/",
  },
] as const;

function CertLink({ id, href }: { id: string; href: string }) {
  return (
    <a
      className="text-link"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() =>
        trackClick(`/clicks/certifications/${id.toLowerCase()}`, "portfolio_cta_clicked", { label: id, target: href })
      }
    >
      {id}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

export function AboutSection() {
  const linkedin = site.linkedin.includes("/in/") ? site.linkedin : "https://www.linkedin.com/";
  const { expanded } = useSectionCollapse("about");

  return (
    <section
      id="about"
      className={`border-t border-line${expanded ? "" : " is-collapsed"}`}
      aria-labelledby="about-heading"
    >
      <div className={`section-shell mx-auto max-w-6xl px-5 ${expanded ? "" : "is-collapsed"}`}>
        <SectionHeadingBar sectionId="about" kicker="04 — About" title="About & credentials" />
        <SectionPanel sectionId="about">
      <div className="mt-8 grid gap-10 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div>
          <p className="mt-0 text-lg text-muted">
            Enterprise architect and Microsoft certified AI developer (
            <CertLink {...CERTIFICATIONS[0]} />, <CertLink {...CERTIFICATIONS[1]} />, and{" "}
            <span className="whitespace-nowrap">
              <CertLink {...CERTIFICATIONS[2]} /> [in progress]
            </span>). The engineering background is enterprise .NET with
            current work in Azure cloud architecture, Python, FastAPI, and Microsoft Foundry.
          </p>
          <p className="mt-4 text-muted">
            Day to day that means development in Grok Bot, Grok Build / Cursor, VS Code, or 
            Visual Studio and project management in GitHub: issues, pipelines, and the systems 
            they ship. This site is the public map of that practice — the trends pipeline, the 
            platform diagram, and the apps queued behind it.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <a
              className="btn btn-solid"
              href={site.github}
              target="_blank"
              rel="noreferrer"
              onClick={() =>
                trackClick("/clicks/github", "portfolio_cta_clicked", {
                  label: `GitHub · ${site.githubHandle}`,
                  target: site.github,
                })
              }
            >
              GitHub · {site.githubHandle}
            </a>
            <a
              className="btn"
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
              className="btn"
              href={`mailto:${site.email}`}
              onClick={() =>
                trackClick("/clicks/email", "portfolio_cta_clicked", {
                  label: "Email",
                  target: `mailto:${site.email}`,
                })
              }
            >
              {site.email}
            </a>
          </div>
        </div>
        <ul className="grid content-start gap-2 sm:grid-cols-2">
          {credentials.map((item) => (
            <li key={item} className="panel px-4 py-3 text-sm text-balance">
              {item}
            </li>
          ))}
        </ul>
      </div>
        </SectionPanel>
      </div>
    </section>
  );
}
