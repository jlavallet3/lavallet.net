import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { mockValidTrendsFetch, renderApp } from "../test/renderApp";

describe("project showcase cards", () => {
  beforeEach(() => {
    mockValidTrendsFetch();
    window.history.replaceState(null, "", "/#work");
  });

  it("marks the meal planner as Preview and links the live demo and repo", async () => {
    renderApp();

    const card = screen.getByRole("heading", { name: "Family Meal & Grocery Planner" }).closest("article");
    expect(card).not.toBeNull();
    const mealPlanner = within(card as HTMLElement);

    expect(mealPlanner.getByText("Preview")).toHaveClass("chip-preview");
    expect(card).toHaveClass("panel-preview");
    expect(mealPlanner.getByText(/Visitors land in Demo Mode with no sign-in/)).toBeInTheDocument();
    expect(mealPlanner.queryByText(/One click opens a pre-seeded sample kitchen/)).not.toBeInTheDocument();
    expect(mealPlanner.getByText("FastAPI")).toBeInTheDocument();
    expect(mealPlanner.getByText("React")).toBeInTheDocument();
    expect(mealPlanner.getByText("SQLite")).toBeInTheDocument();
    expect(mealPlanner.getByText("Azure Container Apps")).toBeInTheDocument();
    expect(mealPlanner.queryByText("Azure SQL")).not.toBeInTheDocument();
    expect(mealPlanner.queryByText("Microsoft Foundry")).not.toBeInTheDocument();

    const demo = mealPlanner.getByRole("link", { name: "Live Demo" });
    expect(demo).toHaveAttribute("href", "https://meals.lavallet.net");
    expect(demo).toHaveAttribute("target", "_blank");
    expect(demo).toHaveClass("btn-breathe");

    const repo = mealPlanner.getByRole("link", { name: "GitHub Repo" });
    expect(repo).toHaveAttribute("href", "https://github.com/jlavallet3/meal-planner");
    expect(repo).toHaveAttribute("target", "_blank");
  });

  it("keeps planned cards on Coming soon links", () => {
    renderApp();

    const card = screen.getByRole("heading", { name: "Home Maintenance & Warranty Vault" }).closest("article");
    expect(card).not.toBeNull();
    const warranty = within(card as HTMLElement);

    expect(warranty.getByText("Planned")).toBeInTheDocument();
    expect(card).not.toHaveClass("panel-preview");
    expect(card).not.toHaveClass("panel-complete");
    expect(warranty.getByRole("button", { name: "Live Demo · Coming soon" })).toBeDisabled();
    expect(warranty.getByRole("button", { name: "GitHub · Coming soon" })).toBeDisabled();
    expect(warranty.getByRole("button", { name: "Live Demo · Coming soon" })).not.toHaveClass("btn-breathe");
  });

  it("breathes only the live demo buttons and leaves coming-soon demos still", () => {
    renderApp();

    const liveDemos = screen.getAllByRole("link", { name: "Live Demo" });
    expect(liveDemos.length).toBeGreaterThan(0);
    for (const demo of liveDemos) {
      expect(demo).toHaveClass("btn-breathe");
    }

    const comingSoon = screen.getAllByRole("button", { name: "Live Demo · Coming soon" });
    expect(comingSoon.length).toBeGreaterThan(0);
    for (const button of comingSoon) {
      expect(button).toBeDisabled();
      expect(button).not.toHaveClass("btn-breathe");
    }
  });

  it("opens the meal planner architecture dialog from the card", async () => {
    const user = userEvent.setup();
    renderApp();

    const card = screen.getByRole("heading", { name: "Family Meal & Grocery Planner" }).closest("article");
    expect(card).not.toBeNull();
    await user.click(within(card as HTMLElement).getByRole("button", { name: "Architecture" }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByRole("heading", { name: "Family Meal & Grocery Planner" })).toBeInTheDocument();
    expect(within(dialog).getByRole("heading", { name: "SQLite" })).toBeInTheDocument();
    expect(within(dialog).queryByRole("heading", { name: "Azure SQL" })).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("heading", { name: "Microsoft Foundry" })).not.toBeInTheDocument();
    expect(within(dialog).getByText(/Non-family reviewers can exercise every feature/)).toBeInTheDocument();
    expect(within(dialog).queryByText(/Employers can exercise every feature/)).not.toBeInTheDocument();
    expect(within(dialog).getByText(/Demo Mode is the default household/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Kitchen AI already includes recipe URL import/)).toBeInTheDocument();
    expect(within(dialog).queryByText(/A later slice can add structured suggestions/)).not.toBeInTheDocument();
    expect(within(dialog).queryByText(/One click opens a pre-seeded sample kitchen/)).not.toBeInTheDocument();
    expect(within(dialog).queryByText(/Demo Mode is one click/)).not.toBeInTheDocument();
  });
});
