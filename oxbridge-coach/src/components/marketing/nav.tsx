"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { GraduationCap } from "lucide-react"
import { LanguageSwitch } from "@/components/app-shell"
import { buttonVariants } from "@/components/ui/button"
import { site } from "@/config/site"
import { useLang } from "@/lib/i18n"
import { cn } from "@/lib/utils"

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex size-7 items-center justify-center rounded-[9px] bg-gradient-to-b from-[#2b8cff] to-[#0062d6] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_2px_6px_rgb(0_113_227/0.35)]",
        className
      )}
    >
      <GraduationCap className="size-4" strokeWidth={2.2} />
    </span>
  )
}

export function MarketingNav() {
  const { pick } = useLang()
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const links = [
    { href: "/#features", en: "Features", zh: "功能" },
    { href: "/#how", en: "How it works", zh: "使用方式" },
    { href: "/#pricing", en: "Pricing", zh: "价格" },
    { href: "/#faq", en: "FAQ", zh: "常见问题" },
  ]

  return (
    <header
      className={cn(
        "sticky top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-300",
        scrolled ? "glass-bar border-b hairline" : "border-b border-transparent"
      )}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2">
          <BrandMark />
          <span className="text-[0.9375rem] font-semibold tracking-[-0.02em]">{site.name}</span>
        </Link>
        <nav className="hidden flex-1 items-center justify-center gap-7 md:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="text-[0.8125rem] text-foreground/75 transition-colors hover:text-foreground">
              {pick(l.en, l.zh)}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2.5 md:ml-0">
          <LanguageSwitch className="hidden sm:grid" />
          <Link href="/app" className={buttonVariants({ size: "sm" })}>
            {pick("Open app", "打开应用")}
          </Link>
        </div>
      </div>
    </header>
  )
}

export function MarketingFooter() {
  const { pick } = useLang()
  const year = new Date().getFullYear()
  return (
    <footer className="border-t hairline">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:grid-cols-[1.5fr_1fr_1fr] sm:px-8">
        <div className="space-y-3">
          <Link href="/" className="flex items-center gap-2">
            <BrandMark />
            <span className="font-semibold tracking-[-0.02em]">{site.name}</span>
          </Link>
          <p className="max-w-xs text-sm text-muted-foreground">{pick(site.description.en, site.description.zh)}</p>
          <LanguageSwitch className="w-fit sm:hidden" />
        </div>
        <FooterCol
          title={pick("Product", "产品")}
          links={[
            { href: "/app", label: pick("Open app", "打开应用") },
            { href: "/#features", label: pick("Features", "功能") },
            { href: "/#pricing", label: pick("Pricing", "价格") },
            { href: "/#faq", label: pick("FAQ", "常见问题") },
          ]}
        />
        <FooterCol
          title={pick("Company", "关于")}
          links={[
            { href: "/#contact", label: pick("Contact", "联系我们") },
            { href: `mailto:${site.contactEmail}`, label: site.contactEmail },
            { href: "/privacy", label: pick("Privacy", "隐私政策") },
            { href: "/terms", label: pick("Terms", "服务条款") },
          ]}
        />
      </div>
      <div className="mx-auto max-w-6xl space-y-1 border-t hairline px-5 py-6 text-xs text-muted-foreground sm:px-8">
        <p>
          {pick(
            "Oxbridge Coach is independent and is not affiliated with, endorsed by, or connected to the University of Oxford or the University of Cambridge.",
            "Oxbridge Coach 为独立产品，与牛津大学、剑桥大学没有任何隶属、认可或合作关系。"
          )}
        </p>
        <p>
          © {year} {site.company}
        </p>
      </div>
    </footer>
  )
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h3 className="mb-3 text-xs font-semibold text-foreground/80">{title}</h3>
      <ul className="space-y-2 text-sm">
        {links.map((l) => (
          <li key={l.href}>
            <a href={l.href} className="text-muted-foreground transition-colors hover:text-foreground">
              {l.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
