import type { ReactNode } from "react";
import { site } from "../data/site";
import { trackClick } from "../lib/analytics";
import { formatTimestamp } from "../lib/format";
import { CERTIFICATIONS, CertLink } from "./CertLink";
import { StatusChip } from "./StatusChip";

const SECTION_LINKS = [
  { href: "#trends", label: "Trends" },
  { href: "#work", label: "Work" },
  { href: "#platform", label: "Architecture" },
  { href: "#insights", label: "Insights" },
  { href: "#about", label: "About" },
] as const;

export function Hero({ generatedAt, showInsights = false }: { generatedAt: string | null; showInsights?: boolean }) {
  const linkedin = site.linkedin.includes("/in/") ? site.linkedin : "https://www.linkedin.com/";
  const sectionLinks = showInsights ? SECTION_LINKS : SECTION_LINKS.filter((link) => link.href !== "#insights");
  return (
    <section id="top" className="mx-auto max-w-6xl px-5 pb-8 pt-14 md:pt-20">
      <p className="kicker">lavallet.net</p>
      <h1 className="mt-4 font-display text-[clamp(3.1rem,8vw,6.2rem)] font-semibold leading-[0.92] tracking-tight">
        Jack Lavallet
      </h1>
      <p className="hero-subtitle mt-5 font-display text-xl font-medium tracking-tight text-copper md:text-2xl">
        {site.positioning}
      </p>
      <div className="hero-flow mt-5">
        <aside className="panel hero-runtime p-5 md:p-6" aria-label="Platform snapshot">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-faint">Runtime</p>
          <dl className="mt-4 space-y-3 text-sm">
            <Row label="Host" value="Azure Static Web Apps Free" />
            <Row
              label="Pipeline"
              value={
                <>
                  <span className="block">trends.json · every 12h</span>
                  <span className="block">insights.json · every 24h</span>
                </>
              }
            />
            <Row label="Patterns" value="Static JSON · MCP + Foundry" />
            <Row label="Apps" value="Container Apps · SQLite · Azure SQL · Cosmos DB" />
            <Row label="Models" value="Microsoft Foundry" />
            <Row label="Snapshot" value={generatedAt ? formatTimestamp(generatedAt) : "Loading…"} />
          </dl>
        </aside>
        <div className="hero-copy space-y-8">
          <p className="text-lg leading-relaxed text-muted">
            Enterprise .NET is the foundation of my work. For more than 25 years, I have built products and custom
            software using C#, JavaScript, Java, and a range of libraries and SDKs. I have worked with both small and
            large teams, and I enjoy mentoring, facilitating collaboration, and leading teams toward success. I also
            enjoy working with business leaders and stakeholders to turn ideas and requirements into products and solutions.
          </p>
          <p className="text-lg leading-relaxed text-muted">
            I am committed to continuous learning. I hold various certifications with my latest focusing on AI (
            <CertLink {...CERTIFICATIONS[0]} />, <CertLink {...CERTIFICATIONS[1]} />, and{" "}
            <span className="whitespace-nowrap">
              <CertLink {...CERTIFICATIONS[2]} /> <StatusChip status="In progress" inline />
            </span>). I am currently building React and FastAPI web applications hosted in Microsoft Azure, using SQLite,
            Azure SQL, and Cosmos DB as the applications evolve. Each application either has or will have AI features
            that connect to agents hosted in Microsoft Foundry.
          </p>
          <p className="text-lg leading-relaxed text-muted">
            I develop with Grok Bot, Grok Build (Cursor), VS Code, GitHub Copilot, and Visual Studio. GitHub and Azure
            bring delivery together, from backlog and pipelines to staging and production.
          </p>
        </div>
        <div className="hero-actions mt-8 flex flex-wrap gap-2">
          {sectionLinks.map((link) => (
            <a key={link.label} className="btn" href={link.href}>
              {link.label}
            </a>
          ))}
          <a
            className="btn btn-solid"
            href={site.github}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub (opens in a new tab)"
            onClick={() =>
              trackClick("/clicks/github", "portfolio_cta_clicked", { label: "GitHub", target: site.github })
            }
          >
            GitHub
          </a>
          <a
            className="btn btn-solid"
            href={linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn (opens in a new tab)"
            onClick={() =>
              trackClick("/clicks/linkedin", "portfolio_cta_clicked", { label: "LinkedIn", target: linkedin })
            }
          >
            LinkedIn
          </a>
        </div>
      </div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="grid grid-cols-[5.5rem_1fr] gap-3 border-t border-line pt-3 first:border-t-0 first:pt-0">
      <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-faint">{label}</dt>
      <dd className="m-0 text-ink">{value}</dd>
    </div>
  );
}
