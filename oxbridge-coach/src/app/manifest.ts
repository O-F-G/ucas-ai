import type { MetadataRoute } from "next"
import { site } from "@/config/site"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${site.name} · ${site.nameZh}`,
    short_name: site.name,
    description: site.description.en,
    start_url: "/app",
    display: "standalone",
    background_color: "#f5f5f7",
    theme_color: "#f5f5f7",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  }
}
