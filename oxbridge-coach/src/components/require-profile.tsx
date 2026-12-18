"use client"

import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useLang } from "@/lib/i18n"
import { stores, useHydrated, useStore } from "@/lib/storage"
import type { Profile } from "@/lib/types"

/** Renders children only once the browser store has loaded and a profile exists. */
export function RequireProfile({ children }: { children: (profile: Profile) => React.ReactNode }) {
  const hydrated = useHydrated()
  const [profile] = useStore(stores.profile)
  const { t } = useLang()

  if (!hydrated) return null
  if (!profile)
    return (
      <Card className="mx-auto max-w-md">
        <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
          <p className="text-muted-foreground">{t("noProfile")}</p>
          <Link href="/app/profile" className={buttonVariants()}>
            {t("getStarted")}
          </Link>
        </CardContent>
      </Card>
    )
  return <>{children(profile)}</>
}

export function PageHeader({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow?: string
  title: string
  intro?: string
  children?: React.ReactNode
}) {
  return (
    <header className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="mb-2 text-[0.8125rem] font-semibold tracking-[-0.005em] text-primary">{eyebrow}</p>}
        <h1 className="text-display">{title}</h1>
        {intro && <p className="mt-3 max-w-2xl text-[1.0625rem] leading-relaxed tracking-[-0.011em] text-muted-foreground">{intro}</p>}
      </div>
      {children}
    </header>
  )
}
