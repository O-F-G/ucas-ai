"use client"

import Link from "next/link"
import { ArrowRight, Check, HelpCircle } from "lucide-react"
import { PhaseTrack, ProgressRing } from "@/components/visuals"
import { buttonVariants } from "@/components/ui/button"
import { useLang } from "@/lib/i18n"
import { cn } from "@/lib/utils"

export function Hero() {
  const { pick } = useLang()
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto max-w-6xl px-5 pt-16 pb-10 text-center sm:px-8 sm:pt-24">
        <p className="animate-in fade-in-0 slide-in-from-bottom-2 text-[0.9375rem] font-semibold tracking-[-0.01em] text-primary duration-700">
          {pick("For Chinese students applying to Oxford and Cambridge", "为申请牛津、剑桥的中国学生打造")}
        </p>
        <h1 className="animate-in fade-in-0 slide-in-from-bottom-3 mx-auto mt-4 max-w-4xl text-[clamp(2.75rem,1.5rem+5.2vw,5.25rem)] leading-[1.02] font-semibold tracking-[-0.048em] duration-700">
          {pick("Your Oxbridge application,", "你的牛剑申请，")}
          <br />
          <span className="bg-gradient-to-r from-[#0071e3] via-[#6e5ce6] to-[#bf5af2] bg-clip-text text-transparent">
            {pick("thoughtfully planned.", "从容规划。")}
          </span>
        </h1>
        <p className="animate-in fade-in-0 slide-in-from-bottom-3 mx-auto mt-6 max-w-2xl text-[1.1875rem] leading-relaxed tracking-[-0.016em] text-muted-foreground duration-1000">
          {pick(
            "A roadmap to the 15 October deadline, a personal statement planner built on what tutors actually reward, and an AI coach that critiques your thinking without ever writing for you.",
            "从现在到 10 月 15 日截止的路线图、基于导师真正看重标准的个人陈述规划，以及一位只点评你的思考、绝不替你写作的 AI 教练。"
          )}
        </p>
        <div className="animate-in fade-in-0 mt-9 flex flex-col items-center justify-center gap-3 duration-1000 sm:flex-row">
          <Link href="/app" className={buttonVariants({ size: "lg" })}>
            {pick("Start free", "免费开始")} <ArrowRight />
          </Link>
          <a href="#how" className={buttonVariants({ size: "lg", variant: "ghost" })}>
            {pick("See how it works", "了解使用方式")}
          </a>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          {pick("Free during beta · No account needed · Works in mainland China", "公测期间免费 · 无需注册 · 中国大陆可用")}
        </p>
      </div>

      <div className="mx-auto max-w-5xl px-5 pb-24 sm:px-8">
        <div className="animate-in fade-in-0 slide-in-from-bottom-6 duration-1000">
          <ProductWindow />
        </div>
      </div>
    </section>
  )
}

/** A static, illustrative macOS-style window of the product. Not live data. */
function ProductWindow() {
  const { pick } = useLang()
  const tasks = [
    { done: true, en: "Map evidence to the three UCAS questions", zh: "把素材对应到 UCAS 三个问题" },
    { done: true, en: "Timed HAT past paper", zh: "限时完成一套 HAT 真题" },
    { done: false, en: "Prepare to discuss every book for 5 minutes", zh: "为每本书准备 5 分钟讨论" },
  ]
  return (
    <div
      aria-hidden
      className="overflow-hidden rounded-[22px] border hairline bg-[var(--glass-strong)] shadow-[0_40px_100px_-30px_rgb(0_40_100/0.35),0_12px_32px_-12px_rgb(0_0_0/0.18)] backdrop-blur-2xl"
    >
      <div className="flex h-10 items-center gap-2 border-b hairline px-4">
        <span className="size-3 rounded-full bg-[#ff5f57]" />
        <span className="size-3 rounded-full bg-[#febc2e]" />
        <span className="size-3 rounded-full bg-[#28c840]" />
        <span className="mx-auto rounded-md bg-fill px-16 py-0.5 text-[0.7rem] text-muted-foreground max-sm:px-6">oxbridgecoach.app</span>
      </div>
      <div className="grid gap-4 p-4 text-left sm:p-6 md:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl p-5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="flex items-baseline gap-1.5">
                  <span className="text-6xl leading-none font-semibold tracking-[-0.05em] text-primary tabular-nums">22</span>
                  <span className="text-lg font-semibold">{pick("days", "天")}</span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{pick("until your UCAS deadline", "距离 UCAS 截止")}</p>
              </div>
              <div className="text-right">
                <p className="text-[0.7rem] text-muted-foreground">{pick("Current phase", "当前阶段")}</p>
                <p className="font-semibold">{pick("Submit", "提交")}</p>
              </div>
            </div>
            <div className="mt-5">
              <PhaseTrack current="submit" showLabels={false} />
            </div>
          </div>
          <div className="glass-panel rounded-2xl p-5">
            <p className="mb-2 text-sm font-semibold">{pick("This week", "本周任务")}</p>
            <ul className="divide-y divide-border">
              {tasks.map((t) => (
                <li key={t.en} className="flex items-center gap-3 py-2.5 text-[0.8125rem]">
                  <span
                    className={cn(
                      "flex size-[1.15rem] shrink-0 items-center justify-center rounded-full border-[1.5px]",
                      t.done ? "border-primary bg-primary text-white" : "border-foreground/20"
                    )}
                  >
                    {t.done && <Check className="size-3" strokeWidth={3} />}
                  </span>
                  <span className={cn(t.done && "text-muted-foreground line-through decoration-foreground/25")}>{pick(t.en, t.zh)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="space-y-4">
          <div className="glass-panel flex items-center gap-4 rounded-2xl p-5">
            <ProgressRing value={0.82} size={76} stroke={8}>
              <span className="text-sm font-semibold tabular-nums">82%</span>
            </ProgressRing>
            <div>
              <p className="text-sm font-semibold">{pick("Personal statement", "个人陈述")}</p>
              <p className="text-xs text-muted-foreground tabular-nums">3,284 / 4,000</p>
            </div>
          </div>
          <div className="glass-panel space-y-2.5 rounded-2xl p-5 text-[0.8125rem]">
            <span className="inline-flex rounded-full border hairline px-2 py-0.5 text-[0.65rem] text-muted-foreground">
              {pick("Listing", "列书单")}
            </span>
            <p lang="en" className="rounded-lg bg-fill px-2.5 py-1.5 text-muted-foreground">
              “Over the summer I read Carr, Evans, Elton and Jenkins …”
            </p>
            <p>{pick("Naming four historians tells the tutor you've seen the titles, not what you think.", "列出四位史学家，只能说明你见过书名，而不是你的想法。")}</p>
            <p className="flex gap-1.5 text-primary">
              <HelpCircle className="mt-0.5 size-3.5 shrink-0" />
              {pick("Which one would you argue with for ten minutes?", "其中哪一本你能与之辩论十分钟？")}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
