"use client"

import { useState } from "react"
import { toast } from "sonner"
import { AlertTriangle, CheckCircle2, HelpCircle, Loader2, ShieldCheck, Sparkles } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatDate } from "@/lib/format"
import { useLang, type DictKey } from "@/lib/i18n"
import { stores, useStore } from "@/lib/storage"
import type { Feedback, FeedbackIssue, Profile, ScoreKey, StatementAnswers } from "@/lib/types"
import { PROVIDER_LABELS, useAiStatus } from "@/lib/use-ai-status"
import { cn } from "@/lib/utils"

const SCORE_LABELS: Record<ScoreKey, DictKey> = {
  criticalEngagement: "scoreCritical",
  depthOverBreadth: "scoreDepth",
  plainLanguage: "scorePlain",
  reflection: "scoreReflection",
  quotationUse: "scoreQuotes",
}

const KIND_LABELS: Record<FeedbackIssue["kind"], [string, string]> = {
  listing: ["Listing", "列书单"],
  florid: ["Fancy wording", "华丽辞藻"],
  quotation: ["Quotation", "引用"],
  storytelling: ["Storytelling", "讲故事"],
  motivation: ["Motivation", "动机"],
  generic: ["Generic", "空泛"],
  length: ["Length", "长度"],
  structure: ["Structure", "结构"],
  other: ["Other", "其他"],
}

function hashStatement(a: StatementAnswers) {
  const s = `${a[1]}\u0000${a[2]}\u0000${a[3]}`
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return `${s.length}:${h}`
}

export function FeedbackPanel({ profile }: { profile: Profile }) {
  const { t, lang, pick } = useLang()
  const [answers] = useStore(stores.statement)
  const [evidence] = useStore(stores.evidence)
  const [settings] = useStore(stores.settings)
  const [feedback, setFeedback] = useStore(stores.feedback)
  const [loading, setLoading] = useState(false)
  const { effective } = useAiStatus()

  const total = answers[1].length + answers[2].length + answers[3].length
  const stale = feedback?.statementHash && feedback.statementHash !== hashStatement(answers)

  const run = async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ profile, answers, evidence, lang, provider: settings.provider, useJev: settings.useJev }),
      })
      if (res.status === 429) {
        toast.warning(t("rateLimited"))
        return
      }
      if (!res.ok) throw new Error(String(res.status))
      const data = (await res.json()) as Feedback
      setFeedback({ ...data, statementHash: hashStatement(answers) })
    } catch {
      toast.error(t("errorGeneric"))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="flex items-center gap-2 font-medium">
              <ShieldCheck className="size-4 text-success" /> {t("critiqueOnly")}
            </p>
            <p className="max-w-xl text-sm text-muted-foreground">{t("feedbackIntro")}</p>
            <p className="text-xs text-muted-foreground">
              {t("aiProvider")}: {PROVIDER_LABELS[effective][lang]}
              {settings.useJev && ` · Jev`}
            </p>
          </div>
          <Button size="lg" onClick={run} disabled={loading || total < 50}>
            {loading ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {loading ? t("gettingFeedback") : t("getFeedback")}
          </Button>
        </CardContent>
      </Card>

      {total < 50 && !feedback && <p className="text-sm text-muted-foreground">{t("feedbackEmpty")}</p>}

      {feedback && (
        <div className={cn("space-y-6", loading && "opacity-50")}>
          {stale && (
            <p className="flex items-center gap-2 text-sm text-warning">
              <AlertTriangle className="size-4" /> {t("staleFeedback")}
            </p>
          )}
          {feedback.note && (
            <p className="rounded-md bg-muted p-3 text-sm">
              {feedback.note === "jev-fallback" ? t("noteJevFallback") : t("noteProviderFailed")}
            </p>
          )}

          <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
            <Card>
              <CardHeader>
                <CardTitle className="text-xl leading-snug tracking-[-0.02em]">{feedback.summary}</CardTitle>
                <CardDescription>
                  {t("lastFeedback")} {formatDate(new Date(feedback.generatedAt), lang, { dateStyle: "medium", timeStyle: "short" })} ·{" "}
                  {PROVIDER_LABELS[feedback.provider][lang]}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <h4 className="mb-2 text-sm font-semibold">{t("nextSteps")}</h4>
                <ol className="list-decimal space-y-1.5 pl-5 text-sm">
                  {feedback.nextSteps.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">
                  {t("scoredBy")}{" "}
                  {feedback.scoreSource === "jev" ? t("scoredByJev") : feedback.scoreSource === "llm" ? t("scoredByLlm") : t("scoredByHeuristic")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {(Object.keys(SCORE_LABELS) as ScoreKey[]).map((k) => {
                  const v = feedback.scores[k]
                  return (
                    <div key={k} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span>{t(SCORE_LABELS[k])}</span>
                        <span className="font-medium tabular-nums">{v.toFixed(1)}</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className={cn("h-full rounded-full", v >= 7 ? "bg-success" : v >= 4.5 ? "bg-warning" : "bg-destructive")}
                          style={{ width: `${v * 10}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {feedback.perQuestion.map((q) => (
              <Card key={q.question}>
                <CardHeader>
                  <CardTitle className="text-sm">
                    {t("question")} {q.question}
                  </CardTitle>
                  <CardDescription className="text-xs">{t(`q${q.question}` as DictKey)}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {q.strengths.length > 0 && (
                    <div className="space-y-1.5">
                      <h5 className="text-xs font-semibold tracking-wide text-success uppercase">{t("strengths")}</h5>
                      {q.strengths.map((s, i) => (
                        <p key={i} className="flex gap-2 text-sm">
                          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
                          {s}
                        </p>
                      ))}
                    </div>
                  )}
                  {q.issues.length > 0 && (
                    <div className="space-y-3">
                      <h5 className="text-xs font-semibold tracking-wide text-warning uppercase">{t("issues")}</h5>
                      {q.issues.map((issue, i) => (
                        <div key={i} className="space-y-2 rounded-2xl bg-card/70 p-3.5 text-sm shadow-[inset_0_0_0_1px_var(--border)]">
                          <Badge variant="outline" className="text-[0.65rem]">
                            {pick(...KIND_LABELS[issue.kind])}
                          </Badge>
                          {issue.excerpt && (
                            <blockquote lang="en" className="rounded-lg bg-fill px-2.5 py-1.5 text-[0.8125rem] text-muted-foreground">
                              “{issue.excerpt}”
                            </blockquote>
                          )}
                          <p>{issue.comment}</p>
                          {issue.prompt && (
                            <p className="flex gap-1.5 text-primary">
                              <HelpCircle className="mt-0.5 size-4 shrink-0" />
                              <span>
                                <span className="font-medium">{t("thinkAbout")}:</span> {issue.prompt}
                              </span>
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  {!q.strengths.length && !q.issues.length && (
                    <p className="text-sm text-muted-foreground">{pick("Nothing flagged.", "没有发现问题。")}</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
