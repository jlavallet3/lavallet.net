const INIT_KEY = "__lavalletTactileInitialized" as const;
const PULSE_CLASS = "is-click-pulse";
const PULSE_MS = 280;

const PRESS_SELECTOR = [
  "button:not(:disabled):not([aria-disabled='true'])",
  "a.btn",
  "a.chip",
  "a.skip",
  "[role='button']:not([aria-disabled='true'])",
  "[role='tab']:not([aria-disabled='true'])",
].join(",");

const LINK_SELECTOR = "a[href]";

type TactileWindow = Window & {
  [INIT_KEY]?: boolean;
};

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function closestPressTarget(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const match = target.closest(PRESS_SELECTOR);
  if (!(match instanceof HTMLElement)) return null;
  if (match.classList.contains("section-heading-bar")) {
    const toggle = match.querySelector(".section-toggle");
    if (toggle instanceof HTMLElement) return toggle;
  }
  return match;
}

function closestInteractive(target: EventTarget | null): HTMLElement | null {
  const press = closestPressTarget(target);
  if (press) return press;
  if (!(target instanceof Element)) return null;
  const link = target.closest(LINK_SELECTOR);
  return link instanceof HTMLElement ? link : null;
}

function pulse(element: HTMLElement): void {
  if (prefersReducedMotion()) {
    element.classList.add("is-click-confirm");
    window.setTimeout(() => element.classList.remove("is-click-confirm"), 180);
    return;
  }

  element.classList.remove(PULSE_CLASS);
  void element.offsetWidth;
  element.classList.add(PULSE_CLASS);
  window.setTimeout(() => element.classList.remove(PULSE_CLASS), PULSE_MS);
}

function tapHaptic(): void {
  if (prefersReducedMotion()) return;
  try {
    navigator.vibrate?.(10);
  } catch {
    /* Vibration is optional and must never break a click. */
  }
}

/**
 * Delegated click confirmation for buttons, pills, tabs, and links.
 * Safe to call more than once: React StrictMode and Vite HMR hit the same guard.
 */
export function initTactileFeedback(): void {
  if (typeof window === "undefined") return;
  const host = window as TactileWindow;
  if (host[INIT_KEY]) return;
  host[INIT_KEY] = true;

  document.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0) return;
      const interactive = closestInteractive(event.target);
      if (!interactive) return;
      tapHaptic();
      const pressTarget = closestPressTarget(event.target);
      if (pressTarget) pulse(pressTarget);
    },
    { capture: true, passive: true },
  );

  document.addEventListener(
    "click",
    (event) => {
      if (event.detail !== 0) return;
      const pressTarget = closestPressTarget(event.target);
      if (pressTarget) pulse(pressTarget);
    },
    { capture: true },
  );
}
