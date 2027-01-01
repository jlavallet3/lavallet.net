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

export const OTHER_CERTIFICATIONS = [
  {
    id: "google-ai-essentials",
    name: "Google AI Essentials",
    href: "https://www.coursera.org/account/accomplishments/specialization/8YTCCMMZABD2?utm_source=link&utm_medium=certificate&utm_content=cert_image&utm_campaign=sharing_cta&utm_product=s12n",
  },
  {
    id: "python-for-dotnet-developers",
    name: "Python for .NET Developers",
    href: "https://training.talkpython.fm/certificates/shared/6a624d2a342a2a29da8a2504",
  },
  {
    id: "other-it-legacy-certifications",
    name: "Other IT related or legacy certifications",
    href: "https://www.linkedin.com/in/jlavallet/details/certifications/",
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
