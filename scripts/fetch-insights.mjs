#!/usr/bin/env node
/**
 * Builds public/data/insights.json from Azure Application Insights and
 * Microsoft Clarity. Credentials stay in the environment. The public file
 * contains aggregate counts and averages only.
 *
 * Workspace-based Application Insights resources store telemetry in a Log
 * Analytics workspace, so the primary query path uses that workspace and the
 * AppPageViews / AppBrowserTimings schema. The Application Insights REST API
 * remains a fallback.
 *
 * If Application Insights cannot supply page views, the script keeps the last
 * successful page-view snapshot when one exists. It does not publish zeros
 * from a placeholder or a previous failed fetch.
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  APPINSIGHTS_RESOURCE,
  CLARITY_EXPORT_URL,
  PERIODS,
  aggregateClarity,
  assembleInsightsSnapshot,
  emptyPeriod,
  queriesForSchema,
  sanitizeQueryErrorBody,
  sanitizeTopPages,
  seriesFromRows,
  tableRows,
  toNullableNumber,
  toNumber,
} from "./insights-lib.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public", "data", "insights.json");
const CONFIG = path.join(ROOT, "src", "data", "insightsConfig.json");
const LOG_ANALYTICS_ENDPOINTS = [
  "https://api.loganalytics.azure.com",
  "https://api.loganalytics.io",
];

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
    const detail = sanitizeQueryErrorBody(await response.text());
    throw new Error(`Azure token request failed with HTTP ${response.status}: ${detail}`);
  }
  const payload = await response.json();
  return typeof payload.access_token === "string" ? payload.access_token : null;
}

async function postQuery(label, url, token, query) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query }),
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`${label} failed with HTTP ${response.status}: ${sanitizeQueryErrorBody(text)}`);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${label} returned a non-JSON body: ${sanitizeQueryErrorBody(text)}`);
  }
}

function queryAttempts(appId, appInsightsToken) {
  const attempts = [];
  const workspaceId = env("LOG_ANALYTICS_WORKSPACE_ID");
  const workspaceToken = env("LOG_ANALYTICS_TOKEN") || appInsightsToken;
  if (workspaceId && workspaceToken) {
    for (const endpoint of LOG_ANALYTICS_ENDPOINTS) {
      attempts.push({
        name: `Log Analytics ${endpoint.replace("https://", "")}`,
        schema: "workspace",
        query: (query) =>
          postQuery(
            `Log Analytics query (${endpoint})`,
            `${endpoint}/v1/workspaces/${workspaceId}/query`,
            workspaceToken,
            query,
          ),
      });
    }
  }
  if (appId && appInsightsToken) {
    attempts.push({
      name: "Application Insights REST API (classic schema)",
      schema: "classic",
      query: (query) =>
        postQuery(
          "Application Insights query",
          `https://api.applicationinsights.io/v1/apps/${appId}/query`,
          appInsightsToken,
          query,
        ),
    });
    attempts.push({
      name: "Application Insights REST API (workspace schema)",
      schema: "workspace",
      query: (query) =>
        postQuery(
          "Application Insights query",
          `https://api.applicationinsights.io/v1/apps/${appId}/query`,
          appInsightsToken,
          query,
        ),
    });
  }
  return attempts;
}

async function fetchPeriod(queryFn, schema, id, now) {
  const spec = PERIODS[id];
  const queries = queriesForSchema(schema);
  const period = emptyPeriod(spec.days, now);
  const [seriesResult, totalsResult, pagesResult, loadResult] = await Promise.all([
    queryFn(queries.pageViewsQuery(spec.days, spec.bin)),
    queryFn(queries.totalsQuery(spec.days)),
    queryFn(queries.topPagesQuery(spec.days)),
    queryFn(queries.loadTimeQuery(spec.days)).catch((error) => {
      console.warn(String(error instanceof Error ? error.message : error));
      return null;
    }),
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

async function fetchAppInsightsPeriods(appId, token, now) {
  const attempts = queryAttempts(appId, token);
  if (!attempts.length) {
    throw new Error("Application Insights credentials are not available.");
  }

  const errors = [];
  for (const attempt of attempts) {
    try {
      const periods = {};
      for (const id of Object.keys(PERIODS)) {
        periods[id] = await fetchPeriod(attempt.query, attempt.schema, id, now);
      }
      console.log(`Application Insights: queried ${attempt.name}.`);
      return periods;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push(`${attempt.name}: ${message}`);
      console.warn(`Application Insights: ${attempt.name}: ${message}`);
    }
  }
  throw new Error(errors.join(" | "));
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
    const detail = sanitizeQueryErrorBody(await totalsResponse.text());
    throw new Error(`Clarity export failed with HTTP ${totalsResponse.status}: ${detail}`);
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
  const canQueryAppInsights = Boolean((appId && token) || (env("LOG_ANALYTICS_WORKSPACE_ID") && (env("LOG_ANALYTICS_TOKEN") || token)));
  if (canQueryAppInsights) {
    try {
      Object.assign(periods, await fetchAppInsightsPeriods(appId, token, now));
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

  const assembled = assembleInsightsSnapshot({
    previous,
    now,
    appInsightsOk,
    clarityOk,
    periods,
    clarity,
  });

  if (!assembled.write) {
    console.log(assembled.reason);
    if (canQueryAppInsights && !appInsightsOk) process.exitCode = 1;
    return;
  }

  await mkdir(path.dirname(OUT), { recursive: true });
  await writeFile(OUT, `${JSON.stringify(assembled.file, null, 2)}\n`);
  console.log(`Wrote ${path.relative(ROOT, OUT)} from ${APPINSIGHTS_RESOURCE}.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
