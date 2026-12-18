"use client"

import { PageHeader, RequireProfile } from "@/components/require-profile"
import { Eyebrow, PhaseTrack } from "@/components/visuals"
import { WeeklyChecklist } from "@/components/weekly-checklist"
import { Badge } from "@/components/ui/badge"
import { formatDate, formatDeadline } from "@/lib/format"
import { useLang } from "@/lib/i18n"
import { getCourse, UNI_NAMES } from "@/lib/subjects"
import { currentPhase, daysUntil, keyDates, PHASES, phaseIndex, ucasDeadline, weekKey } from "@/lib/timeline"
import type { Profile } from "@/lib/types"
import { cn } from "@/lib/utils"

export default function RoadmapPage() {
  return <RequireProfile>{(profile) => <Roadmap profile={profile} />}</RequireProfile>
}

function Roadmap({ profile }: { profile: Profile }) {
  const { t, lang, pick } = useLang()
  const now = new Date()
  const deadline = ucasDeadline(profile.entryYear)
  const days = daysUntil(deadline, now)
  const phaseId = currentPhase(profile.entryYear, now)
  const idx = phaseIndex(phaseId)
  const dates = keyDates(profile)
  const nextId = dates.find((d) => d.date.getTime() >= now.getTime())?.id
  const course = getCourse(profile.subject, profile.university)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${UNI_NAMES[profile.university][lang]} · ${pick(course.courseEn, course.courseZh)} · ${profile.entryYear}`}
        title={t("roadmapTitle")}
      />

      <section className="glass-panel rounded-[28px] p-6 sm:p-8">
        <div className="grid gap-8 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-12">
          <div>
            {days >= 0 ? (
              <p className="flex items-baseline gap-2">
                <span className="text-[4.5rem] leading-none font-semibold tracking-[-0.05em] text-primary tabular-nums">{days}</span>
                <span className="text-xl font-semibold tracking-[-0.02em]">{t("days")}</span>
              </p>
            ) : (
              <p className="text-title">{t("deadlinePassed")}</p>
            )}
            <p className="mt-2 text-sm font-medium">{formatDeadline(deadline, lang)}</p>
            <p className="text-xs text-muted-foreground">{t("deadlineTime")}</p>
          </div>
          <div className="sm:border-l sm:hairline sm:pl-12">
            <Eyebrow>
              {t("currentPhase")} · {idx + 1} {t("ofPhases")}
            </Eyebrow>
            <p className="text-title mt-0.5">{pick(PHASES[idx].en, PHASES[idx].zh)}</p>
            <p className="mt-1.5 max-w-md text-[0.9375rem] leading-relaxed text-muted-foreground">{pick(PHASES[idx].descEn, PHASES[idx].descZh)}</p>
          </div>
        </div>
        <div className="mt-10">
          <PhaseTrack current={phaseId} />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="glass-panel rounded-3xl p-6">
          <h2 className="text-title">{t("weeklyChecklist")}</h2>
          <Eyebrow className="mb-4">
            {t("weekOf")} {formatDate(new Date(`${weekKey(now)}T00:00:00`), lang, { day: "numeric", month: "long" })}
          </Eyebrow>
          <WeeklyChecklist profile={profile} />
        </section>

        <section className="glass-panel rounded-3xl p-6">
          <h2 className="text-title">{t("keyDates")}</h2>
          <Eyebrow className="mb-5">{t("verifyNote")}</Eyebrow>
          <ol className="space-y-1">
            {dates.map((d) => {
              const past = d.date.getTime() < now.getTime()
              const isNext = d.id === nextId
              const isDeadline = d.id === "ucas-deadline"
              return (
                <li
                  key={d.id}
                  className={cn("flex gap-4 rounded-2xl p-2 transition-colors", past && "opacity-45", isNext && "bg-accent/60")}
                >
                  <div
                    className={cn(
                      "flex w-12 shrink-0 flex-col items-center rounded-xl py-1.5 leading-none",
                      isDeadline ? "bg-destructive text-white" : isNext ? "bg-primary text-primary-foreground" : "bg-fill"
                    )}
                  >
                    <span className="text-[0.6rem] font-semibold uppercase opacity-80">{formatDate(d.date, lang, { month: "short" })}</span>
                    <span className="mt-0.5 text-lg font-semibold tabular-nums">{d.date.getDate()}</span>
                  </div>
                  <div className="min-w-0 pt-0.5">
                    <p className={cn("text-sm leading-snug", isDeadline ? "font-semibold" : "font-medium")}>
                      {pick(d.en, d.zh)}
                      {isNext && <Badge className="ml-2 align-middle">{t("nextKeyDate")}</Badge>}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {d.approx && `${t("approx")} `}
                      {formatDate(d.date, lang, { year: "numeric", month: "long", day: "numeric" })}
                      {d.noteEn && ` · ${pick(d.noteEn, d.noteZh ?? d.noteEn)}`}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        </section>
      </div>
    </div>
  )
}
