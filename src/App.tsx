import { useEffect, useState } from "react";
import { AboutSection } from "./components/AboutSection";
import { Footer } from "./components/Footer";
import { Hero } from "./components/Hero";
import { InsightsSection } from "./components/InsightsSection";
import { Navbar } from "./components/Navbar";
import { PlatformSection } from "./components/PlatformSection";
import { ProjectsSection } from "./components/ProjectsSection";
import { SectionCollapseProvider } from "./components/SectionCollapse";
import { TrendsSection } from "./components/TrendsSection";
import { insightsConfig } from "./data/insightsConfig";
import { trackClick } from "./lib/analytics";
import { ThemeProvider } from "./theme/ThemeProvider";
import { isInsightsFile, shouldShowInsights, type InsightsFile } from "./types/insights";
import { isTrendsFile, type TrendsFile } from "./types/trends";

export function App() {
  return (
    <ThemeProvider>
      <Shell />
    </ThemeProvider>
  );
}

function Shell() {
  const [trends, setTrends] = useState<TrendsFile | null>(null);
  const [insights, setInsights] = useState<InsightsFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const showInsights = shouldShowInsights(insights, insightsConfig);

  useEffect(() => {
    let cancelled = false;
    fetch("/data/trends.json")
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<unknown>;
      })
      .then((data) => {
        if (cancelled) return;
        if (!isTrendsFile(data)) throw new Error("shape");
        setTrends(data);
      })
      .catch(() => {
        if (!cancelled) setError("The trends snapshot could not be loaded.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/data/insights.json")
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<unknown>;
      })
      .then((data) => {
        if (cancelled) return;
        setInsights(isInsightsFile(data) ? data : null);
      })
      .catch(() => {
        if (!cancelled) setInsights(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <a className="skip" href="#content" onClick={() => trackClick("/clicks/skip-to-content", "skip_to_content_clicked")}>
        Skip to content
      </a>
      <SectionCollapseProvider>
        <Navbar showInsights={showInsights} />
        <main id="content">
          <Hero generatedAt={trends?.generatedAt ?? null} showInsights={showInsights} />
          <TrendsSection trends={trends} loading={loading} error={error} onTrends={setTrends} />
          <ProjectsSection />
          <PlatformSection />
          {showInsights ? <InsightsSection insights={insights} /> : null}
          <AboutSection sectionNumber={showInsights ? "05" : "04"} />
        </main>
        <Footer />
      </SectionCollapseProvider>
    </>
  );
}
