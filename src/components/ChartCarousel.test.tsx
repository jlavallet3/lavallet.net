import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockPrefersReducedMotion } from "../test/setup";
import { trackClick } from "../lib/analytics";
import { ChartCarousel, type CarouselSlide } from "./ChartCarousel";

vi.mock("../lib/analytics", () => ({
  trackClick: vi.fn(),
  trackEvent: vi.fn(),
}));

const slides: CarouselSlide[] = [
  { id: "one", title: "First chart", pill: "One", content: <p>Slide one body</p> },
  { id: "two", title: "Second chart", pill: "Two", content: <p>Slide two body</p> },
  { id: "three", title: "Third chart", pill: "Three", content: <p>Slide three body</p> },
];

describe("ChartCarousel", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders every slide pill and shows the first slide", () => {
    render(<ChartCarousel slides={slides} />);

    expect(screen.getByRole("heading", { name: "First chart" })).toBeInTheDocument();
    expect(screen.getByText("Slide 1 of 3")).toBeInTheDocument();
    expect(screen.getByText("Slide one body")).toBeInTheDocument();
    expect(screen.getAllByRole("tab")).toHaveLength(3);
    expect(screen.getByRole("tab", { name: /One/ })).toHaveAttribute("aria-selected", "true");
  });

  it("moves with Previous and Next and wraps around", async () => {
    const user = userEvent.setup();
    render(<ChartCarousel slides={slides} />);

    await user.click(screen.getByRole("button", { name: "Next chart" }));
    expect(trackClick).toHaveBeenCalledWith("/clicks/trends/carousel/two", "trends_carousel_changed", {
      slideId: "two",
      slideTitle: "Second chart",
      trigger: "manual",
    });
    expect(screen.getByRole("heading", { name: "Second chart" })).toBeInTheDocument();
    expect(screen.getByText("Slide 2 of 3")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Previous chart" }));
    expect(screen.getByRole("heading", { name: "First chart" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Previous chart" }));
    expect(screen.getByRole("heading", { name: "Third chart" })).toBeInTheDocument();
    expect(screen.getByText("Slide 3 of 3")).toBeInTheDocument();
  });

  it("toggles auto-advance with Play and Pause", async () => {
    const user = userEvent.setup();
    render(<ChartCarousel slides={slides} />);

    const pause = screen.getByRole("button", { name: "Pause auto-advance" });
    expect(pause).toHaveAttribute("aria-pressed", "true");

    await user.click(pause);
    const play = screen.getByRole("button", { name: "Play auto-advance" });
    expect(play).toHaveAttribute("aria-pressed", "false");

    await user.click(play);
    expect(screen.getByRole("button", { name: "Pause auto-advance" })).toHaveAttribute("aria-pressed", "true");
  });

  it("auto-advances on a timer until paused", async () => {
    vi.useFakeTimers();
    render(<ChartCarousel slides={slides} />);

    await vi.advanceTimersByTimeAsync(5000);
    expect(screen.getByRole("heading", { name: "Second chart" })).toBeInTheDocument();
    expect(trackClick).not.toHaveBeenCalled();

    screen.getByRole("button", { name: "Pause auto-advance" }).click();
    await vi.advanceTimersByTimeAsync(5000);
    expect(screen.getByRole("heading", { name: "Second chart" })).toBeInTheDocument();
  });

  it("starts paused when prefers-reduced-motion is set", () => {
    mockPrefersReducedMotion(true);
    render(<ChartCarousel slides={slides} />);

    expect(screen.getByRole("button", { name: "Play auto-advance" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("heading", { name: "First chart" })).toBeInTheDocument();
  });
});
