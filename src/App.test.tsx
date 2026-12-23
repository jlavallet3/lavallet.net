import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { mockTrendsFetch, mockValidTrendsFetch, renderApp } from "./test/renderApp";
import { jsonResponse, validTrends } from "./test/trendsFixture";

async function expandTrends() {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: /AI & developer trends/i }));
}

describe("trends.json loading", () => {
  it("renders the carousel after a valid snapshot loads", async () => {
    mockValidTrendsFetch();
    renderApp();
    await expandTrends();

    await waitFor(() => {
      expect(screen.getByRole("region", { name: /Fortune 500 Microsoft AI/i })).toBeInTheDocument();
    });
    expect(screen.getByText(/Slide 1 of 6/i)).toBeInTheDocument();
    expect(screen.getAllByRole("tab", { name: /Fortune 500|Urgency gap|Agent divide|Model popularity|Momentum|Stack adoption/ })).toHaveLength(6);
  });

  it("shows a fallback error when the snapshot request fails", async () => {
    mockTrendsFetch(jsonResponse({ error: "missing" }, 404));
    renderApp();
    await expandTrends();

    await waitFor(() => {
      expect(screen.getByText("The trends snapshot could not be loaded.")).toBeInTheDocument();
    });
    expect(screen.queryByRole("region", { name: /Fortune 500 Microsoft AI/i })).not.toBeInTheDocument();
  });

  it("shows a fallback error when trends.json is malformed", async () => {
    mockTrendsFetch(
      new Response("{not-json", {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    renderApp();
    await expandTrends();

    await waitFor(() => {
      expect(screen.getByText("The trends snapshot could not be loaded.")).toBeInTheDocument();
    });
  });

  it("shows a fallback error when the payload fails shape checks", async () => {
    mockTrendsFetch(jsonResponse({ ...validTrends, schemaVersion: 99, adoption: { points: [] } }));
    renderApp();
    await expandTrends();

    await waitFor(() => {
      expect(screen.getByText("The trends snapshot could not be loaded.")).toBeInTheDocument();
    });
  });

  it("shows a fallback error when fetch rejects", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network");
      }),
    );
    renderApp();
    await expandTrends();

    await waitFor(() => {
      expect(screen.getByText("The trends snapshot could not be loaded.")).toBeInTheDocument();
    });
  });
});
