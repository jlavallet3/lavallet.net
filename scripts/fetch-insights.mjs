#!/usr/bin/env node
/**
 * Builds public/data/insights.json from Azure Application Insights and
 * Microsoft Clarity. Credentials stay in the environment. The public file
 * contains aggregate counts and averages only.
 *
 * If neither source can be queried, the script exits 0 and leaves any
 * existing snapshot unchanged so the site stays hidden until a real
 * snapshot exists.
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  APPINSIGHTS_RESOURCE,
  CLARITY_EXPORT_URL,
  PERIODS,
  aggregateClarity,
  buildInsightsFile,
  emptyPeriod,
  engagementForPeriod,
  loadTimeQuery,
  pageViewsQuery,
  sanitizeTopPages,
  seriesFromRows,
  tableRows,
  toNullableNumber,
  toNumber,
  topPagesQuery,
  totalsQuery,
  mergeClarityDaily,
} from "./insights-lib.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public", "data", "insights.json");
const CONFIG = path.join(ROOT, "src", "data", "insightsConfig.json");

function env(name) {
  return (process.env[name] ?? "").trim();
}

async function readJson(file) {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch {
    return null;
  }
}

async function getAzureToken() {
  const existing = env("AZURE_ACCESS_TOKEN");
  if (existing) return existing;

  const tenant = env("AZURE_TENANT_ID");
  const clientId = env("AZURE_CLIENT_ID");
  const clientSecret = env("AZURE_CLIENT_SECRET");
  if (!tenant || !clientId || !clientSecret) return null;

  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
    scope: "https://api.applicationinsights.io/.default",
  });
  const response = await fetch(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!response.ok) {
    throw new Error(`Azure token request failed with HTTP ${response.status}`);
  }
  const payload = await response.json();
  return typeof payload.access_token === "string" ? payload.access_token : null;
}

async function queryAppInsights(appId, token, query) {
  const response = await fetch(`https://api.applicationinsights.io/v1/apps/${appId}/query`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query }),
  });
  if (!response.ok) {
    throw new Error(`Application Insights query failed with HTTP ${response.status}`);
  }
  return response.json();
}

async function fetchPeriod(appId, token, id, now) {
  const spec = PERIODS[id];
  const period = emptyPeriod(spec.days, now);
  const [seriesResult, totalsResult, pagesResult, loadResult] = await Promise.all([
    queryAppInsights(appId, token, pageViewsQuery(spec.days, spec.bin)),
    queryAppInsights(appId, token, totalsQuery(spec.days)),
    queryAppInsights(appId, token, topPagesQuery(spec.days)),
    queryAppInsights(appId, token, loadTimeQuery(spec.days)).catch(() => null),
  ]);

  const totals = tableRows(totalsResult)[0] ?? {};
  const load = loadResult ? tableRows(loadResult)[0] ?? {} : {};
  period.pageViews = toNumber(totals.pageViews);
  period.sessions = toNumber(totals.sessions);
  period.visitors = toNumber(totals.visitors);
  period.avgLoadMs = toNullableNumber(load.avgLoadMs);
  period.series = seriesFromRows(tableRows(seriesResult));
  period.topPages = sanitizeTopPages(tableRows(pagesResult));
  return period;
}

async function fetchClarity() {
  const token = env("CLARITY_API_TOKEN");
  if (!token) return null;

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
  const [totalsResponse, pagesResponse] = await Promise.all([
    fetch(`${CLARITY_EXPORT_URL}?numOfDays=3`, { headers }),
    fetch(`${CLARITY_EXPORT_URL}?numOfDays=3&dimension1=URL`, { headers }),
  ]);

  if (totalsResponse.status === 429 || pagesResponse.status === 429) {
    throw new Error("Clarity Data Export API daily limit reached");
  }
  if (!totalsResponse.ok) {
    throw new Error(`Clarity export failed with HTTP ${totalsResponse.status}`);
  }

  const totals = aggregateClarity(await totalsResponse.json());
  if (pagesResponse.ok) {
    const pages = aggregateClarity(await pagesResponse.json());
    if (pages.topPages.length) totals.topPages = pages.topPages;
  }
  return totals;
}

async function main() {
  const config = (await readJson(CONFIG)) ?? { enabled: true };
  if (config.enabled === false) {
    console.log("Website insights are disabled in src/data/insightsConfig.json. Skipping fetch.");
    return;
  }

  const previous = await readJson(OUT);
  const now = new Date();
  const appId = env("APPINSIGHTS_APP_ID");
  let token = null;
  try {
    token = await getAzureToken();
  } catch (error) {
    console.warn(String(error instanceof Error ? error.message : error));
  }

  const periods = {};
  let appInsightsOk = false;
  if (appId && token) {
    try {
      for (const id of Object.keys(PERIODS)) {
        periods[id] = await fetchPeriod(appId, token, id, now);
      }
      appInsightsOk = true;
    } catch (error) {
      console.warn(`Application Insights: ${error instanceof Error ? error.message : error}`);
    }
  } else {
    console.log("Application Insights credentials are not available. Skipping that source.");
  }

  let clarity = null;
  let clarityOk = false;
  try {
    clarity = await fetchClarity();
    clarityOk = Boolean(clarity);
  } catch (error) {
    console.warn(`Clarity: ${error instanceof Error ? error.message : error}`);
  }
  if (!env("CLARITY_API_TOKEN")) {
    console.log("CLARITY_API_TOKEN is not set. Skipping Clarity.");
  }

  if (!appInsightsOk && !clarityOk) {
    console.log("No live insights source succeeded. Leaving the public snapshot unchanged.");
    return;
  }

  if (!appInsightsOk) {
    if (previous?.periods) {
      Object.assign(periods, previous.periods);
    } else {
      console.log("Clarity returned data, but Application Insights page views are required before publishing a snapshot.");
      return;
    }
  }

  const clarityDaily = mergeClarityDaily(previous?.clarityDaily, clarity);
  for (const id of Object.keys(PERIODS)) {
    if (!periods[id]) periods[id] = emptyPeriod(PERIODS[id].days, now);
    periods[id].engagement = engagementForPeriod(clarityDaily, periods[id].start, periods[id].end);
    if ((!periods[id].topPages || periods[id].topPages.length === 0) && clarity?.topPages?.length) {
      periods[id].topPages = clarity.topPages;
    }
  }

  const file = buildInsightsFile({
    now,
    appInsightsOk,
    clarityOk,
    periods,
    clarityDaily,
  });

  await mkdir(path.dirname(OUT), { recursive: true });
  await writeFile(OUT, `${JSON.stringify(file, null, 2)}\n`);
  console.log(`Wrote ${path.relative(ROOT, OUT)} from ${APPINSIGHTS_RESOURCE}.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
