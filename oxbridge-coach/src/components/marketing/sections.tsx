"use client"

import Link from "next/link"
import { useState } from "react"
import { toast } from "sonner"
import {
  ArrowRight,
  BookOpenText,
  Check,
  ChevronDown,
  Compass,
  Globe2,
  Languages,
  Loader2,
  LockKeyhole,
  MessagesSquare,
  ShieldCheck,
  X,
} from "lucide-react"
import { Reveal } from "@/components/marketing/reveal"
import { Segmented } from "@/components/settings-group"
import { buttonVariants, Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { plans, site } from "@/config/site"
import { useLang } from "@/lib/i18n"
import { SUBJECTS } from "@/lib/subjects"
import { cn } from "@/lib/utils"

function SectionHeading({ eyebrow, title, body, center = true }: { eyebrow: string; title: string; body?: string; center?: boolean }) {
  return (
    <Reveal className={cn("mb-12 max-w-3xl", center && "mx-auto text-center")}>
      <p className="text-[0.9375rem] font-semibold text-primary">{eyebrow}</p>
      <h2 className="mt-2 text-[clamp(2rem,1.3rem+2.8vw,3.25rem)] leading-[1.05] font-semibold tracking-[-0.04em]">{title}</h2>
      {body && <p className="mt-4 text-lg leading-relaxed tracking-[-0.014em] text-muted-foreground">{body}</p>}
    </Reveal>
  )
}

/* ---------- What tutors reward ---------- */

export function Principles() {
  const { pick } = useLang()
  const reward = [
    { en: "Critical engagement with two or three books you've really read", zh: "对两三本真正读过的书进行批判性思考" },
    { en: "Saying which argument persuaded you, and why", zh: "说明哪个论点说服了你，以及原因" },
    { en: "Clear, plain, precise English", zh: "清晰、朴实、准确的英语" },
    { en: "Reflection on how your thinking changed", zh: "反思你的想法如何改变" },
  ]
  const penalise = [
    { en: "Reading lists dressed up as a statement", zh: "把书单包装成文书" },
    { en: "Florid vocabulary chosen to sound clever", zh: "为显得聪明而堆砌的华丽辞藻" },
    { en: "Long quotations in place of your own ideas", zh: "用长引用代替自己的观点" },
    { en: "Childhood anecdotes with no reflection", zh: "没有反思的童年故事" },
  ]
  return (
    <section className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
      <SectionHeading
        eyebrow={pick("Built on real statement guidance", "基于真实的文书指导")}
        title={pick("Tutors read statements looking for reasons to say no.", "导师读文书时，是在找拒绝你的理由。")}
        body={pick(
          "Every piece of feedback in Oxbridge Coach is anchored in what admissions tutors reward and what they penalise. Not generic writing tips.",
          "Oxbridge Coach 的每一条反馈都基于导师真正看重和反感的内容，而不是泛泛的写作技巧。"
        )}
      />
      <div className="grid gap-5 md:grid-cols-2">
        <Reveal>
          <div className="glass-panel h-full rounded-3xl p-7">
            <p className="mb-5 text-sm font-semibold text-success">{pick("Rewarded", "加分")}</p>
            <ul className="space-y-4">
              {reward.map((r) => (
                <li key={r.en} className="flex gap-3 text-[1.0625rem] tracking-[-0.012em]">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-success/12 text-success">
                    <Check className="size-3.5" strokeWidth={3} />
                  </span>
                  {pick(r.en, r.zh)}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
        <Reveal delay={120}>
          <div className="glass-panel h-full rounded-3xl p-7">
            <p className="mb-5 text-sm font-semibold text-destructive">{pick("Penalised", "扣分")}</p>
            <ul className="space-y-4">
              {penalise.map((r) => (
                <li key={r.en} className="flex gap-3 text-[1.0625rem] tracking-[-0.012em]">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                    <X className="size-3.5" strokeWidth={3} />
                  </span>
                  {pick(r.en, r.zh)}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

/* ---------- Features ---------- */

export function Features() {
  const { pick } = useLang()
  const items = [
    {
      icon: Compass,
      title: pick("A roadmap that knows the date", "一份知道今天是几号的路线图"),
      body: pick(
        "Counts down to 15 October at 18:00 UK time, shows which of seven phases you're in, and gives you five focused tasks every week, including your admissions test and written work.",
        "倒数至英国时间 10 月 15 日 18:00，显示你处于七个阶段中的哪一个，每周给出五项重点任务，涵盖入学笔试和写作样本。"
      ),
      visual: <RoadmapVisual />,
    },
    {
      icon: BookOpenText,
      title: pick("A statement planner, not a template", "文书规划工具，而不是模板"),
      body: pick(
        "Write the three UCAS answers against the 4,000-character limit. Keep an evidence bank of books, projects and experiences, each with your own critical response, mapped to a question.",
        "在 4,000 字符限制内撰写 UCAS 三个问题的回答。建立素材库，记录书籍、项目和经历，并写下你自己的批判性回应，对应到具体问题。"
      ),
      visual: <PlannerVisual />,
    },
    {
      icon: ShieldCheck,
      title: pick("Critique, never ghostwriting", "只点评，绝不代写"),
      body: pick(
        "Feedback quotes your own words, explains why a tutor would push back, and asks you a question. It never gives you replacement sentences, because you'll be interviewed on every line.",
        "反馈会引用你的原话，解释导师为什么会质疑，并向你提出一个问题。它绝不提供替换句子，因为面试会问到你写的每一句话。"
      ),
      visual: <CritiqueVisual />,
    },
    {
      icon: MessagesSquare,
      title: pick("A coach that knows where you are", "了解你进度的教练"),
      body: pick(
        "Ask about reading, your admissions test, interviews or this week's priorities. The coach knows your subject, university, phase and evidence bank.",
        "可以问阅读、入学笔试、面试或本周重点。教练了解你的专业、学校、阶段和素材库。"
      ),
      visual: <CoachVisual />,
    },
  ]
  return (
    <section id="features" className="scroll-mt-16 py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow={pick("Features", "功能")}
          title={pick("Everything between now and your offer.", "从现在到拿到录取的每一步。")}
        />
        <div className="space-y-6">
          {items.map((it, i) => (
            <Reveal key={it.title}>
              <div className="glass-panel grid items-center gap-8 overflow-hidden rounded-[28px] p-7 sm:p-10 md:grid-cols-2">
                <div className={cn(i % 2 === 1 && "md:order-2")}>
                  <span className="flex size-11 items-center justify-center rounded-2xl bg-accent text-primary">
                    <it.icon className="size-5" />
                  </span>
                  <h3 className="mt-5 text-[1.75rem] leading-tight font-semibold tracking-[-0.03em]">{it.title}</h3>
                  <p className="mt-3 text-[1.0625rem] leading-relaxed tracking-[-0.012em] text-muted-foreground">{it.body}</p>
                </div>
                <div aria-hidden className={cn(i % 2 === 1 && "md:order-1")}>
                  {it.visual}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

function RoadmapVisual() {
  const { pick } = useLang()
  const dates = [
    { m: pick("Sept", "9月"), d: 26, label: pick("Register for your admissions test", "报名入学笔试") },
    { m: pick("Oct", "10月"), d: 15, label: pick("UCAS deadline, 18:00 UK time", "UCAS 截止，英国时间 18:00"), deadline: true },
    { m: pick("Nov", "11月"), d: 10, label: pick("Submit written work", "提交写作样本") },
    { m: pick("Dec", "12月"), d: 8, label: pick("Interviews", "面试") },
  ]
  return (
    <div className="space-y-2 rounded-3xl bg-fill/60 p-4">
      {dates.map((x, i) => (
        <div key={i} className="flex items-center gap-4 rounded-2xl bg-card/80 p-2.5 shadow-[inset_0_0_0_1px_var(--border)]">
          <div
            className={cn(
              "flex w-12 flex-col items-center rounded-xl py-1.5 leading-none",
              x.deadline ? "bg-destructive text-white" : i === 0 ? "bg-primary text-white" : "bg-fill"
            )}
          >
            <span className="text-[0.6rem] font-semibold uppercase opacity-80">{x.m}</span>
            <span className="mt-0.5 text-lg font-semibold">{x.d}</span>
          </div>
          <span className={cn("text-sm", x.deadline ? "font-semibold" : "font-medium")}>{x.label}</span>
        </div>
      ))}
    </div>
  )
}

function PlannerVisual() {
  const { pick } = useLang()
  return (
    <div className="space-y-3 rounded-3xl bg-fill/60 p-4">
      {[1, 2, 3].map((q, i) => (
        <div key={q} className="rounded-2xl bg-card/80 p-4 shadow-[inset_0_0_0_1px_var(--border)]">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-primary">
              {pick("Question", "问题")} {q}
            </span>
            <span className="text-muted-foreground tabular-nums">{[1482, 1310, 492][i]}</span>
          </div>
          <div className="mt-2.5 space-y-1.5">
            <div className="h-1.5 w-full rounded-full bg-foreground/8" />
            <div className="h-1.5 w-11/12 rounded-full bg-foreground/8" />
            <div className={cn("h-1.5 rounded-full bg-foreground/8", i === 2 ? "w-1/3" : "w-4/5")} />
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-1.5 px-1">
        {["Imagined Communities", "The Taiping Rebellion", "Prize essay"].map((b) => (
          <span key={b} className="rounded-full bg-card px-2.5 py-1 text-[0.7rem] shadow-[inset_0_0_0_1px_var(--border)]">
            {b}
          </span>
        ))}
      </div>
    </div>
  )
}

function CritiqueVisual() {
  const { pick } = useLang()
  const scores = [
    { en: "Critical engagement", zh: "批判性思考", v: 8.4 },
    { en: "Depth over breadth", zh: "深度优先于广度", v: 7.6 },
    { en: "Clear, plain language", zh: "清晰朴实的语言", v: 5.2 },
    { en: "Reflection, not storytelling", zh: "有反思，而非讲故事", v: 8.9 },
  ]
  return (
    <div className="space-y-3 rounded-3xl bg-fill/60 p-4">
      <div className="space-y-3 rounded-2xl bg-card/80 p-4 shadow-[inset_0_0_0_1px_var(--border)]">
        {scores.map((s) => (
          <div key={s.en} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span>{pick(s.en, s.zh)}</span>
              <span className="font-medium tabular-nums">{s.v.toFixed(1)}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-fill">
              <div className={cn("h-full rounded-full", s.v >= 7 ? "bg-success" : "bg-warning")} style={{ width: `${s.v * 10}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="space-y-2 rounded-2xl bg-card/80 p-4 text-[0.8125rem] shadow-[inset_0_0_0_1px_var(--border)]">
        <p lang="en" className="rounded-lg bg-fill px-2.5 py-1.5 text-muted-foreground">
          “…a myriad of multifaceted perspectives that enthralled me…”
        </p>
        <p>{pick("Words chosen to sound clever waste characters.", "为显得聪明而用的词只会浪费字符。")}</p>
        <p className="text-primary">{pick("How would you say this to a tutor across a table?", "面对面和导师说这句话时，你会怎么说？")}</p>
      </div>
    </div>
  )
}

function CoachVisual() {
  const { pick } = useLang()
  return (
    <div className="space-y-2.5 rounded-3xl bg-fill/60 p-4 text-[0.8125rem] leading-relaxed">
      <div className="ml-auto w-fit max-w-[85%] rounded-[18px] rounded-br-md bg-primary px-3.5 py-2 text-white">
        {pick("Can you rewrite my opening paragraph?", "你能帮我改写开头吗？")}
      </div>
      <div className="w-fit max-w-[90%] rounded-[18px] rounded-bl-md bg-card px-3.5 py-2 shadow-[inset_0_0_0_1px_var(--border)]">
        {pick(
          "I won't write it for you: your interviewer will ask about every sentence. Let's find what you want to say. Which book changed your mind about something, and what did it change?",
          "我不会替你写：面试官会问到每一句话。我们一起想清楚你要表达什么。哪本书改变了你的某个看法？改变了什么？"
        )}
      </div>
      <div className="ml-auto w-fit max-w-[85%] rounded-[18px] rounded-br-md bg-primary px-3.5 py-2 text-white">
        {pick("How should I prepare for the HAT?", "我该怎么准备 HAT？")}
      </div>
    </div>
  )
}

/* ---------- Made for students in China ---------- */

export function ChinaReady() {
  const { pick } = useLang()
  const items = [
    {
      icon: Languages,
      title: pick("English and Chinese", "中英双语"),
      body: pick("Switch the whole interface at any time. Your statement stays in English.", "界面随时切换，文书始终用英文撰写。"),
    },
    {
      icon: Globe2,
      title: pick("Works in mainland China", "中国大陆可用"),
      body: pick("Runs on Qwen or DeepSeek, with no Google fonts or scripts to get blocked.", "支持通义千问和 DeepSeek，不依赖任何会被屏蔽的谷歌服务。"),
    },
    {
      icon: LockKeyhole,
      title: pick("Your data stays with you", "数据留在你手中"),
      body: pick("No account needed. Your profile and drafts are saved in your own browser.", "无需注册。个人信息和草稿保存在你自己的浏览器中。"),
    },
  ]
  return (
    <section className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
      <SectionHeading
        eyebrow={pick("Made for students in China", "为中国学生打造")}
        title={pick("Designed around where you actually are.", "围绕你的实际情况设计。")}
      />
      <div className="grid gap-5 md:grid-cols-3">
        {items.map((it, i) => (
          <Reveal key={it.title} delay={i * 90}>
            <div className="glass-panel lift h-full rounded-3xl p-7">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-accent text-primary">
                <it.icon className="size-5" />
              </span>
              <h3 className="mt-5 text-xl font-semibold tracking-[-0.02em]">{it.title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{it.body}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

/* ---------- Subjects ---------- */

export function Subjects() {
  const { pick } = useLang()
  const [uni, setUni] = useState<"oxford" | "cambridge">("oxford")
  return (
    <section className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
      <SectionHeading
        eyebrow={pick("Subjects", "专业")}
        title={pick("The most popular courses, covered properly.", "最热门的专业，认真覆盖。")}
        body={pick(
          "Each subject knows its admissions test, written work and typical offer, so your roadmap is specific.",
          "每个专业都包含对应的入学笔试、写作样本和常见录取要求，让你的路线图足够具体。"
        )}
      />
      <Reveal className="mb-6 flex justify-center">
        <Segmented
          ariaLabel={pick("University", "大学")}
          value={uni}
          onChange={setUni}
          options={[
            { value: "oxford", label: pick("Oxford", "牛津") },
            { value: "cambridge", label: pick("Cambridge", "剑桥") },
          ]}
          className="w-64"
        />
      </Reveal>
      <Reveal>
        <div className="glass-panel grid overflow-hidden rounded-3xl sm:grid-cols-2">
          {SUBJECTS.map((s) => {
            const c = s[uni]
            return (
              <div key={s.id} className={cn("border-b hairline p-5 sm:odd:border-r", !c.available && "opacity-45")}>
                <p className="font-semibold tracking-[-0.015em]">{pick(c.courseEn, c.courseZh)}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {c.available
                    ? c.test
                      ? c.test.name
                      : pick(c.noTestNoteEn ?? "", c.noTestNoteZh ?? "")
                    : pick("Not offered", "不开设")}
                  {c.available && c.test && c.writtenWork && ` · ${pick("written work", "写作样本")}`}
                </p>
              </div>
            )
          })}
        </div>
      </Reveal>
      <p className="mt-4 text-center text-xs text-muted-foreground">
        {pick("Requirements change every year. Always confirm on the official course page.", "要求每年都会变化，请以官方课程页面为准。")}
      </p>
    </section>
  )
}

/* ---------- How it works ---------- */

export function HowItWorks() {
  const { pick } = useLang()
  const steps = [
    {
      title: pick("Set up in a minute", "一分钟完成设置"),
      body: pick("Choose your subject, university, entry year and curriculum. No sign-up.", "选择专业、大学、入学年份和课程体系，无需注册。"),
    },
    {
      title: pick("Follow your week", "按周推进"),
      body: pick("Your roadmap turns the months before 15 October into five tasks a week.", "路线图把 10 月 15 日之前的几个月拆成每周五项任务。"),
    },
    {
      title: pick("Write, get critique, repeat", "写作、获取点评、再修改"),
      body: pick("Draft in your own words, get honest feedback, and improve it yourself.", "用自己的话写草稿，获得坦诚的反馈，再自己修改完善。"),
    },
  ]
  return (
    <section id="how" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-24 sm:px-8">
      <SectionHeading eyebrow={pick("How it works", "使用方式")} title={pick("Three steps. Then keep going.", "三步开始，持续推进。")} />
      <div className="grid gap-5 md:grid-cols-3">
        {steps.map((s, i) => (
          <Reveal key={s.title} delay={i * 90}>
            <div className="h-full rounded-3xl p-2">
              <span className="text-[3.5rem] leading-none font-semibold tracking-[-0.05em] text-primary/25 tabular-nums">{i + 1}</span>
              <h3 className="mt-3 text-xl font-semibold tracking-[-0.02em]">{s.title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{s.body}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

/* ---------- Pricing ---------- */

export function Pricing() {
  const { pick } = useLang()
  return (
    <section id="pricing" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-24 sm:px-8">
      <SectionHeading
        eyebrow={pick("Pricing", "价格")}
        title={pick("Free for students while we're in beta.", "公测期间，学生免费使用。")}
      />
      <div className="mx-auto grid max-w-4xl gap-5 md:grid-cols-2">
        {plans.map((p, i) => (
          <Reveal key={p.id} delay={i * 90}>
            <div
              className={cn(
                "glass-panel flex h-full flex-col rounded-[28px] p-8",
                p.highlighted && "ring-2 ring-primary/60 ring-offset-0"
              )}
            >
              <p className="text-sm font-semibold text-primary">{pick(p.name.en, p.name.zh)}</p>
              <p className="mt-3 flex items-baseline gap-2">
                <span className="text-5xl font-semibold tracking-[-0.045em]">{pick(p.price.en, p.price.zh)}</span>
                {p.period && <span className="text-muted-foreground">{pick(p.period.en, p.period.zh)}</span>}
              </p>
              <p className="mt-3 text-muted-foreground">{pick(p.blurb.en, p.blurb.zh)}</p>
              <ul className="mt-6 flex-1 space-y-3">
                {p.features.map((f) => (
                  <li key={f.en} className="flex gap-2.5 text-[0.9375rem]">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={2.5} />
                    {pick(f.en, f.zh)}
                  </li>
                ))}
              </ul>
              <a
                href={p.href}
                className={cn(buttonVariants({ size: "lg", variant: p.highlighted ? "default" : "secondary" }), "mt-8 w-full")}
              >
                {pick(p.cta.en, p.cta.zh)}
              </a>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

/* ---------- FAQ ---------- */

export function Faq() {
  const { pick } = useLang()
  const faqs = [
    {
      q: pick("Will it write my personal statement?", "它会替我写个人陈述吗？"),
      a: pick(
        "No, and that's deliberate. Tutors interview you on your statement, so every sentence needs to be yours. Oxbridge Coach critiques your drafts and asks questions that help you improve them yourself. It refuses requests to write or rewrite.",
        "不会，这是刻意的设计。导师会就你的文书进行面试，所以每一句都必须出自你本人。Oxbridge Coach 会点评你的草稿，并通过提问帮助你自己改进，它会拒绝代写或改写的请求。"
      ),
    },
    {
      q: pick("Does it work in mainland China?", "在中国大陆能用吗？"),
      a: pick(
        "Yes. The AI coach can run on Qwen (Alibaba Cloud) or DeepSeek, both available in mainland China, and the site loads no Google fonts or scripts.",
        "可以。AI 教练可使用通义千问（阿里云）或 DeepSeek，两者在中国大陆均可使用；网站也不加载任何谷歌字体或脚本。"
      ),
    },
    {
      q: pick("Where is my data stored?", "我的数据存在哪里？"),
      a: pick(
        "Your profile, statement drafts and evidence bank are saved in your own browser. There's no account. When you ask for AI feedback, the relevant text is sent to the AI provider to generate a reply and is not stored by us. You can export a backup at any time.",
        "你的个人信息、文书草稿和素材库保存在你自己的浏览器中，无需注册账号。当你请求 AI 反馈时，相关文字会发送给 AI 服务商生成回复，我们不会保存。你可以随时导出备份。"
      ),
    },
    {
      q: pick("Which subjects are covered?", "覆盖哪些专业？"),
      a: pick(
        "History, English, PPE, Economics / E&M, Maths, Computer Science, Physics / Natural Sciences and Engineering, at Oxford and Cambridge. More are on the way.",
        "牛津和剑桥的历史、英语、PPE、经济 / 经济与管理、数学、计算机科学、物理 / 自然科学和工程。更多专业即将上线。"
      ),
    },
    {
      q: pick("Is this affiliated with Oxford or Cambridge?", "这和牛津、剑桥有官方关系吗？"),
      a: pick(
        "No. Oxbridge Coach is independent. Admissions tests, dates and typical offers change every year, so we always link to the official course pages for you to confirm.",
        "没有。Oxbridge Coach 是独立产品。入学笔试、日期和录取要求每年都会变化，因此我们始终附上官方课程页面链接供你核实。"
      ),
    },
    {
      q: pick("Can it guarantee me a place?", "能保证我被录取吗？"),
      a: pick(
        "No tool or person can. What it can do is help you plan well, read deeply, and write a statement that genuinely reflects your thinking.",
        "任何工具或个人都无法保证录取。它能做的，是帮助你做好规划、深入阅读，并写出真正反映你思考的文书。"
      ),
    },
  ]
  return (
    <section id="faq" className="mx-auto max-w-3xl scroll-mt-16 px-5 py-24 sm:px-8">
      <SectionHeading eyebrow={pick("FAQ", "常见问题")} title={pick("Questions, answered.", "你可能想问的。")} />
      <Reveal>
        <div className="glass-panel divide-y divide-border overflow-hidden rounded-3xl">
          {faqs.map((f) => (
            <details key={f.q} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 text-[1.0625rem] font-medium tracking-[-0.015em] transition-colors hover:bg-fill/50 [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform duration-300 group-open:rotate-180" />
              </summary>
              <p className="px-6 pb-5 leading-relaxed text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </Reveal>
    </section>
  )
}

/* ---------- Contact ---------- */

type Role = "student" | "parent" | "school" | "other"

export function Contact() {
  const { pick, lang } = useLang()
  const [role, setRole] = useState<Role>("student")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [message, setMessage] = useState("")
  const [website, setWebsite] = useState("")
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle")

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setState("sending")
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, email, role, message, lang, website }),
      })
      if (!res.ok) throw new Error(String(res.status))
      setState("sent")
    } catch {
      setState("idle")
      toast.error(pick(`Couldn't send. Please email ${site.contactEmail}.`, `发送失败，请发邮件至 ${site.contactEmail}。`))
    }
  }

  return (
    <section id="contact" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-24 sm:px-8">
      <Reveal>
        <div className="glass-panel grid gap-10 rounded-[32px] p-7 sm:p-12 md:grid-cols-2">
          <div>
            <p className="text-[0.9375rem] font-semibold text-primary">{pick("Contact", "联系我们")}</p>
            <h2 className="mt-2 text-[clamp(2rem,1.4rem+2vw,2.75rem)] leading-[1.05] font-semibold tracking-[-0.04em]">
              {pick("Schools, counsellors and parents: say hello.", "学校、升学顾问和家长，欢迎联系。")}
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
              {pick(
                "Tell us a little about what you need and we'll reply by email. Students can simply start using the app for free.",
                "简单介绍你的需求，我们会通过邮件回复。学生可以直接免费使用应用。"
              )}
            </p>
            <a href={`mailto:${site.contactEmail}`} className="mt-6 inline-block text-primary hover:underline">
              {site.contactEmail}
            </a>
          </div>
          {state === "sent" ? (
            <div className="flex flex-col items-center justify-center gap-3 text-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-success/12 text-success">
                <Check className="size-7" strokeWidth={2.5} />
              </span>
              <p className="text-xl font-semibold tracking-[-0.02em]">{pick("Thanks, we'll be in touch.", "谢谢，我们会尽快联系你。")}</p>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <Segmented<Role>
                ariaLabel={pick("I am a", "我是")}
                value={role}
                onChange={setRole}
                options={[
                  { value: "student", label: pick("Student", "学生") },
                  { value: "parent", label: pick("Parent", "家长") },
                  { value: "school", label: pick("School", "学校") },
                  { value: "other", label: pick("Other", "其他") },
                ]}
              />
              <Input required placeholder={pick("Name", "姓名")} value={name} onChange={(e) => setName(e.target.value)} maxLength={100} aria-label={pick("Name", "姓名")} />
              <Input
                required
                type="email"
                placeholder={pick("Email", "邮箱")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                maxLength={200}
                aria-label={pick("Email", "邮箱")}
              />
              <Textarea
                placeholder={pick("How can we help?", "需要什么帮助？")}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="min-h-28"
                maxLength={2000}
                aria-label={pick("Message", "留言")}
              />
              <input
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="absolute -left-[9999px] h-0 w-0 opacity-0"
                aria-hidden
                name="website"
              />
              <Button type="submit" size="lg" className="w-full" disabled={state === "sending"}>
                {state === "sending" && <Loader2 className="animate-spin" />}
                {pick("Send", "发送")}
              </Button>
              <p className="text-xs text-muted-foreground">
                {pick("We only use your details to reply. See our ", "我们仅使用你的信息回复你。详见")}
                <Link href="/privacy" className="underline underline-offset-2">
                  {pick("privacy policy", "隐私政策")}
                </Link>
                {pick(".", "。")}
              </p>
            </form>
          )}
        </div>
      </Reveal>
    </section>
  )
}

/* ---------- Final call to action ---------- */

export function FinalCta() {
  const { pick } = useLang()
  return (
    <section className="mx-auto max-w-6xl px-5 pt-8 pb-28 text-center sm:px-8">
      <Reveal>
        <h2 className="mx-auto max-w-3xl text-[clamp(2.25rem,1.4rem+3.4vw,3.75rem)] leading-[1.04] font-semibold tracking-[-0.045em]">
          {pick("Start with this week.", "从这一周开始。")}
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
          {pick("Set up your profile and see exactly what to do before 15 October.", "填写个人信息，看清 10 月 15 日前每一步该做什么。")}
        </p>
        <Link href="/app" className={cn(buttonVariants({ size: "lg" }), "mt-8")}>
          {pick("Start free", "免费开始")} <ArrowRight />
        </Link>
      </Reveal>
    </section>
  )
}
