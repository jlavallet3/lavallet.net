import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { mockValidTrendsFetch, renderApp } from "../test/renderApp";
import { site } from "../data/site";
import { ABOUT_BIO } from "./AboutSection";
import { CERTIFICATIONS, OTHER_CERTIFICATIONS } from "./CertLink";

const HERO_PARAGRAPHS = [
  "Enterprise .NET is the foundation of my work. For more than 25 years, I have built products and custom software using C#, JavaScript, Java, and a range of libraries and SDKs. I have worked with both small and large teams, and I enjoy mentoring, facilitating collaboration, and leading teams toward success. I also enjoy working with business leaders and stakeholders to turn ideas and requirements into products and solutions.",
  "I am committed to continuous learning. I hold various certifications with my latest focusing on AI (AI-901, AI-103, and AI-500 In progress). I am currently building React and FastAPI web applications hosted in Microsoft Azure, using SQLite, Azure SQL, and Cosmos DB as the applications evolve. Each application either has or will have AI features that connect to agents hosted in Microsoft Foundry.",
  "I develop with Grok Bot, Grok Build (Cursor), VS Code, GitHub Copilot, and Visual Studio. GitHub and Azure bring delivery together, from backlog and pipelines to staging and production.",
] as const;

function visibleCopy(node: Element) {
  const clone = node.cloneNode(true) as HTMLElement;
  clone.querySelectorAll(".sr-only").forEach((hidden) => hidden.remove());
  return clone.textContent?.replace(/\s+/g, " ").trim();
}

describe("hero introduction", () => {
  beforeEach(() => {
    mockValidTrendsFetch();
  });

  it("renders the three introduction paragraphs with the exact wording", () => {
    renderApp();

    const hero = document.getElementById("top");
    expect(hero).not.toBeNull();

    const introNodes = Array.from(hero!.querySelectorAll("p.text-muted"));
    const intro = introNodes.map((node) => visibleCopy(node));
    expect(intro).toEqual([...HERO_PARAGRAPHS]);
    expect(introNodes[0]?.parentElement).toHaveClass("hero-copy", "space-y-8");
    expect(introNodes[1]?.parentElement).toBe(introNodes[0]?.parentElement);
    expect(introNodes[2]?.parentElement).toBe(introNodes[0]?.parentElement);

    expect(screen.getByText(HERO_PARAGRAPHS[0])).toBeInTheDocument();
    expect(screen.getByText(HERO_PARAGRAPHS[2])).toBeInTheDocument();
    expect(
      screen.getByText((_, node) => node?.tagName === "P" && visibleCopy(node) === HERO_PARAGRAPHS[1]),
    ).toBeInTheDocument();

    expect(screen.queryByText(/My current focus is building Python and FastAPI services/i)).not.toBeInTheDocument();
  });

  it("shows the updated positioning line and places the Runtime panel with the first paragraph", () => {
    renderApp();

    const hero = document.getElementById("top");
    const runtime = screen.getByRole("complementary", { name: "Platform snapshot" });
    const subtitle = hero?.querySelector(".hero-subtitle");
    const firstParagraph = hero?.querySelector("p.text-muted");
    expect(hero).not.toHaveClass("md:grid-cols-[minmax(0,1.35fr)_minmax(0,0.8fr)]");
    expect(subtitle).toHaveClass("hero-subtitle");
    expect(subtitle).not.toHaveClass("max-w-2xl");
    expect(firstParagraph?.parentElement).toHaveClass("hero-copy");
    expect(firstParagraph?.closest(".hero-flow")).not.toBeNull();
    expect(runtime).toHaveClass("hero-runtime");
    expect(runtime?.parentElement).toHaveClass("hero-flow");
    expect(screen.getByText(site.positioning)).toHaveTextContent(
      "Enterprise Architect · Technical Leader · Microsoft Certified in AI · C#, Python, .NET & Azure Cloud",
    );
    expect(screen.queryByText("Enterprise Architect · Microsoft Certified AI Developer · .NET & Azure Cloud")).not.toBeInTheDocument();
    expect(screen.queryByText(/Microsoft Certified AI Developer/i)).not.toBeInTheDocument();

    expect(runtime).toHaveTextContent("Azure Static Web Apps Free");
    expect(runtime).toHaveTextContent("trends.json · every 12h");
    expect(runtime).toHaveTextContent("insights.json · every 24h");
    expect(runtime).toHaveTextContent("Static JSON · MCP + Foundry");
    expect(runtime).toHaveTextContent("Container Apps · SQLite · Azure SQL · Cosmos DB");
    expect(runtime).toHaveTextContent("Microsoft Foundry");
    expect(runtime).not.toHaveTextContent("Container Apps · SQL · Cosmos");
  });

  it("links the hero certification listing and lists the same certifications in About", () => {
    renderApp();

    const hero = document.getElementById("top");
    const about = document.getElementById("about");
    expect(hero).not.toBeNull();
    expect(about).not.toBeNull();

    for (const credential of CERTIFICATIONS) {
      const link = within(hero as HTMLElement).getByRole("link", { name: new RegExp(`^${credential.id}`) });
      expect(link).toHaveAttribute("href", credential.href);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
      const aboutLink = within(about as HTMLElement).getByRole("link", {
        name: new RegExp(credential.name),
        hidden: true,
      });
      expect(aboutLink).toHaveAttribute("href", credential.href);
      expect(aboutLink).toHaveAttribute("target", "_blank");
    }

    expect(about).not.toHaveTextContent("Bio placeholder.");
    const bioParagraphs = Array.from(about!.querySelectorAll(".space-y-4 > p.text-lg.text-muted"));
    expect(bioParagraphs.map((node) => node.textContent)).toEqual([...ABOUT_BIO]);
    expect(bioParagraphs).toHaveLength(3);
    expect(about).toHaveTextContent("my injury – it led me to teach an adult Bible study for more than ten years – and I lean on it now");
    const certificationsHeading = within(about as HTMLElement).getByRole("heading", {
      level: 3,
      name: "Professional Certifications",
      hidden: true,
    });
    expect(certificationsHeading).toHaveClass("font-display", "text-xl", "font-semibold", "tracking-tight");
    expect(certificationsHeading.nextElementSibling?.tagName).toBe("UL");
    expect(
      within(about as HTMLElement)
        .getAllByRole("link", { hidden: true })
        .map((link) => link.textContent?.replace(/\s*\(opens in a new tab\)\s*$/, "").trim())
        .filter((label) => label?.startsWith("Microsoft Certified:")),
    ).toEqual([
      "Microsoft Certified: Multi-Agent AI Solutions Expert",
      "Microsoft Certified: Azure AI Apps and Agents Developer Associate",
      "Microsoft Certified: Azure AI Fundamentals",
    ]);
    expect(about).toHaveTextContent("Microsoft Certified: Multi-Agent AI Solutions Expert");
    expect(about).not.toHaveTextContent("[in progress]");
    expect(hero).not.toHaveTextContent("[in progress]");
    const heroProgress = within(hero as HTMLElement).getByText("In progress");
    expect(heroProgress).toHaveClass("chip", "chip-progress", "chip-inline");
    const aboutProgress = within(about as HTMLElement).getByText("In progress");
    expect(aboutProgress).toHaveClass("chip", "chip-progress", "chip-inline");
    expect(within(about as HTMLElement).queryByText("Certification placeholder")).not.toBeInTheDocument();
    expect(
      within(about as HTMLElement)
        .getAllByRole("link", { hidden: true })
        .map((link) => link.textContent?.replace(/\s*\(opens in a new tab\)\s*$/, "").trim())
        .filter((label) => OTHER_CERTIFICATIONS.some((credential) => credential.name === label)),
    ).toEqual(OTHER_CERTIFICATIONS.map((credential) => credential.name));
    for (const credential of OTHER_CERTIFICATIONS) {
      const aboutLink = within(about as HTMLElement).getByRole("link", {
        name: new RegExp(credential.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
        hidden: true,
      });
      expect(aboutLink).toHaveAttribute("href", credential.href);
      expect(aboutLink).toHaveAttribute("target", "_blank");
      expect(aboutLink).toHaveAttribute("rel", "noopener noreferrer");
    }
    expect(about).not.toHaveTextContent("Enterprise architect and Microsoft certified AI developer.");
    expect(about).not.toHaveTextContent("Day to day that means development");
    expect(about).toHaveTextContent("Microsoft Certified in AI");
    expect(about).toHaveTextContent("Microsoft Agent Framework");
    expect(about).not.toHaveTextContent("Microsoft Certified AI Developer");
    expect(
      within(about as HTMLElement).getByText((_, node) => {
        const text = node?.textContent?.replace(/\s+/g, " ").trim();
        return node?.tagName === "LI" && text === "SQLite · SQL Server · Azure SQL · Cosmos DB";
      }),
    ).toBeInTheDocument();
    expect(within(about as HTMLElement).queryByText("SQL Server - Azure SQL · Cosmos DB")).not.toBeInTheDocument();
  });

  it("replaces the hero jump buttons and keeps GitHub and LinkedIn profile links", () => {
    renderApp();

    const hero = within(document.getElementById("top") as HTMLElement);
    expect(
      Array.from(document.querySelectorAll("#top a.btn")).map((link) => link.textContent),
    ).toEqual(["Trends", "Work", "Architecture", "About", "GitHub", "LinkedIn"]);
    expect(hero.getByRole("link", { name: "Trends" })).toHaveAttribute("href", "#trends");
    expect(hero.getByRole("link", { name: "Work" })).toHaveAttribute("href", "#work");
    expect(hero.getByRole("link", { name: "Architecture" })).toHaveAttribute("href", "#platform");
    expect(hero.getByRole("link", { name: "About" })).toHaveAttribute("href", "#about");
    expect(hero.queryByRole("link", { name: "Insights" })).not.toBeInTheDocument();
    expect(hero.queryByRole("link", { name: "Projects" })).not.toBeInTheDocument();
    expect(hero.queryByRole("link", { name: "Live Trends" })).not.toBeInTheDocument();
    const github = hero.getByRole("link", { name: "GitHub (opens in a new tab)" });
    const linkedin = hero.getByRole("link", { name: "LinkedIn (opens in a new tab)" });
    expect(github).toHaveAttribute("href", site.github);
    expect(github).toHaveAttribute("target", "_blank");
    expect(github).toHaveAttribute("rel", "noopener noreferrer");
    expect(github).toHaveClass("btn", "btn-solid");
    expect(linkedin).toHaveAttribute("href", "https://www.linkedin.com/in/jlavallet/");
    expect(linkedin).toHaveAttribute("target", "_blank");
    expect(linkedin).toHaveAttribute("rel", "noopener noreferrer");
    expect(linkedin).toHaveClass("btn", "btn-solid");
    expect(linkedin.className).toBe(github.className);
  });
});
