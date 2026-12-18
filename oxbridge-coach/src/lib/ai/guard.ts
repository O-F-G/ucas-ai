import { shortExcerpt } from "../heuristics"
import type { Feedback, FeedbackIssue, QuestionFeedback, ScoreKey, Scores, StatementAnswers, StatementQuestionId } from "../types"

const REMOVED = "[suggested wording removed: Oxbridge Coach critiques but never writes for you]"

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()

/**
 * Strip anything that looks like replacement wording: quoted passages of 8+ words that are not the
 * student's own text, and lines introduced as rewrites ("Try:", "Instead write", "例如可以写").
 */
export function stripRewrites(text: string, studentText: string): string {
  const student = norm(studentText)
  let out = text.replace(/[“"]([^”"]{30,})[”"]/g, (m, inner: string) => {
    const words = inner.trim().split(/\s+/).length
    if (words < 8) return m
    return student.includes(norm(inner)) ? m : REMOVED
  })
  out = out.replace(
    /(^|\n)\s*(try|instead,? (write|say)|you could (write|say)|for example,? (write|say)|rewrite(d)?( as)?|suggested (version|wording)|revised( version)?|改为|可以写成|例如可以写|建议改成)\s*[:：][^\n]*/gi,
    `$1${REMOVED}`
  )
  return out
}

const SCORE_KEYS: ScoreKey[] = ["criticalEngagement", "depthOverBreadth", "plainLanguage", "reflection", "quotationUse"]

export function sanitizeScores(raw: unknown): Scores | null {
  if (!raw || typeof raw !== "object") return null
  const r = raw as Record<string, unknown>
  const out = {} as Scores
  for (const k of SCORE_KEYS) {
    const v = Number(r[k])
    if (!Number.isFinite(v)) return null
    out[k] = Math.max(0, Math.min(10, Math.round(v * 10) / 10))
  }
  return out
}

interface RawFeedback {
  summary?: unknown
  scores?: unknown
  perQuestion?: unknown
  nextSteps?: unknown
}

const KINDS: FeedbackIssue["kind"][] = ["listing", "florid", "quotation", "storytelling", "motivation", "generic", "length", "structure", "other"]

export function sanitizeFeedback(
  raw: RawFeedback,
  answers: StatementAnswers
): Pick<Feedback, "summary" | "perQuestion" | "nextSteps"> & { scores: Scores | null } {
  const studentText = [answers[1], answers[2], answers[3]].join("\n")
  const clean = (v: unknown, max = 600) => stripRewrites(String(v ?? "").slice(0, max), studentText)
  const list = (v: unknown, n: number) => (Array.isArray(v) ? v.slice(0, n).map((x) => clean(x)).filter(Boolean) : [])

  const perQuestion: QuestionFeedback[] = ([1, 2, 3] as StatementQuestionId[]).map((q) => {
    const found = Array.isArray(raw.perQuestion)
      ? (raw.perQuestion as Record<string, unknown>[]).find((p) => Number(p?.question) === q)
      : undefined
    const issues: FeedbackIssue[] = Array.isArray(found?.issues)
      ? (found!.issues as Record<string, unknown>[]).slice(0, 5).map((i) => ({
          kind: KINDS.includes(i.kind as FeedbackIssue["kind"]) ? (i.kind as FeedbackIssue["kind"]) : "other",
          excerpt: i.excerpt ? shortExcerpt(String(i.excerpt), 14) : undefined,
          comment: clean(i.comment),
          prompt: i.prompt ? clean(i.prompt, 300) : undefined,
        }))
      : []
    return { question: q, strengths: list(found?.strengths, 4), issues: issues.filter((i) => i.comment) }
  })

  return {
    summary: clean(raw.summary, 800),
    scores: sanitizeScores(raw.scores),
    perQuestion,
    nextSteps: list(raw.nextSteps, 5),
  }
}
