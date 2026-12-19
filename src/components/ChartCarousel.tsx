import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { trackEvent } from "../lib/analytics";

export interface CarouselSlide {
  id: string;
  title: string;
  pill: string;
  content: ReactNode;
}

export function ChartCarousel({ slides }: { slides: CarouselSlide[] }) {
  const labelId = useId();
  const regionRef = useRef<HTMLDivElement>(null);
  const pillsRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const count = slides.length;
  const current = slides[index] ?? slides[0];

  const goTo = useCallback(
    (nextIndex: number) => {
      if (!count) return;
      const wrapped = ((nextIndex % count) + count) % count;
      setIndex((currentIndex) => {
        if (wrapped === currentIndex) return currentIndex;
        const slide = slides[wrapped];
        if (slide) {
          trackEvent("trends_carousel_changed", { slideId: slide.id, slideTitle: slide.title });
        }
        return wrapped;
      });
    },
    [count, slides],
  );

  useEffect(() => {
    if (index >= count) setIndex(0);
  }, [count, index]);

  useEffect(() => {
    const root = pillsRef.current;
    if (!root) return;
    const active = root.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!active) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const left = active.offsetLeft - (root.clientWidth - active.clientWidth) / 2;
    root.scrollTo({ left: Math.max(0, left), behavior: reduce ? "auto" : "smooth" });
  }, [index, current?.id]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(index - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(index + 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      goTo(0);
    } else if (event.key === "End") {
      event.preventDefault();
      goTo(count - 1);
    }
  }

  if (!current) return null;

  return (
    <div
      ref={regionRef}
      className="carousel panel mt-8 min-w-0 p-4 md:p-6"
      role="region"
      aria-roledescription="carousel"
      aria-labelledby={labelId}
      tabIndex={0}
      onKeyDown={onKeyDown}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="kicker">Chart carousel</p>
          <h3 id={labelId} className="mt-2 font-display text-2xl font-semibold tracking-tight">
            {current.title}
          </h3>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.14em] text-faint" aria-live="polite">
            Slide {index + 1} of {count}
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn" onClick={() => goTo(index - 1)} aria-label="Previous chart">
            Previous
          </button>
          <button type="button" className="btn" onClick={() => goTo(index + 1)} aria-label="Next chart">
            Next
          </button>
        </div>
      </div>

      <div ref={pillsRef} className="carousel-pills mt-4" role="tablist" aria-label="Chart slides">
        {slides.map((slide, slideIndex) => {
          const selected = slideIndex === index;
          return (
            <button
              key={slide.id}
              type="button"
              role="tab"
              id={`carousel-tab-${slide.id}`}
              aria-selected={selected}
              aria-controls={`carousel-slide-${slide.id}`}
              className={`carousel-pill ${selected ? "is-active" : ""}`}
              onClick={() => goTo(slideIndex)}
            >
              <span className="carousel-pill-index">{String(slideIndex + 1).padStart(2, "0")}</span>
              <span>{slide.pill}</span>
            </button>
          );
        })}
      </div>

      <div className="carousel-viewport mt-5">
        <div
          key={current.id}
          id={`carousel-slide-${current.id}`}
          className="carousel-slide"
          role="tabpanel"
          aria-labelledby={`carousel-tab-${current.id}`}
        >
          {current.content}
        </div>
      </div>
    </div>
  );
}
