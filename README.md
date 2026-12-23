# lavallet.net

Portfolio hub for Jack Lavallet — Microsoft certified AI developer and .NET / Azure cloud architect.

The site is a static React app (Vite, TypeScript, Tailwind). It is meant to deploy on **Azure Static Web Apps (Free)** from GitHub Actions. Charts and the news list read `public/data/trends.json`, which a scheduled workflow refreshes from free public endpoints. No paid API keys.

## Local development

Requirements: Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

Other scripts:

| Script | What it does |
| --- | --- |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit and component tests |
| `npm run test:watch` | Vitest in watch mode |
| `npm run build` | Typecheck and write `dist/` |
| `npm run preview` | Serve the production build |
| `npm run test:e2e` | Playwright regression tests against the production preview |
| `npm run fetch-trends` | Rebuild `public/data/trends.json` from public APIs |

## Tests

Unit and component tests use Vitest and React Testing Library. End-to-end tests use Playwright against the built Vite app.

```bash
npm install
npm test
npx playwright install chromium
npm run build
npm run test:e2e
```

`npm test` covers collapsed-by-default sections, heading and hash expand/collapse, the AI Trends carousel, the theme toggle, and `trends.json` fallback handling. `npm run test:e2e` boots `vite preview`, walks the same visitor journeys, checks credential and anchor links, and fails on console errors or uncaught page exceptions.

GitHub Actions runs typechecking, `npm test`, and Playwright on every pull request and on pushes to `main` ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)). The Azure Static Web Apps workflow still typechecks, builds, and deploys independently.

Theme defaults to dark. The navbar toggle stores the choice in `localStorage` under `lavallet-theme`.

### Edit copy without a redesign

- Contact links: `src/data/site.ts` (`linkedin`, `email`). LinkedIn is a placeholder until `linkedin` contains `/in/`.
- Project cards: `src/data/projects.ts`. Set `status` to `"Live"`, `"In Progress"`, or `"Planned"`, and set `liveUrl` / `repoUrl`. Empty URLs show **Coming soon**.

## Trends pipeline

`scripts/fetch-trends.mjs` pulls, with no API keys:

- Hacker News top stories (Firebase API), filtered to AI / cloud / developer titles
- GitHub repository search (LLM topic, FastAPI, `org:dotnet`, `org:Azure`)
- Hugging Face models sorted by `trendingScore` for the momentum index
- OpenRouter’s public daily rankings CSV for live LLM token usage across open and closed models
- RSS from the Microsoft Foundry blog, the Azure blog, and the .NET blog

It writes a validated `public/data/trends.json`.

The adoption chart needs more than one day of history. The first successful run stores a **one-time baseline** (`live: false`) so the line is readable immediately. Later runs keep that baseline and add or replace a single **measured** point for the current UTC day (`live: true`). The page labels baseline points as baseline.

[`.github/workflows/update-trends.yml`](.github/workflows/update-trends.yml) runs that script on a 12-hour cron (`0 */12 * * *`) and on `workflow_dispatch`. If the JSON changed, the workflow commits it as `github-actions[bot]` and pushes to `main`. That push is what publishes the new file through the Static Web Apps workflow. The trends workflow does not run on every push, so the bot commit does not retrigger itself.

Scheduled workflows run from the default branch only, and only after the workflow file is on that branch. You can run it immediately from the Actions tab with **Run workflow**.

The job needs permission to push. This file sets `contents: write`. If `main` is protected and the bot cannot push, the commit step fails — allow the Actions token to update `main`, or change the job to open a pull request instead.

## Azure Static Web Apps (Free)

[`.github/workflows/azure-static-web-apps.yml`](.github/workflows/azure-static-web-apps.yml) does two things:

1. **verify** — on push to `main` and on pull requests, `npm ci`, `npm run typecheck`, and `npm run build`.
2. **deploy** — uploads the app with `Azure/static-web-apps-deploy` when the repository secret `AZURE_STATIC_WEB_APPS_API_TOKEN` is set. Pull requests get preview environments. Closing a pull request closes the preview. Until the secret exists, deploy is skipped and verify still runs.

Create the Azure resource so this repo stays the owner of the workflow:

1. In the Azure portal, create a **Static Web App**.
2. Plan: **Free**.
3. Deployment source: **Other**. (If you connect GitHub in the portal wizard, Azure adds its own workflow and you will have two.)
4. After the resource exists, open **Manage deployment token** and copy the token.
5. In GitHub: **Settings → Secrets and variables → Actions → New repository secret**.
   - Name: `AZURE_STATIC_WEB_APPS_API_TOKEN`
   - Value: the deployment token
6. Merge to `main`. The deploy job builds `dist/` (`app_location: /`, `output_location: dist`) and uploads it.

`staticwebapp.config.json` sends unknown routes to `index.html` and leaves `/data/*` alone so the trends file is served as JSON.

## Analytics Setup (Application Insights + Microsoft Clarity)

Two optional products. **Application Insights** records page views, browser exceptions, and custom events (architecture modals, the Pattern 1 / Pattern 2 toggle, GitHub, Demo Mode, and other outbound clicks). **Microsoft Clarity** records heatmaps, scroll depth, and session playback. Both stay off unless the production build is given a value. Local `npm run dev` and `npm run build` with the variables unset do not inject either script and do not call either service.

Copy `.env.example` to `.env` only when you want to try them locally, then restart `npm run dev`. Leave the values blank for normal local work. `.env.example` also documents `VITE_MCP_API_URL`.

### Application Insights

1. In the Azure portal, create an **Application Insights** resource (workspace-based) next to the Static Web App.
2. Open **Usage and estimated costs** and set the **daily cap** to **0.1 GB**. That cap is the $0 guardrail: ingestion stops for the rest of the day before a chatty client can spend past the free grant. The monthly free allowance is 5 GB; the cap is what keeps a mistake from becoming a bill.
3. On the resource **Overview** blade, copy the **Connection string**.
4. In GitHub: **Settings → Secrets and variables → Actions → Secrets → New repository secret**.
   - Name: `VITE_APPINSIGHTS_CONNECTION_STRING`
   - Value: the connection string

The browser SDK (`@microsoft/applicationinsights-web`) loads only when that string is non-empty. Correlation is W3C `traceparent` (`enableCorsCorrelation`, plus request and response header tracking, with auto route tracking) so a later FastAPI gateway on Container Apps can join the same trace in Azure Monitor.

### Microsoft Clarity

1. At [clarity.microsoft.com](https://clarity.microsoft.com), create a project for `https://lavallet.net`. Clarity is free.
2. Copy the **Project ID** from the project settings (the short id in the install snippet, not the whole script).
3. In GitHub: **Settings → Secrets and variables → Actions → Variables → New repository variable**.
   - Name: `VITE_CLARITY_PROJECT_ID`
   - Value: the project id

The project id is public — it appears in the page — so it is a variable, not a secret. The connection string stays a secret.

[`.github/workflows/azure-static-web-apps.yml`](.github/workflows/azure-static-web-apps.yml) passes both into the verify build and the Static Web Apps deploy build. An unset GitHub secret or variable becomes an empty string, the build still passes, and that product stays disabled until you add the value and redeploy.

## Point lavallet.net at the app

Do this in DNS **without editing MX records**. Mail is not part of the website. Do not delete or replace an existing SPF TXT. Add the validation TXT as its own record.

1. In the Static Web App, open **Custom domains → Add**.
2. Add the apex `lavallet.net` and, if you want it, `www.lavallet.net`.
3. Create the validation **TXT** record exactly as the portal shows it.
4. For `www`, create the **CNAME** the portal shows, to `<your-app>.azurestaticapps.net`.
5. For the apex, prefer an **ALIAS / ANAME** (CNAME flattening) to that same hostname if your DNS host has it. Otherwise use the **A** record the portal shows. Addresses can change; copy them from Azure rather than from this README.
6. Wait until the portal marks the domain ready. The Free plan requests the certificate.
7. Send yourself a message and confirm MX records are unchanged.

## Pattern 2: `VITE_MCP_API_URL`

Version 1 of the MCP + Foundry toggle is an in-browser trace. It uses the committed snapshot as stand-in tool output and does not call a model.

When the FastAPI gateway is deployed on Container Apps, set the build-time variable `VITE_MCP_API_URL` to that origin plus path, for example `https://trends.example.azurecontainerapps.io/v1/trends/synthesize`.

- Locally: copy `.env.example` to `.env` and set the variable, then restart `npm run dev`.
- In GitHub: **Settings → Secrets and variables → Actions → Variables** → `VITE_MCP_API_URL`. The Static Web Apps workflow passes it into both the verify build and the deploy build.

The value is public in the JavaScript bundle. Point it at a read-only route. Keep Foundry keys on the server, and allow CORS from `https://lavallet.net`.

The button **POSTs**:

```json
{ "task": "developer-trends" }
```

Return either a trends document (`schemaVersion: 1`, same shape as `public/data/trends.json`) or:

```json
{
  "trends": { "schemaVersion": 1 },
  "trace": [{ "step": 1, "name": "Client → FastAPI Gateway", "payload": {} }]
}
```

`scripts/fetch-trends.mjs` is the reference for the document shape: momentum, adoption points, stories, spotlight repos and models, model popularity, and synthesis bullets. The trends section presents those series, plus cited enterprise benchmarks, in an accessible chart carousel.
