import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fixtureInsights } from "../test/insightsFixture";
import { mockTrendsFetch, mockValidTrendsFetch, renderApp } from "../test/renderApp";
import { jsonResponse, validTrends } from "../test/trendsFixture";

const SECTIONS = [
  { id: "trends", title: /AI & developer trends/i, content: /Two ways to feed this page/i },
  { id: "work", title: /Project showcase/i, content: /Four apps the family can actually use/i },
  { id: "platform", title: /How lavallet.net is put together/i, content: /A free static host for the portfolio/i },
  { id: "about", title: /About & credentials/i, content: /I grew up between two influences/i },
] as const;

function headingButton(title: RegExp) {
  return screen.getByRole("button", { name: title });
}

describe("collapsible sections", () => {
  beforeEach(() => {
    mockValidTrendsFetch();
  });

  it("starts with trends, work, platform, and about collapsed while keeping content in the DOM", async () => {
    renderApp();

    for (const section of SECTIONS) {
      const button = headingButton(section.title);
      expect(button).toHaveAttribute("aria-expanded", "false");
      const panel = document.getElementById(`${section.id}-section-panel`);
      expect(panel).toHaveClass("is-collapsed");
      expect(panel).toHaveAttribute("aria-hidden", "true");
      expect(screen.getByText(section.content)).toBeInTheDocument();
    }

    await waitFor(() => {
      expect(screen.getByText(/Last updated/i)).toBeInTheDocument();
    });

    expect(screen.getByText("01 — Trends")).toBeInTheDocument();
    expect(screen.getByText("02 — Work")).toBeInTheDocument();
    expect(screen.getByText("03 — Architecture")).toBeInTheDocument();
    expect(screen.getByText("04 — About")).toBeInTheDocument();
    expect(screen.queryByText("05 — About")).not.toBeInTheDocument();
    expect(screen.queryByText("01 — Signal")).not.toBeInTheDocument();
    expect(screen.queryByText("03 — Platform")).not.toBeInTheDocument();
  });

  it("shows a decorative Font Awesome icon beside each section heading", () => {
    renderApp();

    for (const section of SECTIONS) {
      const button = headingButton(section.title);
      const icon = button.querySelector(".section-heading-icon");
      expect(icon).toBeTruthy();
      expect(icon).toHaveAttribute("aria-hidden", "true");
      expect(icon?.tagName.toLowerCase()).toBe("svg");
    }
  });

  it("marks trends and project showcase headings as Updated and leaves the other headings unmarked", () => {
    renderApp();

    for (const title of [/AI & developer trends/i, /Project showcase/i]) {
      const pill = headingButton(title).querySelector(".section-heading-updated");
      expect(pill).toHaveTextContent("Updated");
      expect(pill).toHaveClass("chip", "chip-preview");
    }

    for (const title of [/How lavallet.net is put together/i, /About & credentials/i]) {
      expect(headingButton(title).querySelector(".section-heading-updated")).toBeNull();
      expect(headingButton(title)).not.toHaveTextContent("Updated");
    }
  });

  it("marks the Website Insights heading as Updated when that section is shown", async () => {
    mockTrendsFetch(jsonResponse(validTrends), jsonResponse(fixtureInsights));
    renderApp();

    await waitFor(() => {
      expect(headingButton(/Website Insights/i)).toBeInTheDocument();
    });

    const pill = headingButton(/Website Insights/i).querySelector(".section-heading-updated");
    expect(pill).toHaveTextContent("Updated");
    expect(pill).toHaveClass("chip", "chip-preview");
  });

  it("expands and collapses a section from the clickable heading bar", async () => {
    const user = userEvent.setup();
    renderApp();

    const trends = headingButton(/AI & developer trends/i);
    await user.click(trends);
    expect(trends).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById("trends-section-panel")).toHaveClass("is-open");
    expect(document.getElementById("trends-section-panel")).toHaveAttribute("aria-hidden", "false");

    await user.click(trends);
    expect(trends).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById("trends-section-panel")).toHaveClass("is-collapsed");
  });

  it("expands the matching section when the page loads with a hash", async () => {
    window.history.replaceState(null, "", "/#work");
    renderApp();

    expect(headingButton(/Project showcase/i)).toHaveAttribute("aria-expanded", "true");
    expect(headingButton(/AI & developer trends/i)).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText(/Four apps the family can actually use/i)).toBeInTheDocument();
  });

  it("scrolls a section header into view on expand but not on collapse or initial load", async () => {
    const user = userEvent.setup();
    const scrollIntoView = vi.mocked(HTMLElement.prototype.scrollIntoView);
    renderApp();

    expect(scrollIntoView).not.toHaveBeenCalled();

    const trends = headingButton(/AI & developer trends/i);
    await user.click(trends);
    expect(trends).toHaveAttribute("aria-expanded", "true");
    expect(trends).toHaveFocus();

    await waitFor(() => {
      expect(scrollIntoView).toHaveBeenCalled();
    });
    expect(scrollIntoView.mock.contexts).toContain(document.getElementById("trends-heading"));
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "start",
    });

    scrollIntoView.mockClear();
    await user.click(trends);
    expect(trends).toHaveAttribute("aria-expanded", "false");
    await new Promise((resolve) => window.setTimeout(resolve, 400));
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("auto-expands a collapsed section from navbar and hero jump links", async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(within(screen.getByRole("navigation", { name: "Primary" })).getByRole("link", { name: "Architecture" }));
    expect(headingButton(/How lavallet.net is put together/i)).toHaveAttribute("aria-expanded", "true");
    expect(window.location.hash).toBe("#platform");

    await user.click(within(document.getElementById("top") as HTMLElement).getByRole("link", { name: "Trends" }));
    expect(headingButton(/AI & developer trends/i)).toHaveAttribute("aria-expanded", "true");
    expect(window.location.hash).toBe("#trends");
  });
});
