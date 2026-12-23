import { ApplicationInsights, DistributedTracingModes } from "@microsoft/applicationinsights-web";

const INIT_KEY = "__lavalletAnalyticsInitialized" as const;
const CLIENT_KEY = "__lavalletAppInsights" as const;

type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[][] };

interface AnalyticsWindow extends Window {
  [INIT_KEY]?: boolean;
  [CLIENT_KEY]?: ApplicationInsights;
  clarity?: ClarityFn;
}

function analyticsWindow(): AnalyticsWindow | null {
  if (typeof window === "undefined") return null;
  return window as AnalyticsWindow;
}

function envValue(value: string | undefined): string {
  return (value ?? "").trim();
}

/**
 * Starts Application Insights and Clarity when their Vite variables are non-empty.
 * Safe to call more than once: React StrictMode and Vite HMR hit the same guard.
 * Unset variables do not inject scripts or open telemetry connections.
 */
export function initAnalytics(): void {
  const host = analyticsWindow();
  if (!host || host[INIT_KEY]) return;
  host[INIT_KEY] = true;

  const connectionString = envValue(import.meta.env.VITE_APPINSIGHTS_CONNECTION_STRING);
  const clarityProjectId = envValue(import.meta.env.VITE_CLARITY_PROJECT_ID);

  if (connectionString) startApplicationInsights(host, connectionString);
  if (clarityProjectId) startClarity(host, clarityProjectId);
}

function startApplicationInsights(host: AnalyticsWindow, connectionString: string): void {
  try {
    const client = new ApplicationInsights({
      config: {
        connectionString,
        enableAutoRouteTracking: true,
        enableCorsCorrelation: true,
        enableRequestHeaderTracking: true,
        enableResponseHeaderTracking: true,
        distributedTracingMode: DistributedTracingModes.W3C,
      },
    });
    client.loadAppInsights();
    client.trackPageView();
    host[CLIENT_KEY] = client;
  } catch {
    host[CLIENT_KEY] = undefined;
  }
}

function startClarity(host: AnalyticsWindow, projectId: string): void {
  if (!/^[A-Za-z0-9]+$/.test(projectId) || host.clarity) return;
  const src = `https://www.clarity.ms/tag/${projectId}`;
  if (document.querySelector(`script[src="${src}"]`)) return;

  const clarity = function (...args: unknown[]) {
    clarity.q = clarity.q ?? [];
    clarity.q.push(args);
  } as ClarityFn;
  host.clarity = clarity;

  const script = document.createElement("script");
  script.async = true;
  script.src = src;
  const firstScript = document.getElementsByTagName("script")[0];
  if (firstScript?.parentNode) firstScript.parentNode.insertBefore(script, firstScript);
  else document.head.appendChild(script);
}

/** Logs a custom event when Application Insights is initialized. Otherwise a no-op. */
export function trackEvent(name: string, properties?: Record<string, string>): void {
  const client = analyticsWindow()?.[CLIENT_KEY];
  if (!client) return;
  try {
    client.trackEvent({ name }, properties);
  } catch {
    // Telemetry must not break the click that triggered it.
  }
}

/** Records a visitor click as a custom event. Does not call trackPageView. */
export function trackClick(clickPath: string, name: string, properties?: Record<string, string>): void {
  trackEvent(name, { ...properties, clickPath });
}
