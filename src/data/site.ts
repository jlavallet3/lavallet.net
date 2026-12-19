export const site = {
  name: "Jack Lavallet",
  domain: "lavallet.net",
  url: "https://lavallet.net",
  positioning: "Enterprise Architect · Microsoft Certified AI Developer · .NET & Azure Cloud",
  github: "https://github.com/jlavallet3",
  githubHandle: "jlavallet3",
  /**
   * Full profile URL, including /in/. An empty string or a URL without /in/
   * keeps the control visible but does not navigate to a guessed profile.
   */
  linkedin: "",
  email: "hello@lavallet.net",
  mcpApiUrl: (import.meta.env.VITE_MCP_API_URL ?? "").trim(),
} as const;

export const credentials = [
  "Microsoft Certified AI Developer",
  ".NET / Azure cloud architecture",
  "C# · ASP.NET Core & .NET Framework",
  "Entity Framework ORM",
  "Python · FastAPI",
  "Microsoft Foundry",
  "SQL Server - Azure SQL · Cosmos\u00a0DB",
  "GitHub · Azure DevOps · Atlassian",
] as const;
