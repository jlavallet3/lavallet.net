import { trackClick } from "../lib/analytics";

export const CERTIFICATIONS = [
  {
    id: "AI-901",
    name: "Microsoft Certified: Azure AI Fundamentals",
    href: "https://learn.microsoft.com/api/credentials/share/en-us/JackLavallet-7287/AA54C61BE11A3E3B?sharingId=580C8C4A607409DA",
  },
  {
    id: "AI-103",
    name: "Microsoft Certified: Azure AI Apps and Agents Developer Associate",
    href: "https://learn.microsoft.com/api/credentials/share/en-us/JackLavallet-7287/A6D2C3FE4C97B75F?sharingId=580C8C4A607409DA",
  },
  {
    id: "AI-500",
    name: "Microsoft Certified: Multi-Agent AI Solutions Expert",
    href: "https://learn.microsoft.com/en-us/credentials/certifications/multi-agent-ai-solutions-expert/",
    inProgress: true,
  },
] as const;

export function CertLink({ id, href, label = id }: { id: string; href: string; label?: string }) {
  return (
    <a
      className="text-link"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() =>
        trackClick(`/clicks/certifications/${id.toLowerCase()}`, "portfolio_cta_clicked", { label: id, target: href })
      }
    >
      {label}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
