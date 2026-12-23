import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { jsonResponse, validTrends } from "../test/trendsFixture";
import { fixtureInsights, lowTrafficInsights } from "../test/insightsFixture";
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

  it("stays hidden when every period is below the traffic threshold", async () => {
    const fetchMock = mockSite(lowTrafficInsights);
    renderApp();
    await waitForInsightsFetch(fetchMock);
    expect(screen.queryByRole("heading", { name: /Website Insights/i })).not.toBeInTheDocument();
  });

  it("shows weekly and monthly tabs, hides yearly, and switches periods", async () => {
    const user = userEvent.setup();
    mockSite(fixtureInsights);
    renderApp();

    const heading = await screen.findByRole("button", { name: /Website Insights/i });
    expect(screen.getByRole("navigation", { name: "Primary" })).toHaveTextContent("Insights");
    await user.click(heading);

    const tabs = screen.getByRole("tablist", { name: "Insights period" });
    expect(within(tabs).getByRole("tab", { name: /Weekly/i })).toHaveAttribute("aria-selected", "true");
    expect(within(tabs).getByRole("tab", { name: /Monthly/i })).toBeInTheDocument();
    expect(within(tabs).queryByRole("tab", { name: /Yearly/i })).not.toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();

    await user.click(within(tabs).getByRole("tab", { name: /Monthly/i }));
    expect(within(tabs).getByRole("tab", { name: /Monthly/i })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("80")).toBeInTheDocument();
  });
});
