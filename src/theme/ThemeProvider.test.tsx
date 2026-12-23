import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Navbar } from "../components/Navbar";
import { ThemeProvider } from "./ThemeProvider";

function renderNavbar() {
  return render(
    <ThemeProvider>
      <Navbar />
    </ThemeProvider>,
  );
}

describe("theme toggle", () => {
  it("defaults to the document theme and switches light/dark state", async () => {
    const user = userEvent.setup();
    document.documentElement.classList.add("dark");
    renderNavbar();

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(screen.getByRole("button", { name: "Switch to light theme" })).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: "Switch to light theme" }));

    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe("light");
    expect(screen.getByRole("button", { name: "Switch to dark theme" })).toHaveAttribute("aria-pressed", "false");
  });

  it("persists the preference in localStorage and restores it on remount", async () => {
    const user = userEvent.setup();
    document.documentElement.classList.add("dark");
    const first = renderNavbar();

    await user.click(screen.getByRole("button", { name: "Switch to light theme" }));
    expect(localStorage.getItem("lavallet-theme")).toBe("light");

    first.unmount();
    document.documentElement.className = "";
    document.documentElement.classList.add("light");
    renderNavbar();

    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(screen.getByRole("button", { name: "Switch to dark theme" })).toBeInTheDocument();
  });
});
