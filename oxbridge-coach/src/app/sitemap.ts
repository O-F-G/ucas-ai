import type { MetadataRoute } from "next"
import { site } from "@/config/site"

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  return [
    { url: `${site.url}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${site.url}/privacy`, lastModified: new Date(site.legalUpdated), changeFrequency: "yearly", priority: 0.3 },
    { url: `${site.url}/terms`, lastModified: new Date(site.legalUpdated), changeFrequency: "yearly", priority: 0.3 },
  ]
}
