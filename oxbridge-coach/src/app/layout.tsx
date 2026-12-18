import type { Metadata, Viewport } from "next"
import { Toaster } from "@/components/ui/sonner"
import { site } from "@/config/site"
import "./globals.css"

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} · ${site.nameZh}`,
    template: `%s · ${site.name}`,
  },
  description: site.description.en,
  applicationName: site.name,
  keywords: ["Oxford", "Cambridge", "Oxbridge", "UCAS", "personal statement", "牛津", "剑桥", "牛剑申请", "个人陈述"],
  openGraph: {
    type: "website",
    siteName: site.name,
    title: `${site.name} · ${site.nameZh}`,
    description: site.description.en,
    url: site.url,
  },
  twitter: { card: "summary_large_image", title: site.name, description: site.description.en },
  appleWebApp: { title: site.name, statusBarStyle: "default" },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f5f7" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0c" },
  ],
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      <body className="min-h-full">
        {children}
        <Toaster position="top-center" richColors />
      </body>
    </html>
  )
}
