import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { jsonResponse, validTrends } from "../test/trendsFixture";
import { CLICK_CATALOG } from "../data/clickCatalog";
import { fixtureInsights, lowTrafficInsights, placeholderInsights } from "../test/insightsFixture";
import { mockTrendsFetch, renderApp } from "../test/renderApp";

function mockSite(insights: unknown, insightsStatus = 200) {
  return mockTrendsFetch(jsonResponse(validTrends), jsonResponse(insights, insightsStatus));
}

async function waitForInsightsFetch(fetchMock: ReturnType<typeof mockTrendsFetch>) {
  await waitFor(() => {
    expect(fetchMock.mock.calls.some((call) => String(call[0]).includes("insights.json"))).toBe(true);
  });
}

describe("Website Insights section", () => {
  it("stays hidden when insights.json is missing", async () => {
    const fetchMock = mockSite({ error: "missing" }, 404);
    renderApp();
    await waitForInsightsFetch(fetchMock);
    expect(screen.queryByRole("heading", { name: /Website Insights/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Insights" })).not.toBeInTheDocument();
  });

  it("stays hidden when insights.json is malformed", async () => {
    const fetchMock = mockTrendsFetch(
      jsonResponse(validTrends),
      new Response("{not-json", { status: 200, headers: { "Content-Type": "application/json" } }),
    );
    renderApp();
    await waitForInsightsFetch(fetchMock);
    expect(screen.queryByRole("button", { name: /Website Insights/i })).not.toBeInTheDocument();
  });

  it("stays visible with zeros and no charts when every period is below the traffic threshold", async () => {
    const user = userEvent.setup();
    mockSite(lowTrafficInsights);
    renderApp();

    const heading = await screen.findByRole("button", { name: /Website Insights/i });
    expect(screen.getByText("04 — Insights")).toBeInTheDocument();
    expect(screen.getByText("05 — About")).toBeInTheDocument();
    expect(within(screen.getByRole("navigation", { name: "Primary" })).getByRole("link", { name: "Insights" })).toBeInTheDocument();
    expect(within(document.getElementById("top") as HTMLElement).getByRole("link", { name: "Insights" })).toHaveAttribute(
      "href",
      "#insights",
    );
    await user.click(heading);

    const panel = document.getElementById("insights-period-panel");
    expect(panel).not.toBeNull();
    expect(within(panel as HTMLElement).getAllByText("0")).toHaveLength(3);
    expect(within(panel as HTMLElement).queryByText("3")).not.toBeInTheDocument();
    expect(within(panel as HTMLElement).queryByText("18")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Page views" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Top pages" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Top clicks" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Engagement highlights" })).not.toBeInTheDocument();
  });

  it("shows a placeholder snapshot as zeros with the Insights links still present", async () => {
    const user = userEvent.setup();
    mockSite(placeholderInsights);
    renderApp();

    await user.click(await screen.findByRole("button", { name: /Website Insights/i }));
    expect(screen.getByRole("navigation", { name: "Primary" })).toHaveTextContent("Insights");
    expect(within(document.getElementById("insights-period-panel") as HTMLElement).getAllByText("0")).toHaveLength(3);
    expect(screen.queryByRole("heading", { name: "Page views" })).not.toBeInTheDocument();
    expect(screen.getByText("05 — About")).toBeInTheDocument();
  });

  it("shows every period tab and switches between reportable and zero periods", async () => {
    const user = userEvent.setup();
    mockSite(fixtureInsights);
    renderApp();

    const heading = await screen.findByRole("button", { name: /Website Insights/i });
    expect(screen.getByText("04 — Insights")).toBeInTheDocument();
    expect(screen.getByText("05 — About")).toBeInTheDocument();
    expect(screen.queryByText("04 — About")).not.toBeInTheDocument();
    const navLinks = within(screen.getByRole("navigation", { name: "Primary" })).getAllByRole("link");
    expect(navLinks.map((link) => link.textContent)).toEqual(["Trends", "Work", "Architecture", "Insights", "About"]);
    expect(within(document.getElementById("top") as HTMLElement).getByRole("link", { name: "Insights" })).toHaveAttribute(
      "href",
      "#insights",
    );
    expect(heading.querySelector(".section-heading-icon")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("navigation", { name: "Primary" })).toHaveTextContent("Insights");
    await user.click(heading);

    const tabs = screen.getByRole("tablist", { name: "Insights period" });
    expect(within(tabs).getByRole("tab", { name: /Weekly/i })).toHaveAttribute("aria-selected", "true");
    expect(within(tabs).getByRole("tab", { name: /Monthly/i })).toBeInTheDocument();
    expect(within(tabs).getByRole("tab", { name: /Yearly/i })).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Page views" })).toBeInTheDocument();

    await user.click(within(tabs).getByRole("tab", { name: /Monthly/i }));
    expect(within(tabs).getByRole("tab", { name: /Monthly/i })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("80")).toBeInTheDocument();

    await user.click(within(tabs).getByRole("tab", { name: /Yearly/i }));
    expect(within(tabs).getByRole("tab", { name: /Yearly/i })).toHaveAttribute("aria-selected", "true");
    const yearlyPanel = document.getElementById("insights-period-panel") as HTMLElement;
    expect(within(yearlyPanel).getAllByText("0")).toHaveLength(3);
    expect(within(yearlyPanel).queryByText("8")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Page views" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Top clicks" })).not.toBeInTheDocument();
  });

  it("shows Top pages only when the period has more than one path", async () => {
    const user = userEvent.setup();
    mockSite(fixtureInsights);
    renderApp();

    await user.click(await screen.findByRole("button", { name: /Website Insights/i }));
    expect(screen.getByRole("heading", { name: "Top pages" })).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Monthly/i }));
    expect(screen.queryByRole("heading", { name: "Top pages" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Top clicks" })).toBeInTheDocument();
  });

  it("lists every catalog click action, including actions with zero clicks", async () => {
    const user = userEvent.setup();
    mockSite(fixtureInsights);
    renderApp();

    await user.click(await screen.findByRole("button", { name: /Website Insights/i }));
    const clicks = screen.getByRole("list", { name: "Top clicks" });
    expect(within(clicks).getByText("/clicks/github: 4")).toBeInTheDocument();
    expect(within(clicks).getByText("/clicks/meal-planner/demo: 0")).toBeInTheDocument();
    expect(within(clicks).getByText("/clicks/sports-tracker/repo: 0")).toBeInTheDocument();
    expect(within(clicks).getAllByRole("listitem")).toHaveLength(CLICK_CATALOG.length);
  });
});
