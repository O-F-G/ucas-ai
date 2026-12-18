"use client"

import { formatDate } from "@/lib/format"
import { useLang } from "@/lib/i18n"
import { site } from "@/config/site"

export interface LegalSection {
  title: string
  body: React.ReactNode
}

/** Legal text is authoritative in English; a short Chinese summary sits on top for readability. */
export function LegalPage({ title, titleZh, summaryZh, sections }: { title: string; titleZh: string; summaryZh: string[]; sections: LegalSection[] }) {
  const { lang, pick } = useLang()
  return (
    <article className="mx-auto max-w-3xl px-5 pt-16 pb-24 sm:px-8">
      <p className="text-[0.9375rem] font-semibold text-primary">{site.name}</p>
      <h1 className="text-display mt-2">{pick(title, titleZh)}</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        {pick("Last updated", "最近更新")} {formatDate(new Date(site.legalUpdated), lang, { day: "numeric", month: "long", year: "numeric" })}
      </p>

      <div className="glass-panel mt-10 rounded-3xl p-6" lang="zh-CN">
        <p className="mb-3 text-sm font-semibold">中文摘要</p>
        <ul className="list-disc space-y-1.5 pl-5 text-[0.9375rem] leading-relaxed text-muted-foreground">
          {summaryZh.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">如中英文版本存在差异，以英文版本为准。</p>
      </div>

      <div className="mt-12 space-y-10" lang="en">
        {sections.map((s, i) => (
          <section key={s.title}>
            <h2 className="text-title">
              {i + 1}. {s.title}
            </h2>
            <div className="mt-3 space-y-3 text-[1rem] leading-relaxed text-foreground/85 [&_a]:text-primary [&_a]:underline-offset-2 hover:[&_a]:underline [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
              {s.body}
            </div>
          </section>
        ))}
      </div>
    </article>
  )
}
