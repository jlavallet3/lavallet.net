/** Verified published benchmarks used by the trends carousel. Do not invent values. */

export const FORTUNE_ADOPTION = [
  {
    id: "m365-copilot",
    name: "Microsoft 365 Copilot",
    short: "M365 Copilot",
    audience: "Fortune 500",
    rate: 90,
    note: "Reported as more than 90%",
  },
  {
    id: "github-copilot",
    name: "GitHub Copilot",
    short: "GitHub Copilot",
    audience: "Fortune 100",
    rate: 90,
    note: "90% of the Fortune 100",
  },
  {
    id: "foundry",
    name: "Microsoft Foundry",
    short: "Foundry",
    audience: "Fortune 500",
    rate: 80,
    note: "80,000+ customers, 11,000+ models",
  },
  {
    id: "active-agents",
    name: "Active AI Agents in Production",
    short: "Active agents",
    audience: "Fortune 500",
    rate: 80,
    note: "Reported as more than 80%",
  },
] as const;

export const AI_USE_BY_YEAR = [
  { year: "2017", rate: 20 },
  { year: "2018", rate: 47 },
  { year: "2019", rate: 58 },
  { year: "2020", rate: 50 },
  { year: "2021", rate: 56 },
  { year: "2022", rate: 50 },
  { year: "2023", rate: 55 },
  { year: "2024", rate: 72 },
  { year: "2025", rate: 78 },
  { year: "2026", rate: 89 },
] as const;

export const AI_SCALING_GAP = {
  usingAi: 89,
  experimenting: 22,
  piloting: 34,
  stuck: 56,
  scaling: 44,
} as const;

export const AGENT_MATURITY_2026 = [
  { stage: "Scaling agents", enterprise: 40, smaller: 22 },
  { stage: "Piloting", enterprise: 17, smaller: 18 },
  { stage: "Experimenting", enterprise: 16, smaller: 19 },
  { stage: "No use", enterprise: 27, smaller: 41 },
] as const;

export const AGENT_SCALING_YOY = {
  enterprise2025: 27,
  enterprise2026: 40,
  smaller2025: 21,
  smaller2026: 22,
} as const;

export const SOURCE_MS_FY26_Q1 = {
  label: "Microsoft FY26 Q1 Earnings (Oct 2025)",
  href: "https://www.microsoft.com/en-us/investor/events/fy-2026/earnings-fy-2026-q1",
} as const;

export const SOURCE_MS_SECURITY_AGENTS = {
  label: "Microsoft Security Blog (Feb 2026)",
  href: "https://www.microsoft.com/en-us/security/blog/2026/02/10/80-of-fortune-500-use-active-ai-agents-observability-governance-and-security-shape-the-new-frontier/",
} as const;

export const SOURCE_MCKINSEY_2026 = {
  label: "McKinsey State of AI 2026 (Aug 2026)",
  href: "https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai",
} as const;

export const SOURCE_OPENROUTER = {
  label: "OpenRouter rankings (CC BY 4.0)",
  href: "https://openrouter.ai/rankings",
} as const;
