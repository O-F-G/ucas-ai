"use client"

import { useRouter } from "next/navigation"
import { ArrowUpRight, BookmarkPlus, Check, Globe2, MessagesSquare, Sparkles } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { coachHref, startSession } from "@/lib/coach/sessions"
import type { Resource } from "@/lib/discovery/catalog"
import { useLibrary } from "@/lib/discovery/use-library"
import { useLang } from "@/lib/i18n"
import type { ResourceType } from "@/lib/types"
import { cn } from "@/lib/utils"

export const TYPE_LABELS: Record<ResourceType, [string, string]> = {
  book: ["Book", "书籍"],
  course: ["Course", "课程"],
  problems: ["Problems", "题库"],
  competition: ["Competition", "竞赛"],
  watch: ["Video", "视频"],
  website: ["Website", "网站"],
}

const LEVEL_LABELS: [string, string][] = [
  ["Start here", "入门"],
  ["Solid", "进阶"],
  ["Stretch", "挑战"],
]

export function ResourceCard({ resource: r, reason, compact }: { resource: Resource; reason?: { en: string; zh: string }; compact?: boolean }) {
  const { pick, lang } = useLang()
  const router = useRouter()
  const { status, add } = useLibrary()
  const s = status(r.id)

  return (
    <article className={cn("glass-panel flex flex-col gap-3 rounded-3xl p-5", !compact && "lift")}>
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="secondary">{pick(...TYPE_LABELS[r.type])}</Badge>
        <Badge variant="outline">{pick(...LEVEL_LABELS[r.level - 1])}</Badge>
        <span className="text-xs text-muted-foreground">~{r.hours}h</span>
      </div>
      <div>
        <h3 className="text-[1.0625rem] leading-snug font-semibold tracking-[-0.015em]">{r.title}</h3>
        <p className="text-sm text-muted-foreground">
          {r.author}
          {r.zhTitle && <span className="ml-1.5">· 《{r.zhTitle}》</span>}
        </p>
      </div>
      {!compact && <p className="text-sm leading-relaxed text-foreground/85">{pick(r.en, r.zh)}</p>}
      {reason && (
        <p className="flex gap-1.5 text-[0.8125rem] text-primary">
          <Sparkles className="mt-0.5 size-3.5 shrink-0" />
          {pick(reason.en, reason.zh)}
        </p>
      )}
      <div className="rounded-2xl bg-fill px-3.5 py-2.5 text-[0.8125rem] leading-relaxed">
        <span className="font-medium">{pick("Read with this question: ", "带着这个问题读：")}</span>
        {pick(r.askEn, r.askZh)}
      </div>
      {r.cn && r.cn.status !== "ok" && (
        <p className="flex gap-1.5 text-xs text-muted-foreground">
          <Globe2 className="mt-0.5 size-3.5 shrink-0" />
          {r.cn.noteEn ? pick(r.cn.noteEn, r.cn.noteZh ?? r.cn.noteEn) : pick("May be blocked in mainland China.", "在中国大陆可能无法访问。")}
        </p>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
        {s ? (
          <span className="inline-flex items-center gap-1 text-sm text-success">
            <Check className="size-4" />
            {s === "finished" ? pick("Finished", "已读完") : s === "reading" ? pick("Reading", "在读") : pick("Saved", "已收藏")}
          </span>
        ) : (
          <Button size="sm" onClick={() => add(r.id, "saved")}>
            <BookmarkPlus /> {pick("Save", "收藏")}
          </Button>
        )}
        {r.type === "book" && (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              if (!s) add(r.id, "reading")
              router.push(coachHref(startSession("book", lang, r.id)))
            }}
          >
            <MessagesSquare /> {pick("Discuss", "讨论")}
          </Button>
        )}
        {r.url && (
          <a href={r.url} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-0.5 text-sm text-primary hover:underline">
            {pick("Open", "打开")} <ArrowUpRight className="size-3.5" />
          </a>
        )}
      </div>
    </article>
  )
}
