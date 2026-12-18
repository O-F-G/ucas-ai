"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { BookOpenText, Compass, GraduationCap, House, Library, MessagesSquare, Settings, Sparkles, UserRound } from "lucide-react"
import { LangSync } from "@/components/lang-sync"
import { useLang, type DictKey } from "@/lib/i18n"
import { PROVIDER_LABELS, useAiStatus } from "@/lib/use-ai-status"
import { cn } from "@/lib/utils"

const NAV: { href: string; key: DictKey; icon: typeof House; mobile: boolean }[] = [
  { href: "/app", key: "navHome", icon: House, mobile: true },
  { href: "/app/discover", key: "navDiscover", icon: Sparkles, mobile: true },
  { href: "/app/coach", key: "navCoach", icon: MessagesSquare, mobile: true },
  { href: "/app/library", key: "navLibrary", icon: Library, mobile: true },
  { href: "/app/statement", key: "navStatement", icon: BookOpenText, mobile: true },
  { href: "/app/roadmap", key: "navRoadmap", icon: Compass, mobile: false },
  { href: "/app/profile", key: "navProfile", icon: UserRound, mobile: false },
  { href: "/app/settings", key: "navSettings", icon: Settings, mobile: false },
]

function isActive(pathname: string, href: string) {
  return href === "/app" ? pathname === "/app" : pathname.startsWith(href)
}

export function LanguageSwitch({ className }: { className?: string }) {
  const { lang, toggle } = useLang()
  return (
    <div role="group" aria-label="Language / 语言" className={cn("relative grid grid-cols-2 rounded-full bg-fill p-[3px] text-xs font-medium", className)}>
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-[3px] left-[3px] w-[calc(50%-3px)] rounded-full bg-card shadow-[0_1px_3px_rgb(0_0_0/0.12)] transition-transform duration-300 ease-out dark:bg-white/15",
          lang === "zh" && "translate-x-full"
        )}
      />
      {(["en", "zh"] as const).map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={lang === l}
          onClick={() => lang !== l && toggle()}
          className={cn("relative z-10 h-7 rounded-full px-3 transition-colors duration-300", lang === l ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
        >
          {l === "en" ? "EN" : "中文"}
        </button>
      ))}
    </div>
  )
}

function AppMark({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <span
      className={cn(
        "flex items-center justify-center rounded-[10px] bg-gradient-to-b from-[#2b8cff] to-[#0062d6] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_2px_6px_rgb(0_113_227/0.35)]",
        size === "md" ? "size-8" : "size-7"
      )}
    >
      <GraduationCap className={size === "md" ? "size-4.5" : "size-4"} strokeWidth={2.2} />
    </span>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { t, lang } = useLang()
  const { isDemo, status, effective } = useAiStatus()

  return (
    <div className="min-h-dvh lg:pl-64">
      <LangSync />
      {/* Desktop sidebar, like macOS System Settings */}
      <aside className="glass-bar fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r hairline px-3 pt-5 pb-4 lg:flex">
        <Link href="/app" className="mb-6 flex items-center gap-2.5 px-2">
          <AppMark />
          <span className="leading-tight">
            <span className="block text-[0.9375rem] font-semibold tracking-[-0.02em]">Oxbridge Coach</span>
            <span className="block text-[0.7rem] text-muted-foreground">牛剑申请教练</span>
          </span>
        </Link>
        <nav className="flex flex-1 flex-col gap-0.5">
          {NAV.map(({ href, key, icon: Icon }) => {
            const active = isActive(pathname, href)
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "press flex h-9 items-center gap-2.5 rounded-[10px] px-2.5 text-[0.875rem] tracking-[-0.01em] transition-colors duration-200",
                  active ? "bg-primary text-primary-foreground shadow-[0_1px_2px_rgb(0_113_227/0.3)]" : "text-foreground/85 hover:bg-fill"
                )}
              >
                <Icon className={cn("size-[1.05rem]", active ? "text-primary-foreground" : "text-primary")} strokeWidth={2} />
                {t(key)}
              </Link>
            )
          })}
        </nav>
        <div className="space-y-3 px-1">
          {status && (
            <Link href="/app/settings" className="flex items-center gap-2 px-1 text-xs text-muted-foreground transition-colors hover:text-foreground">
              <span className={cn("size-1.5 rounded-full", isDemo ? "bg-warning" : "bg-success")} />
              {isDemo ? t("demoBadge") : PROVIDER_LABELS[effective][lang]}
            </Link>
          )}
          <LanguageSwitch className="w-full" />
          <Link href="/" className="block px-1 text-[0.7rem] text-muted-foreground transition-colors hover:text-foreground">
            {t("aboutSite")} ↗
          </Link>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="glass-bar sticky top-0 z-40 flex h-12 items-center justify-between border-b hairline px-4 lg:hidden">
        <Link href="/app" className="flex items-center gap-2">
          <AppMark size="sm" />
          <span className="hidden text-[0.9375rem] font-semibold tracking-[-0.02em] min-[400px]:inline">Oxbridge Coach</span>
        </Link>
        <div className="flex items-center gap-0.5">
          {NAV.filter((n) => !n.mobile).map(({ href, key, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-label={t(key)}
              className={cn("flex size-8 items-center justify-center rounded-full", isActive(pathname, href) ? "bg-accent text-primary" : "text-foreground/70 hover:bg-fill")}
            >
              <Icon className="size-[1.1rem]" />
            </Link>
          ))}
          <LanguageSwitch className="ml-1.5" />
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-5 pt-8 pb-28 sm:px-8 lg:pt-12 lg:pb-16 has-data-wide:max-w-7xl">{children}</main>

      {/* Mobile tab bar, like iOS */}
      <nav className="glass-bar fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t hairline pb-[env(safe-area-inset-bottom)] lg:hidden">
        {NAV.filter((n) => n.mobile).map(({ href, key, icon: Icon }) => {
          const active = isActive(pathname, href)
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn("flex flex-col items-center gap-0.5 pt-2 pb-1.5 text-[0.625rem] font-medium transition-colors", active ? "text-primary" : "text-muted-foreground")}
            >
              <Icon className="size-[1.35rem]" strokeWidth={active ? 2.2 : 1.8} />
              {t(key)}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
