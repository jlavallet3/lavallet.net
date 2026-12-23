import { render } from "@testing-library/react";
import { vi } from "vitest";
import { App } from "../App";
import { jsonResponse, validTrends } from "./trendsFixture";

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

async function cloneOrCreate(response: Response | Promise<Response> | (() => Promise<Response>)): Promise<Response> {
  const resolved = typeof response === "function" ? await response() : await response;
  return resolved.clone();
}

export function mockTrendsFetch(
  response: Response | Promise<Response> | (() => Promise<Response>),
  insights: Response | Promise<Response> | (() => Promise<Response>) = new Response("Not found", { status: 404 }),
) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = requestUrl(input);
    if (url.includes("insights.json")) return cloneOrCreate(insights);
    return cloneOrCreate(response);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

export function renderApp() {
  document.documentElement.classList.add("dark");
  document.documentElement.style.colorScheme = "dark";
  return render(<App />);
}

export function mockValidTrendsFetch() {
  return mockTrendsFetch(jsonResponse(validTrends));
}
