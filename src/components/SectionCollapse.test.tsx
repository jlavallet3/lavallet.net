import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { mockValidTrendsFetch, renderApp } from "../test/renderApp";

const SECTIONS = [
  { id: "trends", title: /AI & developer trends/i, content: /Two ways to feed this page/i },
  { id: "work", title: /Project showcase/i, content: /Four apps the family can actually use/i },
  { id: "platform", title: /How lavallet.net is put together/i, content: /A free static host for the portfolio/i },
  { id: "about", title: /About & credentials/i, content: /Enterprise architect and Microsoft certified AI developer/i },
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

  it("auto-expands a collapsed section from navbar and hero jump links", async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(within(screen.getByRole("navigation", { name: "Primary" })).getByRole("link", { name: "Architecture" }));
    expect(headingButton(/How lavallet.net is put together/i)).toHaveAttribute("aria-expanded", "true");
    expect(window.location.hash).toBe("#platform");

    await user.click(screen.getByRole("link", { name: "Live Trends" }));
    expect(headingButton(/AI & developer trends/i)).toHaveAttribute("aria-expanded", "true");
    expect(window.location.hash).toBe("#trends");
  });
});
