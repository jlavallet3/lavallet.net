import { useEffect, useState } from "react";
import { AboutSection } from "./components/AboutSection";
import { Footer } from "./components/Footer";
import { Hero } from "./components/Hero";
import { Navbar } from "./components/Navbar";
import { PlatformSection } from "./components/PlatformSection";
import { ProjectsSection } from "./components/ProjectsSection";
import { SectionCollapseProvider } from "./components/SectionCollapse";
import { TrendsSection } from "./components/TrendsSection";
import { ThemeProvider } from "./theme/ThemeProvider";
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
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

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

  return (
    <>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <SectionCollapseProvider>
        <Navbar />
        <main id="content">
          <Hero generatedAt={trends?.generatedAt ?? null} />
          <TrendsSection trends={trends} loading={loading} error={error} onTrends={setTrends} />
          <ProjectsSection />
          <PlatformSection />
          <AboutSection />
        </main>
        <Footer />
      </SectionCollapseProvider>
    </>
  );
}
