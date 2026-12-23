import { render } from "@testing-library/react";
import { vi } from "vitest";
import { App } from "../App";
import { jsonResponse, validTrends } from "./trendsFixture";

export function mockTrendsFetch(response: Response | Promise<Response> | (() => Promise<Response>)) {
  const fetchMock = vi.fn(async () => {
    if (typeof response === "function") return response();
    return response;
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
