"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { AlertTriangle, ArrowUpRight } from "lucide-react"
import { PageHeader } from "@/components/require-profile"
import { Segmented, SettingsGroup, SettingsRow } from "@/components/settings-group"
import { SimpleSelect } from "@/components/simple-select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useLang } from "@/lib/i18n"
import { stores, useHydrated, useStore } from "@/lib/storage"
import { getCourse, SUBJECTS, UNI_NAMES } from "@/lib/subjects"
import { ucasDeadline } from "@/lib/timeline"
import type { Curriculum, IeltsStatus, Profile, Region, SubjectId, University } from "@/lib/types"

function defaultEntryYear(now = new Date()) {
  const y = now.getFullYear()
  return now.getTime() <= ucasDeadline(y + 1).getTime() ? y + 1 : y + 2
}

function defaultProfile(): Profile {
  return {
    name: "",
    subject: "history",
    university: "oxford",
    entryYear: defaultEntryYear(),
    curriculum: "alevel",
    predictedGrades: "",
    ieltsStatus: "not_started",
    ieltsScore: "",
    region: "mainland_china",
  }
}

function belowTypical(predicted: string, typical: string | undefined, curriculum: Curriculum) {
  if (!predicted.trim() || !typical) return false
  if (curriculum === "alevel") {
    const stars = (s: string) => (s.match(/A\*/g) ?? []).length
    const grades = predicted.match(/A\*|[A-E]/g) ?? []
    return grades.length >= 3 && stars(predicted) < stars(typical.split(/[\s(]/)[0])
  }
  if (curriculum === "ib") {
    const p = Number(predicted.match(/\d{2}/)?.[0])
    const t = Number(typical.match(/\d{2}/)?.[0])
    return Boolean(p && t && p < t)
  }
  return false
}

export default function ProfilePage() {
  const hydrated = useHydrated()
  const [profile] = useStore(stores.profile)
  if (!hydrated) return null
  return <ProfileForm initial={profile ?? defaultProfile()} isNew={!profile} />
}

function ProfileForm({ initial, isNew }: { initial: Profile; isNew: boolean }) {
  const router = useRouter()
  const [, setProfile] = useStore(stores.profile)
  const { t, pick, lang } = useLang()
  const [draft, setDraft] = useState<Profile>(initial)
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setDraft((d) => ({ ...d, [k]: v }))

  const course = getCourse(draft.subject, draft.university)
  const thisYear = new Date().getFullYear()
  const years = Array.from({ length: 5 }, (_, i) => thisYear + i)
  const gradeWarn = belowTypical(draft.predictedGrades, draft.curriculum === "ib" ? course.typicalIb : course.typicalAlevel, draft.curriculum)

  const save = () => {
    if (!course.available) return
    setProfile(draft)
    toast.success(t("profileSaved"))
    if (isNew) router.push("/app/roadmap")
  }

  return (
    <div>
      <PageHeader title={t("profileTitle")} intro={t("profileIntro")} />
      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-7">
          <SettingsGroup title={pick("Application", "申请")}>
            <SettingsRow label={t("university")}>
              <Segmented<University>
                ariaLabel={t("university")}
                value={draft.university}
                onChange={(v) => set("university", v)}
                options={(["oxford", "cambridge"] as University[]).map((u) => ({ value: u, label: UNI_NAMES[u][lang] }))}
              />
            </SettingsRow>
            <SettingsRow label={t("subject")} htmlFor="subject">
              <SimpleSelect<SubjectId>
                id="subject"
                value={draft.subject}
                onChange={(v) => set("subject", v)}
                options={SUBJECTS.map((s) => ({
                  value: s.id,
                  label: `${pick(s.en, s.zh)}${s[draft.university].available ? "" : ` · ${t("notOffered")}`}`,
                  disabled: !s[draft.university].available,
                }))}
              />
            </SettingsRow>
            <SettingsRow label={t("entryYear")} htmlFor="entryYear">
              <SimpleSelect<number>
                id="entryYear"
                value={draft.entryYear}
                onChange={(v) => set("entryYear", v)}
                options={years.map((y) => ({ value: y, label: String(y) }))}
              />
            </SettingsRow>
          </SettingsGroup>

          <SettingsGroup title={pick("Academics", "学业")}>
            <SettingsRow label={t("curriculum")}>
              <Segmented<Curriculum>
                ariaLabel={t("curriculum")}
                value={draft.curriculum}
                onChange={(v) => set("curriculum", v)}
                options={[
                  { value: "alevel", label: "A-level" },
                  { value: "ib", label: "IB" },
                  { value: "ap", label: "AP" },
                ]}
              />
            </SettingsRow>
            <SettingsRow label={t("predictedGrades")} hint={t("predictedGradesHint")} htmlFor="grades">
              <Input id="grades" value={draft.predictedGrades} onChange={(e) => set("predictedGrades", e.target.value)} maxLength={80} />
            </SettingsRow>
          </SettingsGroup>

          <SettingsGroup title={pick("English and location", "英语与地区")}>
            <SettingsRow label={t("ieltsStatus")} htmlFor="ielts">
              <SimpleSelect<IeltsStatus>
                id="ielts"
                value={draft.ieltsStatus}
                onChange={(v) => set("ieltsStatus", v)}
                options={[
                  { value: "not_started", label: pick("Not started", "未开始") },
                  { value: "preparing", label: pick("Preparing", "备考中") },
                  { value: "booked", label: pick("Test booked", "已预约考试") },
                  { value: "done", label: pick("Done", "已完成") },
                ]}
              />
            </SettingsRow>
            {draft.ieltsStatus === "done" && (
              <SettingsRow label={t("ieltsScore")} htmlFor="ieltsScore">
                <Input id="ieltsScore" value={draft.ieltsScore} onChange={(e) => set("ieltsScore", e.target.value)} placeholder="7.5 (7.0)" maxLength={20} />
              </SettingsRow>
            )}
            <SettingsRow label={t("region")} htmlFor="region">
              <SimpleSelect<Region>
                id="region"
                value={draft.region}
                onChange={(v) => set("region", v)}
                options={[
                  { value: "mainland_china", label: pick("Mainland China", "中国大陆") },
                  { value: "hong_kong", label: pick("Hong Kong", "中国香港") },
                  { value: "macau", label: pick("Macau", "中国澳门") },
                  { value: "taiwan", label: pick("Taiwan", "中国台湾") },
                  { value: "singapore", label: pick("Singapore", "新加坡") },
                  { value: "uk", label: pick("UK (boarding school)", "英国（寄宿学校）") },
                  { value: "other", label: pick("Other", "其他") },
                ]}
              />
            </SettingsRow>
          </SettingsGroup>

          <SettingsGroup title={pick("About you", "关于你")}>
            <SettingsRow label={t("name")} htmlFor="name">
              <Input id="name" value={draft.name} onChange={(e) => set("name", e.target.value)} maxLength={60} />
            </SettingsRow>
          </SettingsGroup>

          <div className="flex justify-end">
            <Button onClick={save} disabled={!course.available} size="lg">
              {t("saveProfile")}
            </Button>
          </div>
        </div>

        <aside className="glass-panel h-fit rounded-3xl p-6 lg:sticky lg:top-12">
          <p className="text-[0.8125rem] font-semibold text-primary">{UNI_NAMES[draft.university][lang]}</p>
          <h2 className="text-title mt-1">{pick(course.courseEn, course.courseZh)}</h2>
          {course.available ? (
            <dl className="mt-5 divide-y divide-border text-sm">
              <Info label={t("admissionsTest")}>
                {course.test ? (
                  <>
                    <span className="font-medium">{course.test.name}</span>
                    <span className="block text-muted-foreground">{pick(course.test.whenEn, course.test.whenZh)}</span>
                  </>
                ) : (
                  pick(course.noTestNoteEn ?? "", course.noTestNoteZh ?? "") || t("noTest")
                )}
              </Info>
              <Info label={t("writtenWork")}>{course.writtenWork ? t("required") : t("notRequired")}</Info>
              <Info label={t("typicalOffer")}>
                <span className="block">A-level {course.typicalAlevel}</span>
                <span className="block">IB {course.typicalIb}</span>
              </Info>
            </dl>
          ) : null}
          {gradeWarn && (
            <p className="mt-4 flex gap-2 rounded-2xl bg-warning/10 p-3 text-xs leading-relaxed">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" />
              {t("gradeWarning")}
            </p>
          )}
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{t("verifyNote")}</p>
          <a href={course.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-0.5 text-sm text-primary hover:underline">
            {t("officialPage")} <ArrowUpRight className="size-3.5" />
          </a>
        </aside>
      </div>
    </div>
  )
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="py-3 first:pt-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  )
}
