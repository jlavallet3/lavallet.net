import type { ReactNode } from "react";
import { trackClick } from "../lib/analytics";
import { safeHttpUrl } from "../lib/format";

export interface SlideSource {
  label: string;
  href: string;
}

export function SlideChrome({
  intro,
  takeaway,
  sources,
  children,
}: {
  intro: string;
  takeaway: string;
  sources: SlideSource[];
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <p className="max-w-3xl text-sm text-muted">{intro}</p>
      <div className="mt-4">{children}</div>
      <p className="mt-5 text-sm">
        <span className="font-semibold text-ink">Why this matters. </span>
        <span className="text-muted">{takeaway}</span>
      </p>
      <p className="mt-3 text-sm text-muted">
        Source:{" "}
        {sources.map((source, index) => {
          const href = safeHttpUrl(source.href);
          return (
            <span key={source.href}>
              {index > 0 ? " · " : null}
              {href ? (
                <a
                  className="text-signal underline-offset-2 hover:underline"
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() =>
                    trackClick("/clicks/trends/sources", "portfolio_cta_clicked", {
                      label: source.label,
                      target: href,
                    })
                  }
                >
                  {source.label}
                </a>
              ) : (
                source.label
              )}
            </span>
          );
        })}
      </p>
    </div>
  );
}
