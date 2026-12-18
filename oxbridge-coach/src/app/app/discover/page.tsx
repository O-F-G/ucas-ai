"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { toast } from "sonner"
import { ArrowRight, Flame, Meh, MessagesSquare, RotateCcw, Sparkles, ThumbsUp, Zap } from "lucide-react"
import { CoachNotes } from "@/components/coach/coach-notes"
import { ResourceCard } from "@/components/discovery/resource-card"
import { PageHeader, RequireProfile } from "@/components/require-profile"
import { Segmented } from "@/components/settings-group"
import { Button } from "@/components/ui/button"
import { coachHref, startSession } from "@/lib/coach/sessions"
import { interestProfile, recommend, suggestThreads } from "@/lib/discovery/recommend"
import { sparkDeck } from "@/lib/discovery/sparks"
import { useLang } from "@/lib/i18n"
import { stores, useStore } from "@/lib/storage"
import type { Profile, SparkReaction, StudentModel } from "@/lib/types"
import { cn, uid } from "@/lib/utils"

export default function DiscoverPage() {
  return <RequireProfile>{(profile) => <Discover profile={profile} />}</RequireProfile>
}

function Discover({ profile }: { profile: Profile }) {
  const { pick } = useLang()
  const [model] = useStore(stores.model)
  const deck = sparkDeck(profile.subject)
  const answered = deck.filter((s) => model.sparks[s.id]).length
  const done = answered >= deck.length

  return (
    <div className="space-y-12">
      <PageHeader
        eyebrow={pick("Discover", "发现")}
        title={pick("What do you actually care about?", "你真正在乎什么？")}
        intro={pick(
          "Great statements come from genuine curiosity, not impressive reading lists. React honestly to these questions; disagreeing is as useful as loving one.",
          "好的文书源于真正的好奇心，而不是漂亮的书单。诚实地回应这些问题：不同意和喜欢同样有价值。"
        )}
      />

      {!done ? <SparkDeck profile={profile} /> : <DeckDone profile={profile} count={deck.length} />}

      {answered >= 3 && <InterestMap profile={profile} model={model} />}
      <Threads profile={profile} />
      <HowYouLearn />

      <section>
        <h2 className="text-title mb-1">{pick("What your coach knows about you", "教练对你的了解")}</h2>
        <p className="mb-5 text-sm text-muted-foreground">
          {pick("Built from your reactions and conversations. Edit or delete anything.", "来自你的回应和对话。你可以编辑或删除任何内容。")}
        </p>
        <div className="glass-panel rounded-3xl p-6">
          <CoachNotes />
        </div>
      </section>
    </div>
  )
}

const REACTIONS: { id: SparkReaction; en: string; zh: string; icon: typeof Flame; key: string; tone: string }[] = [
  { id: "hooked", en: "Hooked", zh: "很着迷", icon: Flame, key: "1", tone: "bg-primary text-primary-foreground hover:brightness-110" },
  { id: "interesting", en: "Interesting", zh: "有意思", icon: ThumbsUp, key: "2", tone: "bg-fill hover:bg-fill/70" },
  { id: "disagree", en: "I disagree", zh: "我不同意", icon: Zap, key: "3", tone: "bg-fill hover:bg-fill/70" },
  { id: "meh", en: "Not for me", zh: "不感兴趣", icon: Meh, key: "4", tone: "bg-fill hover:bg-fill/70 text-muted-foreground" },
]

function SparkDeck({ profile }: { profile: Profile }) {
  const { pick } = useLang()
  const [model, setModel] = useStore(stores.model)
  const deck = sparkDeck(profile.subject)
  const remaining = deck.filter((s) => !model.sparks[s.id])
  const spark = remaining[0]
  const index = deck.length - remaining.length

  useEffect(() => {
    if (!spark) return
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input, textarea")) return
      const r = REACTIONS.find((x) => x.key === e.key)
      if (r) setModel((m) => ({ ...m, sparks: { ...m.sparks, [spark.id]: r.id } }))
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [spark, setModel])

  if (!spark) return null
  const wide = spark.subject !== profile.subject

  return (
    <section className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {index + 1} / {deck.length}
        </span>
        {wide && <span className="rounded-full bg-accent px-2 py-0.5 text-accent-foreground">{pick("From a neighbouring subject", "来自相邻学科")}</span>}
      </div>
      <div className="mb-4 h-1 overflow-hidden rounded-full bg-fill">
        <div className="h-full rounded-full bg-primary transition-all duration-500 ease-out" style={{ width: `${(index / deck.length) * 100}%` }} />
      </div>
      <div key={spark.id} className="glass-panel animate-in fade-in-0 slide-in-from-right-4 rounded-[32px] px-7 py-12 text-center duration-300 sm:px-12 sm:py-16">
        <Sparkles className="mx-auto size-6 text-primary" />
        <p className="mt-6 text-[clamp(1.35rem,1rem+1.4vw,2rem)] leading-snug font-semibold tracking-[-0.025em]">{pick(spark.en, spark.zh)}</p>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {REACTIONS.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setModel((m) => ({ ...m, sparks: { ...m.sparks, [spark.id]: r.id } }))}
            className={cn("press flex h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-sm font-medium", r.tone)}
          >
            <span className="flex items-center gap-1.5">
              <r.icon className="size-4" /> {pick(r.en, r.zh)}
            </span>
            <span className="hidden text-[0.65rem] opacity-60 sm:block">{r.key}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

function DeckDone({ profile, count }: { profile: Profile; count: number }) {
  const { pick, lang } = useLang()
  const router = useRouter()
  const [, setModel] = useStore(stores.model)
  const deckIds = new Set(sparkDeck(profile.subject).map((s) => s.id))
  return (
    <section className="glass-panel flex flex-col items-start gap-4 rounded-[28px] p-7 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-semibold tracking-[-0.015em]">{pick(`You've reacted to all ${count} sparks.`, `你已回应全部 ${count} 个问题。`)}</p>
        <p className="text-sm text-muted-foreground">
          {pick("Now talk it through with your coach to turn your reactions into a thread.", "现在和教练聊一聊，把你的回应变成一条探索主线。")}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="ghost" onClick={() => setModel((m) => ({ ...m, sparks: Object.fromEntries(Object.entries(m.sparks).filter(([id]) => !deckIds.has(id))) }))}>
          <RotateCcw /> {pick("Redo", "重做")}
        </Button>
        <Button onClick={() => router.push(coachHref(startSession("discover", lang)))}>
          <MessagesSquare /> {pick("Talk it through", "和教练聊聊")}
        </Button>
      </div>
    </section>
  )
}

function InterestMap({ profile, model }: { profile: Profile; model: StudentModel }) {
  const { pick, lang } = useLang()
  const router = useRouter()
  const [, setModel] = useStore(stores.model)
  const tags = interestProfile(model, profile.subject)
  const suggestions = suggestThreads(model, profile.subject)
  const max = Math.max(...tags.map((t) => t.weight), 1)

  const adopt = (s: (typeof suggestions)[number]) => {
    setModel((m) => ({
      ...m,
      threads: [
        ...m.threads,
        { id: uid(), title: pick(s.title.en, s.title.zh), question: pick(s.question.en, s.question.zh), why: "", tags: [s.tag], status: "active", createdAt: Date.now() },
      ],
    }))
    toast.success(pick("Thread started", "已开始这条探索主线"))
  }

  return (
    <section className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
      <div>
        <h2 className="text-title mb-4">{pick("Your interest map", "你的兴趣图谱")}</h2>
        <div className="glass-panel space-y-3 rounded-3xl p-6">
          {tags.map((t) => (
            <div key={t.id} className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="font-medium">{pick(t.en, t.zh)}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-fill">
                <div className="h-full rounded-full bg-gradient-to-r from-[#0071e3] to-[#6e5ce6] transition-all duration-700 ease-out" style={{ width: `${(t.weight / max) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div>
        <h2 className="text-title mb-4">{pick("Threads worth pulling", "值得深挖的线索")}</h2>
        {suggestions.length === 0 ? (
          <p className="glass-panel rounded-3xl p-6 text-sm text-muted-foreground">
            {pick("React to a few more sparks, or talk to your coach, to find your next thread.", "再回应几个问题，或和教练聊聊，找到你的下一条主线。")}
          </p>
        ) : (
          <div className="space-y-3">
            {suggestions.map((s) => (
              <div key={s.tag} className="glass-panel rounded-3xl p-5">
                <p className="font-semibold tracking-[-0.015em]">{pick(s.title.en, s.title.zh)}</p>
                <p className="mt-1 text-[0.9375rem] leading-relaxed text-muted-foreground">“{pick(s.question.en, s.question.zh)}”</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => adopt(s)}>
                    {pick("Start this thread", "开始这条主线")}
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => router.push(coachHref(startSession("discover", lang)))}>
                    <MessagesSquare /> {pick("Talk it through", "和教练聊聊")}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

function Threads({ profile }: { profile: Profile }) {
  const { pick, lang } = useLang()
  const router = useRouter()
  const [model] = useStore(stores.model)
  const [library] = useStore(stores.library)
  const active = model.threads.filter((t) => t.status === "active")
  if (!active.length) return null
  const used = new Set<string>()

  return (
    <section>
      <h2 className="text-title mb-1">{pick("Your threads", "你的探索主线")}</h2>
      <p className="mb-5 text-sm text-muted-foreground">{pick("Each thread has one next step. Do that, then come back.", "每条主线都有一个下一步。完成它，再回来。")}</p>
      <div className="space-y-5">
        {active.map((t) => {
          const next = recommend(model, library, profile, { thread: t, limit: 3, exclude: used }).find((r) => !used.has(r.resource.id))
          if (next) used.add(next.resource.id)
          return (
            <div key={t.id} className="glass-panel grid gap-5 rounded-[28px] p-6 md:grid-cols-[1fr_1.1fr]">
              <div className="flex flex-col">
                <p className="text-[0.8125rem] font-semibold text-primary">{pick("Thread", "主线")}</p>
                <h3 className="mt-1 text-xl font-semibold tracking-[-0.02em]">{t.title}</h3>
                <p className="mt-2 text-[1.0625rem] leading-relaxed">“{t.question}”</p>
                {t.why && <p className="mt-2 text-sm text-muted-foreground">{t.why}</p>}
                <div className="mt-auto flex gap-2 pt-4">
                  <Button size="sm" variant="secondary" onClick={() => router.push(coachHref(startSession("discover", lang, t.id)))}>
                    <MessagesSquare /> {pick("Explore with coach", "和教练探索")}
                  </Button>
                </div>
              </div>
              {next ? (
                <div>
                  <p className="mb-2 flex items-center gap-1 text-[0.8125rem] font-semibold text-muted-foreground">
                    {pick("Next step", "下一步")} <ArrowRight className="size-3.5" />
                  </p>
                  <ResourceCard resource={next.resource} compact />
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">{pick("You've covered the library for this thread. Ask your coach where to go next.", "这条主线的推荐资源你都已看过。问问教练下一步去哪。")}</p>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}

function HowYouLearn() {
  const { pick } = useLang()
  const [model, setModel] = useStore(stores.model)
  const options: { id: StudentModel["prefers"][number]; en: string; zh: string }[] = [
    { id: "reading", en: "Reading", zh: "阅读" },
    { id: "problems", en: "Solving problems", zh: "解题" },
    { id: "watching", en: "Lectures and video", zh: "讲座与视频" },
    { id: "building", en: "Making things", zh: "动手制作" },
    { id: "writing", en: "Writing", zh: "写作" },
  ]
  const toggle = (id: StudentModel["prefers"][number]) =>
    setModel((m) => ({ ...m, prefers: m.prefers.includes(id) ? m.prefers.filter((p) => p !== id) : [...m.prefers, id] }))

  return (
    <section>
      <h2 className="text-title mb-1">{pick("How you like to learn", "你喜欢的学习方式")}</h2>
      <p className="mb-5 text-sm text-muted-foreground">{pick("This shapes what your coach recommends and how much it asks of you each week.", "这会影响教练的推荐，以及每周对你的要求。")}</p>
      <div className="glass-panel flex flex-col gap-5 rounded-3xl p-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          {options.map((o) => {
            const on = model.prefers.includes(o.id)
            return (
              <button
                key={o.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(o.id)}
                className={cn("press h-9 rounded-full px-4 text-sm font-medium", on ? "bg-primary text-primary-foreground" : "bg-fill text-foreground/80 hover:bg-fill/70")}
              >
                {pick(o.en, o.zh)}
              </button>
            )
          })}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm whitespace-nowrap text-muted-foreground">{pick("Hours a week", "每周小时")}</span>
          <Segmented<string>
            ariaLabel={pick("Hours a week", "每周小时")}
            value={String(model.weeklyHours)}
            onChange={(v) => setModel((m) => ({ ...m, weeklyHours: Number(v) }))}
            options={["2", "4", "6", "10"].map((h) => ({ value: h, label: h === "10" ? "10+" : h }))}
            className="w-52"
          />
        </div>
      </div>
    </section>
  )
}
