import { LangSync } from "@/components/lang-sync"
import { MarketingFooter, MarketingNav } from "@/components/marketing/nav"

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <LangSync />
      <MarketingNav />
      <main className="flex-1">{children}</main>
      <MarketingFooter />
    </div>
  )
}
