import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://veriscope.ai"),
  title: {
    default: "Veriscope — the agent's verifiable lens on YouTube",
    template: "%s · Veriscope",
  },
  description:
    "Agent-native, cite-able, signed video data from YouTube — for AI agents and the humans who build with them.",
  openGraph: {
    type: "website",
    siteName: "Veriscope",
    title: "Veriscope",
    description: "Agent-native, cite-able, signed video data from YouTube.",
  },
  twitter: { card: "summary_large_image", creator: "@desiredsols" },
  other: {
    "ai-plugin": "/.well-known/ai-plugin.json",
    "mcp": "/.well-known/mcp.json",
  },
};

const SITE_JSONLD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "Veriscope",
      url: "https://veriscope.ai",
      parentOrganization: {
        "@type": "Organization",
        name: "Desired Solutions",
        url: "https://desiredsolutions.me",
      },
    },
    {
      "@type": "SoftwareApplication",
      name: "Veriscope",
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Web",
      description:
        "Agent-native, cite-able, signed video data from YouTube — for AI agents and the humans who build with them.",
      offers: [
        { "@type": "Offer", price: "0", priceCurrency: "EUR", name: "Free" },
        { "@type": "Offer", price: "0.02", priceCurrency: "EUR", name: "Pay-as-you-go (per unit)" },
        { "@type": "Offer", price: "29", priceCurrency: "EUR", name: "Studio (monthly)" },
      ],
      url: "https://veriscope.ai",
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_JSONLD) }}
        />
        {children}
      </body>
    </html>
  );
}
