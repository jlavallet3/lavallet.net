import { useState } from "react";
import { trackClick } from "../lib/analytics";
import { newsFilterClickPath } from "../lib/clicks";
import { formatRelative, safeHttpUrl } from "../lib/format";
import { STORY_TAGS, type StoryTag, type TrendStory } from "../types/trends";

type Filter = "All" | StoryTag;

export function NewsFeed({ stories }: { stories: TrendStory[] }) {
  const [filter, setFilter] = useState<Filter>("All");
  const filters: Filter[] = ["All", ...STORY_TAGS];
  const visibleTags = filter === "All" ? STORY_TAGS : [filter];

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="News tags">
        {filters.map((tag) => {
          const count = tag === "All" ? stories.length : stories.filter((story) => story.tag === tag).length;
          const selected = filter === tag;
          return (
            <button
              key={tag}
              type="button"
              role="tab"
              aria-selected={selected}
              className={selected ? "filter-btn is-active" : "filter-btn"}
              onClick={() => {
                trackClick(newsFilterClickPath(tag), "news_filter_selected", { filter: tag });
                setFilter(tag);
              }}
            >
              {tag}
              <span className="ml-2 font-mono text-[11px] opacity-80">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 space-y-8">
        {visibleTags.map((tag) => {
          const items = stories.filter((story) => story.tag === tag);
          if (!items.length) {
            return (
              <p key={tag} className="text-sm text-muted">
                No {tag} items in this snapshot.
              </p>
            );
          }
          return (
            <div key={tag}>
              <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-signal">{tag}</h3>
              <ul className="mt-3 space-y-3">
                {items.map((story) => {
                  const href = safeHttpUrl(story.url);
                  return (
                    <li key={story.id} className="grid grid-cols-[0.55rem_minmax(0,1fr)] gap-3">
                      <span className="mt-[0.65rem] h-1.5 w-1.5 rounded-full bg-copper" aria-hidden="true" />
                      <div className="min-w-0">
                        {href ? (
                          <a
                            href={href}
                            target="_blank"
                            rel="noreferrer"
                            className="text-ink hover:text-signal"
                            onClick={() =>
                              trackClick("/clicks/trends/news", "portfolio_cta_clicked", {
                                label: story.title,
                                target: href,
                              })
                            }
                          >
                            {story.title}
                          </a>
                        ) : (
                          <span>{story.title}</span>
                        )}
                        <p className="mt-1 font-mono text-[11px] text-faint">
                          {story.source}
                          <span aria-hidden="true"> · </span>
                          <time dateTime={story.publishedAt}>{formatRelative(story.publishedAt)}</time>
                          {story.detail ? (
                            <>
                              <span aria-hidden="true"> · </span>
                              {story.detail}
                            </>
                          ) : null}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
