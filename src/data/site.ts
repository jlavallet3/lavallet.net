export const site = {
  name: "Jack Lavallet",
  domain: "lavallet.net",
  url: "https://lavallet.net",
  positioning: "Enterprise Architect · Technical Leader · Microsoft Certified AI Developer · C#, Python, .NET & Azure Cloud",
  github: "https://github.com/jlavallet3",
  githubHandle: "jlavallet3",
  /**
   * Full profile URL, including /in/. An empty string or a URL without /in/
   * keeps the control visible but does not navigate to a guessed profile.
   */
  linkedin: "https://www.linkedin.com/in/jlavallet/",
  email: "hello@lavallet.net",
  mcpApiUrl: (import.meta.env.VITE_MCP_API_URL ?? "").trim(),
} as const;

export const credentials = [
  "Microsoft Certified AI Developer",
  ".NET / Azure Cloud Architecture",
  "C# · ASP.NET Core & .NET Framework",
  "Entity Framework",
  "Python · FastAPI",
  "Microsoft Foundry",
  "Microsoft Agent Framework",
  "SQLite · SQL Server - Azure SQL · Cosmos\u00a0DB",
  "GitHub · Azure DevOps · Atlassian",
] as const;
