import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { mockValidTrendsFetch, renderApp } from "../test/renderApp";

const HERO_PARAGRAPHS = [
  "Enterprise .NET is the foundation of my work. For more than 25 years, I have built products and custom software using C#, JavaScript, Java, and a range of libraries and SDKs. I have worked with both small and large teams, and I enjoy mentoring, facilitating collaboration, and leading teams toward success. I also enjoy working with business leaders and stakeholders to turn ideas and requirements into products and solutions.",
  "I am committed to continuous learning. I hold various certifications with my latest focusing on AI (AI-901, AI-103, and AI-500 [in progress]). I am currently building React and FastAPI web applications hosted in Microsoft Azure, using SQLite, Azure SQL, and Cosmos DB as the applications evolve. Each application either has or will have AI features that connect to agents hosted in Microsoft Foundry.",
  "I develop with Grok Bot, Grok Build (Cursor), VS Code, GitHub Copilot, and Visual Studio. GitHub and Azure bring delivery together, from backlog and pipelines to staging and production.",
] as const;

describe("hero introduction", () => {
  beforeEach(() => {
    mockValidTrendsFetch();
  });

  it("renders the three introduction paragraphs with the exact wording", () => {
    renderApp();

    const hero = document.getElementById("top");
    expect(hero).not.toBeNull();

    const introNodes = Array.from(hero!.querySelectorAll("p.text-muted"));
    const intro = introNodes.map((node) => node.textContent?.replace(/\s+/g, " ").trim());
    expect(intro).toEqual([...HERO_PARAGRAPHS]);
    expect(introNodes[0]?.parentElement).toHaveClass("space-y-8");
    expect(introNodes[1]?.parentElement).toBe(introNodes[0]?.parentElement);
    expect(introNodes[2]?.parentElement).toBe(introNodes[0]?.parentElement);

    for (const copy of HERO_PARAGRAPHS) {
      expect(screen.getByText(copy)).toBeInTheDocument();
    }

    expect(screen.queryByText(/My current focus is building Python and FastAPI services/i)).not.toBeInTheDocument();
  });
});
