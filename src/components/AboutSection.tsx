import { credentials, site } from "../data/site";
import { trackClick } from "../lib/analytics";
import { CERTIFICATIONS, CertLink, OTHER_CERTIFICATIONS } from "./CertLink";
import { SectionHeadingBar, SectionPanel, useSectionCollapse } from "./SectionCollapse";
import { StatusChip } from "./StatusChip";

export function AboutSection({ sectionNumber = "04" }: { sectionNumber?: "04" | "05" }) {
  const linkedin = site.linkedin.includes("/in/") ? site.linkedin : "https://www.linkedin.com/";
  const { expanded } = useSectionCollapse("about");

  return (
    <section
      id="about"
      className={`border-t border-line${expanded ? "" : " is-collapsed"}`}
      aria-labelledby="about-heading"
    >
      <div className={`section-shell mx-auto max-w-6xl px-5 ${expanded ? "" : "is-collapsed"}`}>
        <SectionHeadingBar sectionId="about" kicker={`${sectionNumber} — About`} title="About & credentials" />
        <SectionPanel sectionId="about">
      <p className="mt-8 text-lg text-muted">Bio placeholder.</p>
      <div className="mt-8 grid gap-10 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div>
          <ul className="mt-0 list-disc space-y-2 pl-5 text-muted">
            {[...CERTIFICATIONS].reverse().map((credential) => (
              <li key={credential.id}>
                <CertLink id={credential.id} href={credential.href} label={credential.name} />
                {"inProgress" in credential && credential.inProgress ? (
                  <>
                    {" "}
                    <StatusChip status="In progress" inline />
                  </>
                ) : null}
              </li>
            ))}
            {OTHER_CERTIFICATIONS.map((credential) => (
              <li key={credential.id}>
                <CertLink id={credential.id} href={credential.href} label={credential.name} />
              </li>
            ))}
          </ul>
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
              {item.startsWith("SQLite") ? <SqlCredentialLabel label={item} /> : item}
            </li>
          ))}
        </ul>
      </div>
        </SectionPanel>
      </div>
    </section>
  );
}

function SqlCredentialLabel({ label }: { label: string }) {
  const parts = label.split(" · ");
  return parts.map((part, index) => (
    <span key={part}>
      <span className="whitespace-nowrap">
        {part}
        {index < parts.length - 1 ? " ·" : null}
      </span>
      {index < parts.length - 1 ? " " : null}
    </span>
  ));
}
