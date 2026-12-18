const NODES = [
  {
    title: "Custom domain",
    body: "lavallet.net points at the Static Web App. Mail stays where it is: existing MX records are not part of this site.",
  },
  {
    title: "Azure Static Web Apps Free",
    body: "The React build in dist/ is the public site, including public/data/trends.json. staticwebapp.config.json keeps the data file from being swallowed by the SPA fallback.",
  },
  {
    title: "GitHub Actions",
    body: "Push to main typechecks, builds, and deploys. A second workflow runs every 12 hours, fetches public trend data with no API keys, and commits the JSON if it changed.",
  },
  {
    title: "Azure Container Apps",
    body: "FastAPI and .NET minimal APIs for the product apps live here, on the consumption plan with scale to zero. The v2 trends gateway belongs on this tier too.",
  },
  {
    title: "Azure SQL and Cosmos DB",
    body: "Relational data uses the Azure SQL free monthly allowance. Cosmos DB’s free tier — 1,000 RU/s and 25 GB — holds the warranty vault’s document chunks and the trivia host’s question bank.",
  },
  {
    title: "Microsoft Foundry",
    body: "The APIs call Foundry for structured plans, RAG answers, and short meet notes. The static site does not. Keys stay on the server.",
  },
];

export function PlatformSection() {
  return (
    <section id="platform" className="border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.1fr)] md:py-24">
        <div>
          <p className="kicker">03 — Platform</p>
          <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-5xl">
            How lavallet.net is put together
          </h2>
          <p className="mt-4 text-muted">
            A free static host for the portfolio, a scheduled job for the trends file, and a Container Apps tier ready
            for the apps that need a runtime. Foundry is behind the APIs.
          </p>
        </div>
        <ol className="rail">
          {NODES.map((node, index) => (
            <li key={node.title}>
              <span className="rail-index">{index + 1}</span>
              <h3 className="font-display text-xl font-semibold">{node.title}</h3>
              <p className="text-sm text-muted">{node.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
