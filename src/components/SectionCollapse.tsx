import {
  faArrowTrendUp,
  faChartPie,
  faIdCard,
  faLayerGroup,
  faSitemap,
  type IconDefinition,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { trackClick } from "../lib/analytics";
import { sectionClickPath } from "../lib/clicks";

export const COLLAPSIBLE_SECTION_IDS = ["trends", "work", "platform", "about", "insights"] as const;

export type CollapsibleSectionId = (typeof COLLAPSIBLE_SECTION_IDS)[number];

const SECTION_HEADING_ICONS: Record<CollapsibleSectionId, IconDefinition> = {
  trends: faArrowTrendUp,
  work: faLayerGroup,
  platform: faSitemap,
  about: faIdCard,
  insights: faChartPie,
};

type ExpandedMap = Record<CollapsibleSectionId, boolean>;

interface SectionCollapseContextValue {
  expanded: ExpandedMap;
  isExpanded: (id: CollapsibleSectionId) => boolean;
  toggle: (id: CollapsibleSectionId) => void;
  expand: (id: CollapsibleSectionId) => void;
}

const SectionCollapseContext = createContext<SectionCollapseContextValue | null>(null);

function allCollapsed(): ExpandedMap {
  return {
    trends: false,
    work: false,
    platform: false,
    about: false,
    insights: false,
  };
}

function initialExpanded(): ExpandedMap {
  const next = allCollapsed();
  if (typeof window === "undefined") return next;
  const id = hashSectionId(window.location.hash);
  if (id) next[id] = true;
  return next;
}

function isCollapsibleSectionId(value: string): value is CollapsibleSectionId {
  return (COLLAPSIBLE_SECTION_IDS as readonly string[]).includes(value);
}

function hashSectionId(hash: string): CollapsibleSectionId | null {
  try {
    const id = decodeURIComponent(hash.replace(/^#/, "")).trim();
    return isCollapsibleSectionId(id) ? id : null;
  } catch {
    return null;
  }
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function scrollToSection(id: string): void {
  const target = document.getElementById(`${id}-heading`) ?? document.getElementById(id);
  if (!target) return;
  target.scrollIntoView({
    behavior: prefersReducedMotion() ? "auto" : "smooth",
    block: "start",
  });
}

export function SectionCollapseProvider({ children }: { children: ReactNode }) {
  const [expanded, setExpanded] = useState<ExpandedMap>(initialExpanded);
  const expandedRef = useRef(expanded);
  const pendingScrollId = useRef<CollapsibleSectionId | null>(null);
  expandedRef.current = expanded;

  const expand = useCallback((id: CollapsibleSectionId) => {
    setExpanded((current) => (current[id] ? current : { ...current, [id]: true }));
  }, []);

  const revealSection = useCallback(
    (id: CollapsibleSectionId, scrollIfCollapsed: boolean) => {
      const wasCollapsed = !expandedRef.current[id];
      expand(id);
      if (scrollIfCollapsed && wasCollapsed) pendingScrollId.current = id;
    },
    [expand],
  );

  const toggle = useCallback((id: CollapsibleSectionId) => {
    const willExpand = !expandedRef.current[id];
    setExpanded((current) => ({ ...current, [id]: !current[id] }));
    if (willExpand) pendingScrollId.current = id;
  }, []);

  useEffect(() => {
    const initialId = hashSectionId(window.location.hash);
    if (initialId) {
      expand(initialId);
      pendingScrollId.current = initialId;
    }

    const onHashChange = () => {
      const id = hashSectionId(window.location.hash);
      if (id) revealSection(id, true);
    };

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      const href = link.getAttribute("href");
      if (!href || !href.startsWith("#") || href === "#") return;
      const id = hashSectionId(href);
      if (!id) return;
      event.preventDefault();
      const wasCollapsed = !expandedRef.current[id];
      if (window.location.hash !== `#${id}`) {
        window.history.pushState(null, "", `#${id}`);
      }
      revealSection(id, true);
      if (wasCollapsed) {
        trackClick(sectionClickPath(id, "open"), "section_toggled", { sectionId: id, action: "open" });
      }
      if (!wasCollapsed) scrollToSection(id);
    };

    window.addEventListener("hashchange", onHashChange);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", onHashChange);
      document.removeEventListener("click", onClick);
    };
  }, [expand, revealSection]);

  useEffect(() => {
    const id = pendingScrollId.current;
    if (!id || !expanded[id]) return;
    let cancelled = false;
    const delay = prefersReducedMotion() ? 0 : 320;
    const timer = window.setTimeout(() => {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          if (cancelled) return;
          pendingScrollId.current = null;
          scrollToSection(id);
        });
      });
    }, delay);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [expanded]);

  const value = useMemo<SectionCollapseContextValue>(
    () => ({
      expanded,
      isExpanded: (id) => expanded[id],
      toggle,
      expand,
    }),
    [expand, expanded, toggle],
  );

  return <SectionCollapseContext.Provider value={value}>{children}</SectionCollapseContext.Provider>;
}

export function useSectionCollapse(id: CollapsibleSectionId) {
  const context = useContext(SectionCollapseContext);
  if (!context) throw new Error("useSectionCollapse must be used within SectionCollapseProvider");
  const expanded = context.isExpanded(id);
  return {
    expanded,
    toggle: () => {
      trackClick(sectionClickPath(id, expanded ? "close" : "open"), "section_toggled", {
        sectionId: id,
        action: expanded ? "close" : "open",
      });
      context.toggle(id);
    },
    expand: () => context.expand(id),
    panelId: `${id}-section-panel`,
    headingId: `${id}-heading`,
  };
}

export function SectionHeadingBar({
  sectionId,
  kicker,
  title,
  updated = false,
}: {
  sectionId: CollapsibleSectionId;
  kicker: string;
  title: string;
  updated?: boolean;
}) {
  const { expanded, toggle, panelId, headingId } = useSectionCollapse(sectionId);
  const action = expanded ? "Collapse" : "Expand";

  return (
    <h2 id={headingId} className="section-heading">
      <button
        type="button"
        className="section-heading-bar"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={toggle}
      >
        <span className="min-w-0">
          <span className="kicker">{kicker}</span>
          <span className="section-heading-title-row mt-3 max-w-3xl">
            <FontAwesomeIcon
              icon={SECTION_HEADING_ICONS[sectionId]}
              className="section-heading-icon"
              aria-hidden="true"
            />
            <span className="section-heading-title font-display text-[2rem] font-semibold leading-[1.15] tracking-tight md:text-[2.5rem] md:leading-none">
              {title}
            </span>
            {updated ? <span className="chip chip-preview section-heading-updated">Updated</span> : null}
          </span>
        </span>
        <span className="btn section-toggle" aria-hidden="true">
          <span>{action}</span>
          <ChevronIcon expanded={expanded} />
        </span>
      </button>
    </h2>
  );
}

export function SectionPanel({
  sectionId,
  children,
}: {
  sectionId: CollapsibleSectionId;
  children: ReactNode;
}) {
  const { expanded, panelId } = useSectionCollapse(sectionId);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    if (expanded) panel.removeAttribute("inert");
    else panel.setAttribute("inert", "");
  }, [expanded]);

  return (
    <div
      ref={panelRef}
      id={panelId}
      className={`section-collapse ${expanded ? "is-open" : "is-collapsed"}`}
      aria-hidden={!expanded}
    >
      <div className="section-collapse-inner">{children}</div>
    </div>
  );
}

function ChevronIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg
      className={`section-chevron ${expanded ? "is-expanded" : ""}`}
      width="14"
      height="14"
      viewBox="0 0 16 16"
      aria-hidden="true"
    >
      <path
        d="M3.2 6.1 8 10.8l4.8-4.7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
