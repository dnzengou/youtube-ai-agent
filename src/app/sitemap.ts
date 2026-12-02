import type { MetadataRoute } from "next";
import { shares } from "@/lib/shares";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = "https://veriscope.ai";
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/docs`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/pricing`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/mcp`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
  ];

  // Shares are the SEO surface — one URL per published draft.
  let shareEntries: MetadataRoute.Sitemap = [];
  try {
    const recent = await shares.recent(500);
    shareEntries = recent.map((s) => ({
      url: `${base}/s/${s.id}`,
      lastModified: new Date(s.created_at),
      changeFrequency: "never" as const,
      priority: 0.6,
    }));
  } catch {
    // DB not wired yet; sitemap stays static.
  }

  return [...staticEntries, ...shareEntries];
}
