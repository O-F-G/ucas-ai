"use client"

import { useMemo } from "react"
import { AlertTriangle, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { ProgressRing } from "@/components/visuals"
import { Textarea } from "@/components/ui/textarea"
import { CHAR_LIMIT, MIN_PER_QUESTION } from "@/lib/guide"
import { analyse } from "@/lib/heuristics"
import { useLang, type DictKey } from "@/lib/i18n"
import { stores, useStore } from "@/lib/storage"
import type { StatementQuestionId } from "@/lib/types"
import { cn } from "@/lib/utils"

const QUESTIONS: StatementQuestionId[] = [1, 2, 3]

export function StatementEditor() {
  const { t } = useLang()
  const [answers, setAnswers] = useStore(stores.statement)
  const [evidence] = useStore(stores.evidence)
  const total = answers[1].length + answers[2].length + answers[3].length
  const analysis = useMemo(() => analyse(answers, evidence), [answers, evidence])
  const hasText = total > 0

  const checks: { key: DictKey; count: number; detail?: string }[] = [
    { key: "qcFlorid", count: analysis.florid.filter((w) => w !== "whilst" && w !== "thereby").length, detail: analysis.florid.slice(0, 4).join(", ") },
    { key: "qcListing", count: analysis.listingSentences.length },
    { key: "qcQuotes", count: analysis.longQuotes.length },
    { key: "qcStories", count: analysis.unreflectedStories.length },
    { key: "qcGeneric", count: analysis.generic.length, detail: analysis.generic.slice(0, 2).join("; ") },
    { key: "qcCareer", count: analysis.career ? 1 : 0 },
  ]
  const flagged = checks.filter((c) => c.count > 0)

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
      <div className="space-y-5">
        {QUESTIONS.map((q) => {
          const n = answers[q].length
          const mapped = evidence.filter((e) => e.question === q)
          return (
            <Card key={q}>
              <CardHeader className="pb-0">
                <span className="text-[0.8125rem] font-semibold text-primary">
                  {t("question")} {q}
                </span>
                <Label htmlFor={`q${q}`} className="text-[1.0625rem] leading-snug font-semibold tracking-[-0.015em]">
                  {t(`q${q}` as DictKey)}
                </Label>
                {mapped.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {mapped.map((e) => (
                      <Badge key={e.id} variant="secondary" className="max-w-56 justify-start">
                        <span className="truncate">{e.title}</span>
                      </Badge>
                    ))}
                  </div>
                )}
              </CardHeader>
              <CardContent className="space-y-1.5">
                <Textarea
                  id={`q${q}`}
                  lang="en"
                  spellCheck
                  value={answers[q]}
                  onChange={(e) => setAnswers((a) => ({ ...a, [q]: e.target.value }))}
                  className="min-h-48 rounded-2xl bg-card/80 px-5 py-4 text-base leading-7 tracking-[-0.011em] shadow-[inset_0_0_0_1px_var(--border)] focus-visible:bg-card"
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span className={cn(n > 0 && n < MIN_PER_QUESTION && "text-warning")}>
                    {n > 0 && n < MIN_PER_QUESTION ? t("underMin") : ""}
                  </span>
                  <span className="tabular-nums">
                    {n} {t("characters")}
                  </span>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="space-y-4 lg:sticky lg:top-12 lg:h-fit">
        <Card>
          <CardContent className="flex flex-col items-center gap-3 text-center">
            <ProgressRing value={total / CHAR_LIMIT} tone={total > CHAR_LIMIT ? "destructive" : "primary"} size={132} stroke={12}>
              <span className={cn("text-2xl font-semibold tracking-[-0.03em] tabular-nums", total > CHAR_LIMIT && "text-destructive")}>
                {total.toLocaleString()}
              </span>
              <span className="text-xs text-muted-foreground">/ {CHAR_LIMIT.toLocaleString()}</span>
            </ProgressRing>
            {total > CHAR_LIMIT && <p className="text-xs text-destructive">{t("overLimit")}</p>}
            <div className="grid w-full grid-cols-3 gap-2 text-center">
              {QUESTIONS.map((q) => (
                <div key={q} className="rounded-xl bg-fill py-1.5">
                  <p className="text-[0.65rem] text-muted-foreground">Q{q}</p>
                  <p className={cn("text-sm font-medium tabular-nums", answers[q].length > 0 && answers[q].length < MIN_PER_QUESTION && "text-warning")}>
                    {answers[q].length}
                  </p>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">{t("englishNote")}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">{t("quickChecks")}</CardTitle>
            <CardDescription className="text-xs">{t("quickChecksHint")}</CardDescription>
          </CardHeader>
          <CardContent>
            {!hasText ? null : flagged.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-success">
                <CheckCircle2 className="size-4" /> {t("qcClean")}
              </p>
            ) : (
              <ul className="space-y-2">
                {flagged.map((c) => (
                  <li key={c.key} className="flex gap-2 text-sm">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
                    <span>
                      {t(c.key)} {c.count > 1 && <span className="text-muted-foreground">×{c.count}</span>}
                      {c.detail && <span className="block text-xs text-muted-foreground">{c.detail}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
