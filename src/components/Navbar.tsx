import { useEffect, useRef, useState } from "react";
import { site } from "../data/site";
import { trackClick } from "../lib/analytics";
import { useTheme } from "../theme/ThemeProvider";

const LINKS = [
  { href: "#trends", label: "Trends" },
  { href: "#work", label: "Work" },
  { href: "#platform", label: "Architecture" },
];

export function Navbar({ showInsights = false }: { showInsights?: boolean }) {
  const links = showInsights
    ? [...LINKS, { href: "#insights", label: "Insights" }, { href: "#about", label: "About" }]
    : [...LINKS, { href: "#about", label: "About" }];
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const next = theme === "dark" ? "light" : "dark";
  const linkedin = site.linkedin.includes("/in/") ? site.linkedin : "https://www.linkedin.com/";

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const updateHeaderHeight = () => {
      document.documentElement.style.setProperty("--site-header-height", `${header.getBoundingClientRect().height}px`);
    };
    updateHeaderHeight();
    const observer = new ResizeObserver(updateHeaderHeight);
    observer.observe(header);
    window.addEventListener("resize", updateHeaderHeight);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateHeaderHeight);
    };
  }, []);

  return (
    <header ref={headerRef} className="sticky top-0 z-40 border-b border-line bg-nav backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3">
        <a
          href="#top"
          className="flex items-center gap-3 no-underline"
          onClick={() => trackClick("/clicks/nav/home", "nav_home_clicked")}
        >
          <span className="grid h-9 w-9 place-items-center rounded-md border border-line bg-panel font-mono text-xs text-signal">
            JL
          </span>
          <span>
            <span className="block font-display text-sm font-semibold leading-none tracking-tight">Jack Lavallet</span>
            <span className="mt-1 block font-mono text-[10px] uppercase tracking-[0.16em] text-faint">lavallet.net</span>
          </span>
        </a>

        <nav className="hidden items-center gap-6 text-sm md:flex" aria-label="Primary">
          {links.map((link) => (
            <a key={link.href} href={link.href} className="text-muted no-underline hover:text-ink">
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 sm:flex">
            <a
              className="btn"
              href={site.github}
              target="_blank"
              rel="noreferrer"
              onClick={() => trackClick("/clicks/github", "portfolio_cta_clicked", { label: "GitHub", target: site.github })}
            >
              GitHub
            </a>
            <a
              className="btn"
              href={linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              onClick={() => trackClick("/clicks/linkedin", "portfolio_cta_clicked", { label: "LinkedIn", target: linkedin })}
            >
              LinkedIn
            </a>
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => {
              trackClick("/clicks/theme", "theme_toggled", { theme: next });
              toggle();
            }}
            aria-pressed={theme === "dark"}
            aria-label={`Switch to ${next} theme`}
          >
            <ThemeIcon theme={theme} />
            <span className="hidden sm:inline">{theme === "dark" ? "Light" : "Dark"}</span>
          </button>
          <button
            type="button"
            className="btn md:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() =>
              setOpen((value) => {
                trackClick(value ? "/clicks/nav/menu/close" : "/clicks/nav/menu/open", "nav_menu_toggled", {
                  action: value ? "close" : "open",
                });
                return !value;
              })
            }
          >
            Menu
          </button>
        </div>
      </div>
      {open ? (
        <nav id="mobile-nav" className="border-t border-line px-5 py-3 md:hidden" aria-label="Mobile">
          <div className="flex flex-col gap-1">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-lg px-2 py-2 text-ink no-underline hover:bg-paper-2"
                onClick={() => setOpen(false)}
              >
                {link.label}
              </a>
            ))}
            <a
              href={site.github}
              className="rounded-lg px-2 py-2 text-ink no-underline hover:bg-paper-2 sm:hidden"
              target="_blank"
              rel="noreferrer"
              onClick={() => {
                trackClick("/clicks/github", "portfolio_cta_clicked", { label: "GitHub", target: site.github });
                setOpen(false);
              }}
            >
              GitHub
            </a>
            <a
              href={linkedin}
              className="rounded-lg px-2 py-2 text-ink no-underline hover:bg-paper-2 sm:hidden"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              onClick={() => {
                trackClick("/clicks/linkedin", "portfolio_cta_clicked", { label: "LinkedIn", target: linkedin });
                setOpen(false);
              }}
            >
              LinkedIn
            </a>
          </div>
        </nav>
      ) : null}
    </header>
  );
}

function ThemeIcon({ theme }: { theme: "dark" | "light" }) {
  if (theme === "dark") {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path
          d="M8 1.2v1.6M8 13.2v1.6M1.2 8h1.6M13.2 8h1.6M3.2 3.2l1.1 1.1M11.7 11.7l1.1 1.1M12.8 3.2l-1.1 1.1M4.3 11.7l-1.1 1.1"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M10.2 2.2A5.6 5.6 0 1 0 13.8 9 4.4 4.4 0 0 1 10.2 2.2Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}
