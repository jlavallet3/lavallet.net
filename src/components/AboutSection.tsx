import { credentials, site } from "../data/site";
import { trackClick } from "../lib/analytics";
import { CERTIFICATIONS, CertLink, OTHER_CERTIFICATIONS } from "./CertLink";
import { SectionHeadingBar, SectionPanel, useSectionCollapse } from "./SectionCollapse";
import { StatusChip } from "./StatusChip";

export const ABOUT_BIO = [
  "I grew up between two influences: a mechanical engineer father and a teacher mother. I spent countless days in my dad's shop learning how things work, how to fix them, and how to picture a solution before starting. I started college in architecture, but a spinal cord injury at 18 changed my path. I rebuilt my life, switched to computer engineering, and got to watch the World Wide Web be born. I built my career on it, and AI will be the next paradigm shift I get to be part of. It's an exciting time.",
  "People I've worked with would tell you I'm happiest learning something new and then helping others put it to work. I love to teach, collaborate, and encourage, and I try to lead by example. I'm quick to spot the edge cases and unhappy paths, but I don't let them stall a good solution. I try to live by the golden rule. I believe that respect is earned, that you give it to get it, and that you lead from the front.",
  "Outside of work, I'm a husband, a dad of four, and a grandfather of one; watching my family grow humbles me. My oldest is about to graduate as a third-generation Auburn engineering major, and her siblings are headed toward nursing, the Air Force, and the finish line at the next cross-country meet. I'm an Auburn football season ticket holder (basketball tickets are still on the wish list), and I've spent plenty of time on 3D printing, CAD/CAM, camping, and travel. My Christian faith has carried me, especially through rebuilding after my injury – it led me to teach an adult Bible study for more than ten years – and I lean on it now in this season of health recovery and career transition.",
] as const;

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
      <div className="mt-8 space-y-4">
        {ABOUT_BIO.map((paragraph) => (
          <p key={paragraph} className="text-lg text-muted">
            {paragraph}
          </p>
        ))}
      </div>
      <div className="mt-10 grid gap-10 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div>
          <h3 className="font-display text-xl font-semibold tracking-tight">Professional Certifications</h3>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-muted">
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
