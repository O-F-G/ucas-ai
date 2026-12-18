"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, ArrowUpRight, Compass, MessagesSquare, Sparkles, UserRound } from "lucide-react"
import { ResourceCard } from "@/components/discovery/resource-card"
import { Button } from "@/components/ui/button"
import { coachHref, startSession } from "@/lib/coach/sessions"
import { recommend } from "@/lib/discovery/recommend"
import type { CoachMode } from "@/lib/types"
import { Eyebrow, PhaseTrack, ProgressRing } from "@/components/visuals"
import { WeeklyChecklist } from "@/components/weekly-checklist"
import { buttonVariants } from "@/components/ui/button"
import { formatDate } from "@/lib/format"
import { CHAR_LIMIT } from "@/lib/guide"
import { useLang } from "@/lib/i18n"
import { stores, useHydrated, useStore } from "@/lib/storage"
import { getCourse, UNI_NAMES } from "@/lib/subjects"
import { currentPhase, daysUntil, keyDates, PHASES, phaseIndex, ucasDeadline } from "@/lib/timeline"
import type { Profile } from "@/lib/types"
import { cn } from "@/lib/utils"

export default function HomePage() {
  const hydrated = useHydrated()
  const [profile] = useStore(stores.profile)
  if (!hydrated) return null
  return profile ? <Dashboard profile={profile} /> : <Welcome />
}

/** First run inside the app: three steps, one button. */
function Welcome() {
  const { t, pick } = useLang()
  const steps = [
    { icon: UserRound, en: "Tell us your subject, university and entry year.", zh: "填写专业、目标大学和入学年份。" },
    { icon: Sparkles, en: "Discover what genuinely interests you, and get reading that fits.", zh: "发现你真正的兴趣，获得合适的阅读推荐。" },
    { icon: Compass, en: "Work with your coach week by week, then draft your statement.", zh: "与教练逐周推进，然后撰写文书。" },
  ]
  return (
    <div className="mx-auto max-w-xl pt-6 sm:pt-12">
      <p className="text-[0.8125rem] font-semibold text-primary">{pick("Welcome", "欢迎")}</p>
      <h1 className="text-display mt-1">{t("welcomeTitle")}</h1>
      <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted-foreground">{t("welcomeBody")}</p>
      <ol className="glass-panel mt-8 divide-y divide-border rounded-3xl">
        {steps.map(({ icon: Icon, en, zh }, i) => (
          <li key={en} className="flex items-center gap-4 px-5 py-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-accent text-primary">
              <Icon className="size-5" />
            </span>
            <span className="text-[0.9375rem] tracking-[-0.01em]">
              <span className="mr-1.5 text-muted-foreground tabular-nums">{i + 1}.</span>
              {pick(en, zh)}
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-8 flex flex-col items-start gap-3">
        <Link href="/app/profile" className={buttonVariants({ size: "lg" })}>
          {t("getStarted")} <ArrowRight />
        </Link>
        <p className="text-xs text-muted-foreground">{t("englishNote")}</p>
      </div>
    </div>
  )
}

function useGreeting() {
  const { t } = useLang()
  const h = new Date().getHours()
  return h < 12 ? t("goodMorning") : h < 18 ? t("goodAfternoon") : t("goodEvening")
}

function Dashboard({ profile }: { profile: Profile }) {
  const { t, lang, pick } = useLang()
  const greeting = useGreeting()
  const [statement] = useStore(stores.statement)
  const [evidence] = useStore(stores.evidence)
  const now = new Date()
  const days = daysUntil(ucasDeadline(profile.entryYear), now)
  const phaseId = currentPhase(profile.entryYear, now)
  const phase = PHASES[phaseIndex(phaseId)]
  const course = getCourse(profile.subject, profile.university)
  const upcoming = keyDates(profile)
    .filter((d) => d.date.getTime() >= now.getTime())
    .slice(0, 3)
  const chars = statement[1].length + statement[2].length + statement[3].length

  return (
    <div className="space-y-6">
      <header className="mb-8">
        <Eyebrow>{formatDate(now, lang, { weekday: "long", day: "numeric", month: "long" })}</Eyebrow>
        <h1 className="text-display mt-1">
          {greeting}
          {profile.name ? (lang === "zh" ? `，${profile.name}` : `, ${profile.name}`) : ""}
        </h1>
        <p className="mt-2 text-[1.0625rem] tracking-[-0.011em] text-muted-foreground">
          {UNI_NAMES[profile.university][lang]} · {pick(course.courseEn, course.courseZh)} · {profile.entryYear}
        </p>
      </header>

      {/* Hero: countdown + phase */}
      <section className="glass-panel rounded-[28px] p-6 sm:p-8">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            {days >= 0 ? (
              <>
                <p className="flex items-baseline gap-2">
                  <span className="bg-gradient-to-b from-[#2b8cff] to-[#0058c7] bg-clip-text text-[clamp(4rem,3rem+5vw,6.5rem)] leading-none font-semibold tracking-[-0.05em] text-transparent tabular-nums dark:from-[#5eb0ff] dark:to-[#0a84ff]">
                    {days}
                  </span>
                  <span className="text-2xl font-semibold tracking-[-0.02em]">{t("days")}</span>
                </p>
                <p className="mt-1 text-muted-foreground">{t("untilDeadline")}</p>
              </>
            ) : (
              <p className="text-title">{t("deadlinePassed")}</p>
            )}
          </div>
          <div className="sm:text-right">
            <Eyebrow>
              {t("currentPhase")} · {phaseIndex(phaseId) + 1} {t("ofPhases")}
            </Eyebrow>
            <p className="text-title mt-0.5">{pick(phase.en, phase.zh)}</p>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">{pick(phase.descEn, phase.descZh)}</p>
          </div>
        </div>
        <div className="mt-8">
          <PhaseTrack current={phaseId} />
        </div>
      </section>

      <CoachPanel profile={profile} />

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <section className="glass-panel h-fit rounded-3xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-title">{t("thisWeek")}</h2>
            <Link href="/app/roadmap" className="flex items-center gap-0.5 text-sm text-primary hover:underline">
              {t("openRoadmap")} <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
          <WeeklyChecklist profile={profile} />
        </section>

        <div className="space-y-6">
          <Link href="/app/statement" className="glass-panel lift flex items-center gap-5 rounded-3xl p-6">
            <ProgressRing value={chars / CHAR_LIMIT} tone={chars > CHAR_LIMIT ? "destructive" : "primary"} size={96} stroke={10}>
              <span className="text-lg font-semibold tracking-[-0.02em] tabular-nums">{Math.round((chars / CHAR_LIMIT) * 100)}%</span>
            </ProgressRing>
            <div className="min-w-0">
              <h2 className="text-title">{t("statementProgress")}</h2>
              <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                {chars.toLocaleString()} / {CHAR_LIMIT.toLocaleString()} {t("characters")}
              </p>
              <p className="text-sm text-muted-foreground">
                {evidence.length} {t("evidenceCount")}
              </p>
            </div>
          </Link>

          <section className="glass-panel rounded-3xl p-6">
            <h2 className="text-title mb-4">{t("keyDates")}</h2>
            <ol className="space-y-3.5">
              {upcoming.map((d, i) => (
                <li key={d.id} className="flex gap-4">
                  <div
                    className={cn(
                      "flex w-12 shrink-0 flex-col items-center rounded-xl py-1.5 leading-none",
                      i === 0 ? "bg-primary text-primary-foreground" : "bg-fill"
                    )}
                  >
                    <span className="text-[0.6rem] font-semibold uppercase opacity-80">{formatDate(d.date, lang, { month: "short" })}</span>
                    <span className="mt-0.5 text-lg font-semibold tabular-nums">{d.date.getDate()}</span>
                  </div>
                  <div className="min-w-0 pt-0.5">
                    <p className="text-sm leading-snug font-medium">{pick(d.en, d.zh)}</p>
                    {d.approx && <p className="text-xs text-muted-foreground">{t("approx")}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  )
}

/** The coach's side of the dashboard: what's due, whether to check in, and what to read next. */
function CoachPanel({ profile }: { profile: Profile }) {
  const { pick, lang } = useLang()
  const router = useRouter()
  const [model] = useStore(stores.model)
  const [library] = useStore(stores.library)
  const open = model.commitments.filter((c) => c.status === "open").sort((a, b) => a.due.localeCompare(b.due))
  const today = new Date().toISOString().slice(0, 10)
  const noSparks = Object.keys(model.sparks).length === 0
  const checkInDue = open.length > 0 && (!model.lastCheckIn || new Date().getTime() - model.lastCheckIn > 6 * 86_400_000)
  const thread = model.threads.find((t) => t.status === "active")
  const next = recommend(model, library, profile, { thread, limit: 1 })[0]
  const go = (mode: CoachMode, focus?: string) => router.push(coachHref(startSession(mode, lang, focus)))

  if (noSparks && !model.threads.length) {
    return (
      <Link href="/app/discover" className="glass-panel lift flex flex-col gap-4 rounded-[28px] p-6 sm:flex-row sm:items-center sm:p-8">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-[#2b8cff] to-[#6e5ce6] text-white shadow-[0_4px_14px_rgb(0_113_227/0.35)]">
          <Sparkles className="size-6" />
        </span>
        <span className="flex-1">
          <span className="block text-title">{pick("Start by discovering what you care about", "从发现你真正在乎的开始")}</span>
          <span className="mt-1 block text-muted-foreground">
            {pick(
              "Ten quick questions. Your coach uses your reactions to suggest a line of inquiry and the right first books.",
              "十个快速问题。教练会根据你的回应，建议一条探索主线和合适的入门读物。"
            )}
          </span>
        </span>
        <ArrowRight className="size-5 text-primary" />
      </Link>
    )
  }

  return (
    <section className="glass-panel grid gap-6 rounded-[28px] p-6 sm:p-8 lg:grid-cols-[1.2fr_1fr]">
      <div>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-title">{pick("Your coach", "你的教练")}</h2>
          <Button size="sm" variant={checkInDue ? "default" : "secondary"} onClick={() => go(checkInDue ? "checkin" : thread ? "discover" : "open", checkInDue ? undefined : thread?.id)}>
            <MessagesSquare />
            {checkInDue ? pick("Weekly check-in", "每周复盘") : thread ? pick("Continue your thread", "继续探索主线") : pick("Talk to your coach", "和教练聊聊")}
          </Button>
        </div>
        {thread && (
          <div className="mb-4">
            <p className="text-[0.8125rem] font-semibold text-primary">{pick("Current thread", "当前主线")}</p>
            <p className="mt-0.5 font-semibold tracking-[-0.015em]">{thread.title}</p>
            <p className="text-sm text-muted-foreground">“{thread.question}”</p>
          </div>
        )}
        {open.length > 0 ? (
          <ul className="divide-y divide-border">
            {open.slice(0, 3).map((c) => (
              <li key={c.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                <span className="leading-snug">{c.text}</span>
                <span className={cn("shrink-0 text-xs tabular-nums", c.due < today ? "text-destructive" : "text-muted-foreground")}>{c.due.slice(5)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{pick("No commitments yet. Agree one with your coach at the end of a session.", "还没有承诺。在一次会话结束时和教练约定一项吧。")}</p>
        )}
      </div>
      {next && (
        <div>
          <p className="mb-2 flex items-center gap-1 text-[0.8125rem] font-semibold text-muted-foreground">
            {pick("Up next", "下一步")} <ArrowRight className="size-3.5" />
          </p>
          <ResourceCard resource={next.resource} reason={next.reason} compact />
        </div>
      )}
    </section>
  )
}
