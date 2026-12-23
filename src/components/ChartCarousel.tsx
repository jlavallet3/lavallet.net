import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { trackClick } from "../lib/analytics";

export interface CarouselSlide {
  id: string;
  title: string;
  pill: string;
  content: ReactNode;
}

const AUTO_ADVANCE_MS = 5000;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ChartCarousel({ slides, active = true }: { slides: CarouselSlide[]; active?: boolean }) {
  const labelId = useId();
  const regionRef = useRef<HTMLDivElement>(null);
  const pillsRef = useRef<HTMLDivElement>(null);
  const indexRef = useRef(0);
  const [index, setIndex] = useState(0);
  const [autoAdvance, setAutoAdvance] = useState(() => !prefersReducedMotion());
  const [hovered, setHovered] = useState(false);
  const [keyboardFocusWithin, setKeyboardFocusWithin] = useState(false);
  const [timerNonce, setTimerNonce] = useState(0);
  const count = slides.length;
  const current = slides[index] ?? slides[0];
  indexRef.current = index;

  const goTo = useCallback(
    (nextIndex: number, trigger: "manual" | "automatic" = "automatic") => {
      if (!count) return;
      const wrapped = ((nextIndex % count) + count) % count;
      if (wrapped === indexRef.current) return;
      const slide = slides[wrapped];
      if (slide && trigger === "manual") {
        trackClick(`/clicks/trends/carousel/${slide.id}`, "trends_carousel_changed", {
          slideId: slide.id,
          slideTitle: slide.title,
          trigger: "manual",
        });
      }
      indexRef.current = wrapped;
      setIndex(wrapped);
    },
    [count, slides],
  );

  const resetTimer = useCallback(() => {
    setTimerNonce((nonce) => nonce + 1);
  }, []);

  const goToManual = useCallback(
    (nextIndex: number) => {
      goTo(nextIndex, "manual");
      resetTimer();
    },
    [goTo, resetTimer],
  );

  const timerActive = active && autoAdvance && !hovered && !keyboardFocusWithin && count > 1;

  useEffect(() => {
    if (index >= count) setIndex(0);
  }, [count, index]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => {
      if (media.matches) setAutoAdvance(false);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!timerActive) return;
    const id = window.setInterval(() => {
      goTo(indexRef.current + 1, "automatic");
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(id);
  }, [goTo, timerActive, timerNonce]);

  useEffect(() => {
    const root = pillsRef.current;
    if (!root) return;
    const active = root.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!active) return;
    const reduce = prefersReducedMotion();
    const left = active.offsetLeft - (root.clientWidth - active.clientWidth) / 2;
    root.scrollTo({ left: Math.max(0, left), behavior: reduce ? "auto" : "smooth" });
  }, [index, current?.id]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToManual(index - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goToManual(index + 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      goToManual(0);
    } else if (event.key === "End") {
      event.preventDefault();
      goToManual(count - 1);
    }
  }

  const syncKeyboardFocus = useCallback(() => {
    const root = regionRef.current;
    const active = document.activeElement;
    setKeyboardFocusWithin(
      Boolean(root && active instanceof HTMLElement && root.contains(active) && active.matches(":focus-visible")),
    );
  }, []);

  function onFocusCapture() {
    syncKeyboardFocus();
  }

  function onBlurCapture(event: FocusEvent<HTMLDivElement>) {
    const next = event.relatedTarget as Node | null;
    if (!event.currentTarget.contains(next)) {
      setKeyboardFocusWithin(false);
      return;
    }
    window.requestAnimationFrame(syncKeyboardFocus);
  }

  function toggleAutoAdvance() {
    setAutoAdvance((enabled) => {
      trackClick(enabled ? "/clicks/trends/carousel/pause" : "/clicks/trends/carousel/play", "trends_carousel_autoadvance", {
        action: enabled ? "pause" : "play",
      });
      return !enabled;
    });
    resetTimer();
  }

  if (!current) return null;

  const playLabel = autoAdvance ? "Pause auto-advance" : "Play auto-advance";

  return (
    <div
      ref={regionRef}
      className="carousel panel mt-8 min-w-0 p-4 md:p-6"
      role="region"
      aria-roledescription="carousel"
      aria-labelledby={labelId}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={onFocusCapture}
      onBlurCapture={onBlurCapture}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="kicker">Chart carousel</p>
          <h3 id={labelId} className="mt-2 font-display text-2xl font-semibold tracking-tight">
            {current.title}
          </h3>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.14em] text-faint" aria-live="polite">
            Slide {index + 1} of {count}
          </p>
        </div>
        <div className="carousel-controls">
          <button type="button" className="btn" onClick={() => goToManual(index - 1)} aria-label="Previous chart">
            Previous
          </button>
          <button type="button" className="btn" onClick={() => goToManual(index + 1)} aria-label="Next chart">
            Next
          </button>
          <button
            type="button"
            className="btn carousel-play"
            onClick={toggleAutoAdvance}
            aria-pressed={autoAdvance}
            aria-label={playLabel}
            title={playLabel}
          >
            {autoAdvance ? <PauseIcon /> : <PlayIcon />}
            {autoAdvance ? "Pause" : "Play"}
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
              onClick={() => goToManual(slideIndex)}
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

function PlayIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M5.1 3.15v9.7L13.1 8 5.1 3.15Z" fill="currentColor" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="3.6" y="3" width="3" height="10" rx="0.7" fill="currentColor" />
      <rect x="9.4" y="3" width="3" height="10" rx="0.7" fill="currentColor" />
    </svg>
  );
}
