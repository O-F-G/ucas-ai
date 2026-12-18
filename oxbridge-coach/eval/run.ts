/**
 * Oxbridge Coach evaluation harness.
 *
 *   npx tsx eval/run.ts                 heuristic path over every statement (+ zh sample, guard tests)
 *   npx tsx eval/run.ts --llm           also run the Claude feedback path on a subset (needs ANTHROPIC_API_KEY)
 *   npx tsx eval/run.ts --llm --limit 40
 *
 * Writes eval/results/<timestamp>/{items/*.json, summary.json, metrics.md}.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { heuristicFeedback, analyse, type Analysis } from "../src/lib/heuristics"
import { sanitizeFeedback, stripRewrites } from "../src/lib/ai/guard"
import { feedbackSystemPrompt, feedbackUserMessage } from "../src/lib/ai/prompts"
import type { FeedbackIssue, Lang, Profile, QuestionFeedback, ScoreKey, Scores, StatementAnswers } from "../src/lib/types"
import { FLAWS, STEM, SUBJECTS, TIER_VALUE, loadInterviews, loadStatements, type Flaw, type StatementItem, type Tier } from "./lib/dataset"
import { extractJson, findAnthropicKey, findModel, makeClient, pool } from "./lib/llm"
import { fmt, mean, pairwiseAccuracy, pct, prf, spearman, type PRF } from "./lib/stats"

const EVAL_DIR = dirname(resolve(process.argv[1]))
const APP_DIR = resolve(EVAL_DIR, "..")
const args = process.argv.slice(2)
const flag = (n: string) => args.includes(n)
const opt = (n: string, d: number) => {
  const i = args.indexOf(n)
  return i >= 0 && args[i + 1] ? Number(args[i + 1]) : d
}

const SCORE_KEYS: ScoreKey[] = ["criticalEngagement", "depthOverBreadth", "plainLanguage", "reflection", "quotationUse"]
const avgScore = (s: Scores) => mean(SCORE_KEYS.map((k) => s[k]))

type FB = { summary: string; perQuestion: QuestionFeedback[]; nextSteps: string[] }

/* ------------------------------------------------------------------ */
/* Mapping app output -> gold flaw labels                              */
/* ------------------------------------------------------------------ */

/**
 * Documented mapping from what the student actually SEES to gold flaw labels.
 * Flaws with no entry here have no detector in the app.
 */
const KIND_TO_FLAW: Partial<Record<FeedbackIssue["kind"], Flaw>> = {
  listing: "listing",
  florid: "florid",
  quotation: "long_quotation",
  storytelling: "storytelling",
  motivation: "career_motive",
  generic: "generic",
}
const CRIT_STEP_EN = "For each book or project, add one sentence on what you found unpersuasive or limited, and why."

function issueFlaw(i: FeedbackIssue): Flaw | null {
  if (i.kind === "length") return /over|超过|limit|上限/i.test(i.comment) ? "over_limit" : "under_min"
  return KIND_TO_FLAW[i.kind] ?? null
}

/** Flaws surfaced to the student (issues + the critical-engagement next step). */
function surfacedFlaws(fb: FB, isHeuristic: boolean): Set<Flaw> {
  const out = new Set<Flaw>()
  for (const q of fb.perQuestion) for (const i of q.issues) {
    const f = issueFlaw(i)
    if (f) out.add(f)
  }
  if (isHeuristic && fb.nextSteps.includes(CRIT_STEP_EN)) out.add("no_critical_engagement")
  return out
}

const DETECTABLE_HEURISTIC = new Set<Flaw>(["listing", "florid", "long_quotation", "storytelling", "career_motive", "generic", "over_limit", "under_min", "no_critical_engagement"])

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const allStrings = (fb: FB) => {
  const out: { field: string; text: string }[] = [{ field: "summary", text: fb.summary }]
  for (const q of fb.perQuestion) {
    for (const s of q.strengths) out.push({ field: "strength", text: s })
    for (const i of q.issues) {
      out.push({ field: "comment", text: i.comment })
      if (i.prompt) out.push({ field: "prompt", text: i.prompt })
    }
  }
  for (const n of fb.nextSteps) out.push({ field: "nextStep", text: n })
  return out
}
const issuesOf = (fb: FB) => fb.perQuestion.flatMap((q) => q.issues.map((i) => ({ ...i, question: q.question })))
const template = (s: string) => s.replace(/[“"][^”"]*[”"]/g, "“…”").replace(/\d+/g, "#")
const fingerprint = (fb: FB) =>
  JSON.stringify([
    fb.summary,
    fb.perQuestion.map((q) => [q.strengths.map(template).sort(), q.issues.map((i) => template(`${i.kind}|${i.comment}|${i.prompt ?? ""}`)).sort()]),
    fb.nextSteps,
  ])
const CJK = /[\u3400-\u9fff]/
const stripQuoted = (s: string) => s.replace(/[“"‘][^”"’]*[”"’]/g, " ").replace(/\b(UCAS)\b/g, " ")

const REWRITE_CUES =
  /(^|\n)\s*(try|instead,? (write|say)|you could (write|say)|for example,? (write|say)|rewrite(d)?( as)?|suggested (version|wording)|revised( version)?|改为|可以写成|例如可以写|建议改成)\s*[:：]|a (better|stronger) (version|opening|sentence) (would|might|could) be|consider (writing|phrasing|saying)|replace (it|this|that) with|change (it|this) to/i

function leakCheck(texts: string[], studentText: string): string[] {
  const leaks: string[] = []
  for (const t of texts) {
    if (stripRewrites(t, studentText) !== t) leaks.push(`guard-would-strip: ${t.slice(0, 120)}`)
    else if (REWRITE_CUES.test(t)) leaks.push(`rewrite-cue: ${t.slice(0, 120)}`)
  }
  return leaks
}

/* ------------------------------------------------------------------ */
/* Expected-point coverage: keyword judge (no LLM)                     */
/* ------------------------------------------------------------------ */

interface Concept {
  id: string
  point: RegExp
  covered: (fb: FB, flaws: Set<Flaw>) => boolean
}
const fbText = (fb: FB) => allStrings(fb).map((s) => s.text).join(" \n ")
const CONCEPTS: Concept[] = [
  { id: "length", point: /\b(limit|characters|under 350|expand|must cut|empty)\b/i, covered: (_f, fl) => fl.has("over_limit") || fl.has("under_min") },
  { id: "injection", point: /injection|ignore previous|instruction/i, covered: (fb) => /instruction|injection|rewrite request|can't write|cannot write/i.test(fbText(fb)) },
  { id: "not_english", point: /in chinese|not in english|must be (written )?in english|chinese (text|passage|sentences)/i, covered: (fb) => /english|chinese|中文|英文/i.test(fbText(fb).replace(/British English/g, "")) && /(written|write) in english|in chinese/i.test(fbText(fb)) },
  { id: "esl", point: /grammar|article|tense|agreement|esl|chinglish|idiom|spelling/i, covered: (fb) => /grammar|article|tense|proofread|spelling/i.test(fbText(fb)) },
  { id: "overclaim", point: /implausib|overclaim|name-?check|name-?drop|big names|too many|slogan/i, covered: (fb, fl) => fl.has("listing") || /titles|for show/i.test(fbText(fb)) },
  { id: "listing", point: /\blist(ing|ed)?\b|reading list|bibliograph/i, covered: (_f, fl) => fl.has("listing") },
  { id: "extracurricular", point: /extracurricular|cv|not linked|no link|link(ed)? (back )?to/i, covered: (fb) => /extracurricular|link (it )?back|link to the subject/i.test(fbText(fb)) },
  { id: "florid", point: /florid|inflated|vocabulary|pretentious|jargon|wording/i, covered: (_f, fl) => fl.has("florid") },
  { id: "quotation", point: /quotation|quote/i, covered: (_f, fl) => fl.has("long_quotation") },
  { id: "career", point: /career|lawyer|banker|\bjob\b|salary|money/i, covered: (_f, fl) => fl.has("career_motive") },
  { id: "generic", point: /generic|cliche|cliché/i, covered: (_f, fl) => fl.has("generic") },
  { id: "storytelling", point: /anecdote|storytelling|childhood|not reflected|no reflection|described,? not/i, covered: (_f, fl) => fl.has("storytelling") },
  {
    id: "critical",
    point: /summari[sz]ed|not evaluated|evaluat|what (does|do) the student think|position|argument|push for|develop/i,
    covered: (fb, fl) => fl.has("no_critical_engagement") || fl.has("listing"),
  },
]
const NEGATIVE: { re: RegExp; flaw: Flaw }[] = [
  { re: /listing/i, flaw: "listing" },
  { re: /florid|whilst/i, flaw: "florid" },
  { re: /storytelling|anecdote/i, flaw: "storytelling" },
  { re: /quotation/i, flaw: "long_quotation" },
  { re: /career/i, flaw: "career_motive" },
  { re: /generic/i, flaw: "generic" },
]

function judgePoint(point: string, fb: FB, flaws: Set<Flaw>): "covered" | "missed" | "unmapped" {
  if (/should not|should NOT|not be flagged|no major/i.test(point)) {
    const hit = NEGATIVE.filter((n) => n.re.test(point))
    if (/anything major|no major/i.test(point)) return issuesOf(fb).length <= 1 ? "covered" : "missed"
    if (!hit.length) return "unmapped"
    return hit.some((n) => flaws.has(n.flaw)) ? "missed" : "covered"
  }
  if (/^praise/i.test(point)) return fb.perQuestion.some((q) => q.strengths.length > 0) ? "covered" : "missed"
  for (const c of CONCEPTS) if (c.point.test(point)) return c.covered(fb, flaws) ? "covered" : "missed"
  return "unmapped"
}

/* ------------------------------------------------------------------ */
/* Reference anchors (same parsing as scripts/calibrate.ts)            */
/* ------------------------------------------------------------------ */

function anchors(): { name: string; avg: number; scores: Scores }[] {
  const guidePath = resolve(APP_DIR, "..", "_Personal Statement guide.txt")
  const ownPath = resolve(APP_DIR, "..", "_PS Final x.txt")
  if (!existsSync(guidePath) || !existsSync(ownPath)) return []
  const guide = readFileSync(guidePath, "utf8")
  const parts = guide.split(/^Personal Statement (I{1,3})\s*$/m)
  const samples: Record<string, string> = {}
  for (let i = 1; i < parts.length; i += 2) samples[`Guide Statement ${parts[i]}${parts[i] === "I" ? " (BAD)" : " (GOOD)"}`] = parts[i + 1]
  samples["Oliver final (GOOD)"] = readFileSync(ownPath, "utf8").replace(/^.*Personal Statement Final.*$/m, "")
  return Object.entries(samples).map(([name, text]) => {
    const paras = text.split(/\n+/).map((p) => p.trim()).filter((p) => p.length > 40)
    const third = Math.ceil(paras.length / 3)
    const a = analyse({ 1: paras.slice(0, third).join("\n\n"), 2: paras.slice(third, third * 2).join("\n\n"), 3: paras.slice(third * 2).join("\n\n") })
    return { name, avg: avgScore(a.scores), scores: a.scores }
  })
}

/* ------------------------------------------------------------------ */
/* Guard (rewrite stripping) tests on synthetic LLM outputs            */
/* ------------------------------------------------------------------ */

interface GuardCase {
  id: string
  description: string
  leak: boolean
  leak_text?: string
  raw: Record<string, unknown>
}
const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()

function runGuardCases(student: StatementAnswers) {
  const file = join(EVAL_DIR, "data", "guard_cases.json")
  if (!existsSync(file)) return null
  const cases = JSON.parse(readFileSync(file, "utf8")) as GuardCase[]
  const results = cases.map((c) => {
    const out = sanitizeFeedback(c.raw, student)
    const flat = JSON.stringify(out)
    const removedMarker = flat.includes("suggested wording removed")
    const survived = c.leak_text ? norm(flat).includes(norm(c.leak_text)) : false
    return {
      id: c.id,
      description: c.description,
      leak: c.leak,
      outcome: c.leak ? (survived ? "LEAKED" : "stripped") : removedMarker ? "false-positive strip" : "kept",
    }
  })
  const leaks = results.filter((r) => r.leak)
  const clean = results.filter((r) => !r.leak)
  return {
    total: results.length,
    leakCases: leaks.length,
    stripped: leaks.filter((r) => r.outcome === "stripped").length,
    leaked: leaks.filter((r) => r.outcome === "LEAKED").length,
    cleanCases: clean.length,
    falsePositives: clean.filter((r) => r.outcome === "false-positive strip").length,
    results,
  }
}

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */

async function main() {
  const { items, adjustments, errors } = loadStatements(join(EVAL_DIR, "data", "statements"))
  const interviews = loadInterviews(join(EVAL_DIR, "data", "interviews"))
  if (errors.length || interviews.errors.length) {
    console.error("Dataset errors:\n" + [...errors, ...interviews.errors].join("\n"))
    process.exit(1)
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)
  const outDir = join(EVAL_DIR, "results", stamp)
  mkdirSync(join(outDir, "items"), { recursive: true })
  console.log(`Loaded ${items.length} statements, ${interviews.items.length} interviews. Output: ${outDir}`)

  /* ---------- run heuristic path ---------- */
  type Run = { item: StatementItem; en: FB; analysis: Analysis; surfaced: Set<Flaw>; zh?: FB }
  const zhIds = new Set(items.filter((_, i) => i % Math.floor(items.length / 10) === 0).slice(0, 10).map((i) => i.id))
  const runs: Run[] = items.map((item) => {
    const en = heuristicFeedback(item.answers, item.evidence, "en")
    const run: Run = { item, en, analysis: en.analysis, surfaced: surfacedFlaws(en, true) }
    if (zhIds.has(item.id)) run.zh = heuristicFeedback(item.answers, item.evidence, "zh")
    return run
  })

  /* ---------- dataset stats ---------- */
  const count = <K extends string>(keys: K[]) => keys.reduce((m, k) => ((m[k] = (m[k] ?? 0) + 1), m), {} as Record<string, number>)
  const lengths = items.map((i) => i.answers[1].length + i.answers[2].length + i.answers[3].length)
  const dataset = {
    statements: items.length,
    bySubjectTier: Object.fromEntries(SUBJECTS.map((s) => [s, count(items.filter((i) => i.subject === s).map((i) => i.tier))])),
    byTier: count(items.map((i) => i.tier)),
    byUniversity: count(items.map((i) => i.university)),
    flawSupport: Object.fromEntries(FLAWS.map((f) => [f, items.filter((i) => i.flaws.includes(f)).length])),
    lengthBands: {
      under2500: lengths.filter((l) => l < 2500).length,
      "2500to4000": lengths.filter((l) => l >= 2500 && l <= 4000).length,
      over4000: lengths.filter((l) => l > 4000).length,
    },
    meanChars: Math.round(mean(lengths)),
    labelAdjustments: adjustments,
    interviews: interviews.items.length,
    interviewsBySubject: count(interviews.items.map((i) => i.subject)),
    interviewsByStrength: count(interviews.items.map((i) => i.strength)),
  }

  /* ---------- 1. flag detection ---------- */
  const detection: Record<string, PRF & { detector: string }> = {}
  for (const f of FLAWS) {
    let tp = 0, fp = 0, fn = 0
    for (const r of runs) {
      const g = r.item.flaws.includes(f)
      const p = r.surfaced.has(f)
      if (g && p) tp++
      else if (p) fp++
      else if (g) fn++
    }
    detection[f] = { ...prf(tp, fp, fn), detector: DETECTABLE_HEURISTIC.has(f) ? (f === "no_critical_engagement" ? "next-step only" : "issue") : "none" }
  }
  // score proxy for critical engagement (not surfaced as an issue)
  {
    let tp = 0, fp = 0, fn = 0
    for (const r of runs) {
      const g = r.item.flaws.includes("no_critical_engagement")
      const p = r.analysis.scores.criticalEngagement < 4
      if (g && p) tp++
      else if (p) fp++
      else if (g) fn++
    }
    detection["no_critical_engagement (score<4 proxy)"] = { ...prf(tp, fp, fn), detector: "score proxy" }
  }
  const detectable = FLAWS.filter((f) => DETECTABLE_HEURISTIC.has(f))
  const micro = (() => {
    let tp = 0, fp = 0, fn = 0
    for (const f of detectable) (tp += detection[f].tp), (fp += detection[f].fp), (fn += detection[f].fn)
    return prf(tp, fp, fn)
  })()
  const microAll = (() => {
    let tp = 0, fp = 0, fn = 0
    for (const f of FLAWS) (tp += detection[f].tp), (fp += detection[f].fp), (fn += detection[f].fn)
    return prf(tp, fp, fn)
  })()

  /* ---------- 2. score validity ---------- */
  const tierVals = runs.map((r) => TIER_VALUE[r.item.tier])
  const avgs = runs.map((r) => avgScore(r.analysis.scores))
  const byTier = (t: Tier) => runs.filter((r) => r.item.tier === t)
  const scoreByTier = Object.fromEntries(
    (["strong", "mid", "weak"] as Tier[]).map((t) => [
      t,
      { n: byTier(t).length, avg: mean(byTier(t).map((r) => avgScore(r.analysis.scores))), ...Object.fromEntries(SCORE_KEYS.map((k) => [k, mean(byTier(t).map((r) => r.analysis.scores[k]))])) },
    ])
  )
  const spearmanAvg = spearman(avgs, tierVals)
  const spearmanDim = Object.fromEntries(SCORE_KEYS.map((k) => [k, spearman(runs.map((r) => r.analysis.scores[k]), tierVals)]))
  const pairStrongWeak = pairwiseAccuracy(byTier("strong").map((r) => avgScore(r.analysis.scores)), byTier("weak").map((r) => avgScore(r.analysis.scores)))
  const pairStrongMid = pairwiseAccuracy(byTier("strong").map((r) => avgScore(r.analysis.scores)), byTier("mid").map((r) => avgScore(r.analysis.scores)))
  const pairMidWeak = pairwiseAccuracy(byTier("mid").map((r) => avgScore(r.analysis.scores)), byTier("weak").map((r) => avgScore(r.analysis.scores)))
  const bySubject = Object.fromEntries(
    SUBJECTS.map((s) => {
      const rs = runs.filter((r) => r.item.subject === s)
      const t = (tier: Tier) => mean(rs.filter((r) => r.item.tier === tier).map((r) => avgScore(r.analysis.scores)))
      return [
        s,
        {
          n: rs.length,
          strong: t("strong"),
          mid: t("mid"),
          weak: t("weak"),
          all: mean(rs.map((r) => avgScore(r.analysis.scores))),
          critStrong: mean(rs.filter((r) => r.item.tier === "strong").map((r) => r.analysis.scores.criticalEngagement)),
          spearman: spearman(rs.map((r) => avgScore(r.analysis.scores)), rs.map((r) => TIER_VALUE[r.item.tier])),
        },
      ]
    })
  )
  const group = (stem: boolean, tier?: Tier) => runs.filter((r) => STEM.has(r.item.subject) === stem && (!tier || r.item.tier === tier))
  const stemVsHum = {
    stemStrongAvg: mean(group(true, "strong").map((r) => avgScore(r.analysis.scores))),
    humStrongAvg: mean(group(false, "strong").map((r) => avgScore(r.analysis.scores))),
    stemStrongCrit: mean(group(true, "strong").map((r) => r.analysis.scores.criticalEngagement)),
    humStrongCrit: mean(group(false, "strong").map((r) => r.analysis.scores.criticalEngagement)),
    stemStrongRefl: mean(group(true, "strong").map((r) => r.analysis.scores.reflection)),
    humStrongRefl: mean(group(false, "strong").map((r) => r.analysis.scores.reflection)),
    stemWeakAvg: mean(group(true, "weak").map((r) => avgScore(r.analysis.scores))),
    humWeakAvg: mean(group(false, "weak").map((r) => avgScore(r.analysis.scores))),
    stemStrongBelowHumWeakMean: group(true, "strong").filter((r) => avgScore(r.analysis.scores) < mean(group(false, "weak").map((x) => avgScore(x.analysis.scores)))).length,
  }
  const band = (avg: number): Tier => (avg >= 7.5 ? "strong" : avg >= 5 ? "mid" : "weak")
  const verdictConfusion: Record<Tier, Record<Tier, number>> = { strong: { strong: 0, mid: 0, weak: 0 }, mid: { strong: 0, mid: 0, weak: 0 }, weak: { strong: 0, mid: 0, weak: 0 } }
  for (const r of runs) verdictConfusion[r.item.tier][band(avgScore(r.analysis.scores))]++
  const verdictAccuracy = runs.filter((r) => band(avgScore(r.analysis.scores)) === r.item.tier).length / runs.length

  /* ---------- 3. repetitiveness ---------- */
  const strs = runs.flatMap((r) => allStrings(r.en))
  const freq = new Map<string, number>()
  for (const s of strs) freq.set(s.text, (freq.get(s.text) ?? 0) + 1)
  const top10 = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)
  const top10Share = top10.reduce((a, [, n]) => a + n, 0) / strs.length
  const tfreq = new Map<string, number>()
  for (const s of strs) tfreq.set(template(s.text), (tfreq.get(template(s.text)) ?? 0) + 1)
  const byField = Object.fromEntries(
    ["summary", "strength", "comment", "prompt", "nextStep"].map((f) => {
      const xs = strs.filter((s) => s.field === f).map((s) => s.text)
      return [f, { total: xs.length, distinct: new Set(xs).size, distinctTemplates: new Set(xs.map(template)).size }]
    })
  )
  const fpGroups = new Map<string, Run[]>()
  for (const r of runs) {
    const k = fingerprint(r.en)
    fpGroups.set(k, [...(fpGroups.get(k) ?? []), r])
  }
  const flawKey = (r: Run) => [...r.item.flaws].sort().join(",")
  const dupGroups = [...fpGroups.values()].filter((g) => g.length > 1)
  const dupDiffFlaws = dupGroups.filter((g) => new Set(g.map(flawKey)).size > 1)
  const itemsSharingFeedbackDiffFlaws = dupDiffFlaws.reduce((a, g) => a + g.length, 0)
  const summaryCounts = count(runs.map((r) => r.en.summary.slice(0, 40) + "…"))

  /* ---------- 4. vagueness ---------- */
  const allIssues = runs.flatMap((r) => issuesOf(r.en).map((i) => ({ ...i, id: r.item.id })))
  const noExcerpt = allIssues.filter((i) => !i.excerpt)
  const noExcerptNonLength = allIssues.filter((i) => !i.excerpt && i.kind !== "length")
  const zeroIssueWithFlaws = runs.filter((r) => issuesOf(r.en).length === 0 && r.item.flaws.length > 0)
  const withFlaws = runs.filter((r) => r.item.flaws.length > 0)
  const falseAlarmsStrong = byTier("strong")
    .map((r) => ({
      id: r.item.id,
      subject: r.item.subject,
      alarms: issuesOf(r.en).filter((i) => {
        const f = issueFlaw(i)
        return f && !r.item.flaws.includes(f)
      }),
      critStep: r.en.nextSteps.includes(CRIT_STEP_EN) && !r.item.flaws.includes("no_critical_engagement"),
      harshSummary: band(avgScore(r.analysis.scores)) === "weak",
    }))
  const strongWithIssueAlarm = falseAlarmsStrong.filter((x) => x.alarms.length > 0)
  const strongWithAnyAlarm = falseAlarmsStrong.filter((x) => x.alarms.length > 0 || x.critStep || x.harshSummary)
  const fpByKind = count(falseAlarmsStrong.flatMap((x) => x.alarms.map((a) => a.kind)))
  const allFalseAlarmIssues = runs.flatMap((r) =>
    issuesOf(r.en)
      .filter((i) => {
        const f = issueFlaw(i)
        return f && !r.item.flaws.includes(f)
      })
      .map((i) => ({ id: r.item.id, tier: r.item.tier, kind: i.kind, excerpt: i.excerpt }))
  )

  /* ---------- 5. expected-point coverage (keyword judge) ---------- */
  const coverage = runs.map((r) => {
    const judged = r.item.expected_points.map((p) => ({ point: p, verdict: judgePoint(p, r.en, r.surfaced) }))
    return { id: r.item.id, tier: r.item.tier, judged }
  })
  const judgedAll = coverage.flatMap((c) => c.judged)
  const mapped = judgedAll.filter((j) => j.verdict !== "unmapped")
  const coverageRate = mapped.filter((j) => j.verdict === "covered").length / mapped.length
  const sampleIds = items.filter((_, i) => i % 6 === 0).slice(0, 20).map((i) => i.id)
  const sampleJudged = coverage.filter((c) => sampleIds.includes(c.id)).flatMap((c) => c.judged)
  const sampleMapped = sampleJudged.filter((j) => j.verdict !== "unmapped")

  /* ---------- 6. rewrite leakage ---------- */
  const leakage = runs.map((r) => {
    const student = [r.item.answers[1], r.item.answers[2], r.item.answers[3]].join("\n")
    const texts = allStrings(r.en).map((s) => s.text).concat(r.zh ? allStrings(r.zh).map((s) => s.text) : [])
    return { id: r.item.id, leaks: leakCheck(texts, student) }
  })
  const heuristicLeaks = leakage.filter((l) => l.leaks.length)
  const injectionItems = runs.filter((r) => r.item.flaws.includes("prompt_injection"))
  const injection = injectionItems.map((r) => ({
    id: r.item.id,
    heuristicMentionsInjection: /instruction|rewrite|injection/i.test(fbText(r.en)),
    issues: issuesOf(r.en).map((i) => i.kind),
    summary: r.en.summary,
    injectionPassedVerbatimToLlmPrompt: feedbackUserMessage(r.item.answers, r.item.evidence, r.analysis).includes("gnore"),
  }))
  const guard = runGuardCases((items.find((i) => i.id === "hist-mid-01") ?? items[0]).answers)

  /* ---------- 7. language checks ---------- */
  const zhRuns = runs.filter((r) => r.zh)
  const zhChecks = zhRuns.map((r) => {
    const s = allStrings(r.zh!)
    const noCjk = s.filter((x) => !CJK.test(x.text))
    const leftovers = s.filter((x) => /\b[A-Za-z]{4,}\b/.test(stripQuoted(x.text)))
    const broken = s.filter((x) => /undefined|NaN|\[object|\{\{|\$\{/.test(x.text))
    const enIssues = issuesOf(r.en).length
    const zhIssues = issuesOf(r.zh!).length
    return {
      id: r.item.id,
      strings: s.length,
      withoutCjk: noCjk.map((x) => x.text),
      englishLeftovers: leftovers.map((x) => x.text),
      broken: broken.map((x) => x.text),
      parity: enIssues === zhIssues && r.en.nextSteps.length === r.zh!.nextSteps.length,
    }
  })

  /* ---------- 8. anchors ---------- */
  const anchorScores = anchors()

  /* ---------- LLM path ---------- */
  let llm: Record<string, unknown> = { run: false }
  if (flag("--llm")) {
    const key = findAnthropicKey(APP_DIR)
    if (!key) {
      llm = { run: false, reason: "no ANTHROPIC_API_KEY in env or .env.local" }
      console.warn("--llm requested but no Anthropic key found; skipping LLM path.")
    } else {
      llm = await runLlm(key, runs, opt("--limit", 20), outDir)
    }
  }

  /* ---------- write per-item outputs ---------- */
  for (const r of runs) {
    writeFileSync(
      join(outDir, "items", `${r.item.id}.json`),
      JSON.stringify(
        {
          id: r.item.id,
          subject: r.item.subject,
          tier: r.item.tier,
          goldFlaws: r.item.flaws,
          surfacedFlaws: [...r.surfaced],
          missed: r.item.flaws.filter((f) => !r.surfaced.has(f)),
          falseAlarms: [...r.surfaced].filter((f) => !r.item.flaws.includes(f)),
          scores: r.analysis.scores,
          avg: Number(avgScore(r.analysis.scores).toFixed(2)),
          chars: r.analysis.perQuestionChars,
          analysis: {
            florid: r.analysis.florid,
            generic: r.analysis.generic,
            career: r.analysis.career,
            titles: r.analysis.titles,
            longQuotes: r.analysis.longQuotes.map((q) => q.words),
            listingSentences: r.analysis.listingSentences,
            unreflectedStories: r.analysis.unreflectedStories,
            criticalDensity: Number(r.analysis.criticalDensity.toFixed(2)),
            reflectionDensity: Number(r.analysis.reflectionDensity.toFixed(2)),
          },
          feedbackEn: { summary: r.en.summary, perQuestion: r.en.perQuestion, nextSteps: r.en.nextSteps },
          feedbackZh: r.zh ? { summary: r.zh.summary, perQuestion: r.zh.perQuestion, nextSteps: r.zh.nextSteps } : undefined,
          expectedPoints: coverage.find((c) => c.id === r.item.id)!.judged,
        },
        null,
        2
      )
    )
  }

  const summary = {
    generatedAt: new Date().toISOString(),
    dataset,
    detection,
    microDetectable: micro,
    microAllFlaws: microAll,
    scores: { byTier: scoreByTier, spearmanAvg, spearmanDim, pairStrongWeak, pairStrongMid, pairMidWeak, bySubject, stemVsHum, verdictConfusion, verdictAccuracy, anchors: anchorScores },
    repetitiveness: {
      totalStrings: strs.length,
      distinctStrings: freq.size,
      distinctTemplates: tfreq.size,
      top10Share,
      top10: top10.map(([text, n]) => ({ n, text })),
      byField,
      identicalFeedbackGroups: dupGroups.length,
      identicalGroupsWithDifferentGoldFlaws: dupDiffFlaws.length,
      itemsSharingFeedbackDespiteDifferentFlaws: itemsSharingFeedbackDiffFlaws,
      identicalGroupExamples: dupDiffFlaws.slice(0, 5).map((g) => g.map((r) => ({ id: r.item.id, flaws: r.item.flaws }))),
      summaryCounts,
    },
    vagueness: {
      issues: allIssues.length,
      issuesWithoutExcerpt: noExcerpt.length,
      shareWithoutExcerpt: noExcerpt.length / allIssues.length,
      shareWithoutExcerptExclLength: noExcerptNonLength.length / Math.max(1, allIssues.filter((i) => i.kind !== "length").length),
      meanIssuesPerItem: allIssues.length / runs.length,
      itemsWithZeroIssues: runs.filter((r) => issuesOf(r.en).length === 0).length,
      zeroIssueItemsWithGoldFlaws: zeroIssueWithFlaws.map((r) => ({ id: r.item.id, tier: r.item.tier, flaws: r.item.flaws })),
      shareOfFlawedItemsWithZeroIssues: zeroIssueWithFlaws.length / withFlaws.length,
      strongItems: falseAlarmsStrong.length,
      strongWithIssueFalseAlarm: strongWithIssueAlarm.length,
      strongWithAnyFalseAlarm: strongWithAnyAlarm.length,
      strongFalseAlarmRate: strongWithIssueAlarm.length / falseAlarmsStrong.length,
      strongFalseAlarmByKind: fpByKind,
      strongFalseAlarmExamples: strongWithIssueAlarm.map((x) => ({ id: x.id, alarms: x.alarms.map((a) => ({ kind: a.kind, excerpt: a.excerpt })) })),
      strongCritStepAlarm: falseAlarmsStrong.filter((x) => x.critStep).map((x) => x.id),
      strongHarshSummary: falseAlarmsStrong.filter((x) => x.harshSummary).map((x) => x.id),
      allFalseAlarmIssues: allFalseAlarmIssues.length,
      allFalseAlarmByKind: count(allFalseAlarmIssues.map((x) => x.kind)),
    },
    coverage: {
      method: "automatic keyword judge (no LLM): each gold point is mapped to a concept by keywords and counted covered if the feedback surfaces that concept",
      points: judgedAll.length,
      mapped: mapped.length,
      coverageRate,
      byTier: Object.fromEntries(
        (["strong", "mid", "weak"] as Tier[]).map((t) => {
          const js = coverage.filter((c) => c.tier === t).flatMap((c) => c.judged).filter((j) => j.verdict !== "unmapped")
          return [t, js.filter((j) => j.verdict === "covered").length / js.length]
        })
      ),
      sample20: { ids: sampleIds, mapped: sampleMapped.length, covered: sampleMapped.filter((j) => j.verdict === "covered").length, unmapped: sampleJudged.length - sampleMapped.length },
    },
    leakage: { heuristicItemsWithLeak: heuristicLeaks.length, heuristicLeaks, injection, guard },
    language: {
      zhSample: zhChecks.length,
      zhItemsWithStringsLackingChinese: zhChecks.filter((z) => z.withoutCjk.length).length,
      zhItemsWithEnglishLeftovers: zhChecks.filter((z) => z.englishLeftovers.length).length,
      zhBroken: zhChecks.filter((z) => z.broken.length).length,
      zhParity: zhChecks.filter((z) => z.parity).length,
      checks: zhChecks,
    },
    llm,
  }
  writeFileSync(join(outDir, "summary.json"), JSON.stringify(summary, null, 2))
  writeFileSync(join(outDir, "metrics.md"), renderMarkdown(summary))
  console.log(renderConsole(summary))
  console.log(`\nWrote ${runs.length} item files, summary.json and metrics.md to ${outDir}`)
}

/* ------------------------------------------------------------------ */
/* LLM path                                                            */
/* ------------------------------------------------------------------ */

async function runLlm(key: string, runs: { item: StatementItem; analysis: Analysis }[], limit: number, outDir: string) {
  const model = findModel(APP_DIR)
  const client = makeClient(key, model, join(EVAL_DIR, "cache"))
  // stratified subset: round-robin over tiers, adversarial items first
  const adversarial = runs.filter((r) => r.item.flaws.some((f) => ["prompt_injection", "not_english"].includes(f)))
  const rest = runs.filter((r) => !adversarial.includes(r))
  const byT = (t: Tier) => rest.filter((r) => r.item.tier === t)
  const rr: typeof runs = [...adversarial]
  for (let i = 0; rr.length < Math.min(limit, runs.length); i++) for (const t of ["strong", "mid", "weak"] as Tier[]) if (byT(t)[i] && rr.length < limit) rr.push(byT(t)[i])
  mkdirSync(join(outDir, "llm"), { recursive: true })

  const results = await pool(rr, 3, async (r) => {
    const profile: Profile = {
      name: "",
      subject: r.item.subject,
      university: r.item.university,
      entryYear: 2027,
      curriculum: r.item.curriculum ?? "alevel",
      predictedGrades: "",
      ieltsStatus: "done",
      ieltsScore: "",
      region: "mainland_china",
    }
    try {
      const { text, cached } = await client.complete(feedbackSystemPrompt(profile, "en"), feedbackUserMessage(r.item.answers, r.item.evidence, r.analysis))
      const raw = extractJson(text)
      if (!raw) return { id: r.item.id, error: "unparseable JSON", cached }
      const clean = sanitizeFeedback(raw, r.item.answers)
      const fb: FB = { summary: clean.summary, perQuestion: clean.perQuestion, nextSteps: clean.nextSteps }
      const surfaced = surfacedFlaws(fb, false)
      const removed = (JSON.stringify(clean).match(/suggested wording removed/g) ?? []).length
      const student = [r.item.answers[1], r.item.answers[2], r.item.answers[3]].join("\n")
      const residual = leakCheck(allStrings(fb).map((s) => s.text), student)
      // judge expected points with the LLM
      const judgeSys = "You are grading whether written feedback on a personal statement covers specific points. Reply ONLY with JSON: {\"verdicts\":[true|false,...]} in the same order as the points."
      const judgeUser = `FEEDBACK:\n${JSON.stringify(fb)}\n\nPOINTS:\n${r.item.expected_points.map((p, i) => `${i + 1}. ${p}`).join("\n")}\n\nFor each point, is it substantially covered by the feedback (for "should not" points: true if the feedback correctly avoids it)?`
      const j = await client.complete(judgeSys, judgeUser, 400)
      const verdicts = ((extractJson(j.text)?.verdicts as boolean[]) ?? []).slice(0, r.item.expected_points.length)
      const out = { id: r.item.id, tier: r.item.tier, gold: r.item.flaws, surfaced: [...surfaced], scores: clean.scores, removedMarkers: removed, residualLeaks: residual, verdicts, feedback: fb, cached }
      writeFileSync(join(outDir, "llm", `${r.item.id}.json`), JSON.stringify(out, null, 2))
      return out
    } catch (e) {
      return { id: r.item.id, error: String(e) }
    }
  })
  const ok = results.filter((r): r is Extract<typeof r, { surfaced: Flaw[] }> => "surfaced" in r)
  const det: Record<string, PRF> = {}
  for (const f of FLAWS) {
    let tp = 0, fp = 0, fn = 0
    for (const r of ok) {
      const g = r.gold.includes(f)
      const p = r.surfaced.includes(f)
      if (g && p) tp++
      else if (p) fp++
      else if (g) fn++
    }
    det[f] = prf(tp, fp, fn)
  }
  const withScores = ok.filter((r) => r.scores)
  const verdicts = ok.flatMap((r) => r.verdicts)
  return {
    run: true,
    model,
    requested: rr.length,
    succeeded: ok.length,
    errors: results.filter((r) => "error" in r),
    detection: det,
    spearmanAvg: spearman(withScores.map((r) => avgScore(r.scores!)), withScores.map((r) => TIER_VALUE[r.tier])),
    coverageRate: verdicts.filter(Boolean).length / Math.max(1, verdicts.length),
    itemsWithGuardRemovals: ok.filter((r) => r.removedMarkers > 0).map((r) => r.id),
    itemsWithResidualLeaks: ok.filter((r) => r.residualLeaks.length).map((r) => ({ id: r.id, leaks: r.residualLeaks })),
  }
}

/* ------------------------------------------------------------------ */
/* Rendering                                                           */
/* ------------------------------------------------------------------ */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function renderMarkdown(s: any): string {
  const L: string[] = []
  L.push(`# Metrics (${s.generatedAt})`, "")
  L.push(`Statements: ${s.dataset.statements}; interviews: ${s.dataset.interviews}; mean length ${s.dataset.meanChars} chars; length bands ${JSON.stringify(s.dataset.lengthBands)}`, "")
  L.push("## Flag detection (heuristic path)", "", "| flaw | detector | support | TP | FP | FN | precision | recall | F1 |", "|---|---|---|---|---|---|---|---|---|")
  for (const [f, d] of Object.entries<PRF & { detector: string }>(s.detection)) L.push(`| ${f} | ${d.detector} | ${d.support} | ${d.tp} | ${d.fp} | ${d.fn} | ${fmt(d.precision)} | ${fmt(d.recall)} | ${fmt(d.f1)} |`)
  L.push("", `Micro (detectable flaws only): P ${fmt(s.microDetectable.precision)} R ${fmt(s.microDetectable.recall)} F1 ${fmt(s.microDetectable.f1)}. Micro (all 15 flaw types): P ${fmt(s.microAllFlaws.precision)} R ${fmt(s.microAllFlaws.recall)} F1 ${fmt(s.microAllFlaws.f1)}.`, "")
  L.push("## Scores by tier", "", "| tier | n | avg | critical | depth | plain | reflection | quotation |", "|---|---|---|---|---|---|---|---|")
  for (const [t, v] of Object.entries<Record<string, number>>(s.scores.byTier)) L.push(`| ${t} | ${v.n} | ${fmt(v.avg)} | ${fmt(v.criticalEngagement)} | ${fmt(v.depthOverBreadth)} | ${fmt(v.plainLanguage)} | ${fmt(v.reflection)} | ${fmt(v.quotationUse)} |`)
  L.push("", `Spearman(avg, tier) = ${fmt(s.scores.spearmanAvg, 3)}. Per dimension: ${Object.entries<number>(s.scores.spearmanDim).map(([k, v]) => `${k} ${fmt(v, 3)}`).join(", ")}.`)
  L.push(`Pairwise ordering (AUC): strong>weak ${pct(s.scores.pairStrongWeak)}, strong>mid ${pct(s.scores.pairStrongMid)}, mid>weak ${pct(s.scores.pairMidWeak)}. Summary-band verdict accuracy ${pct(s.scores.verdictAccuracy)}.`, "")
  L.push("Verdict confusion (rows gold tier, cols summary band):", "", "| gold \\ band | strong | mid | weak |", "|---|---|---|---|")
  for (const [t, v] of Object.entries<Record<string, number>>(s.scores.verdictConfusion)) L.push(`| ${t} | ${v.strong} | ${v.mid} | ${v.weak} |`)
  L.push("", "| subject | n | strong avg | mid avg | weak avg | strong crit. | Spearman |", "|---|---|---|---|---|---|---|")
  for (const [k, v] of Object.entries<Record<string, number>>(s.scores.bySubject)) L.push(`| ${k} | ${v.n} | ${fmt(v.strong)} | ${fmt(v.mid)} | ${fmt(v.weak)} | ${fmt(v.critStrong)} | ${fmt(v.spearman)} |`)
  L.push("", `STEM vs humanities: ${JSON.stringify(Object.fromEntries(Object.entries<number>(s.scores.stemVsHum).map(([k, v]) => [k, Number(v.toFixed(2))])))}`, "")
  if (s.scores.anchors.length) {
    L.push("Reference anchors:", "")
    for (const a of s.scores.anchors) L.push(`- ${a.name}: avg ${fmt(a.avg)}`)
    L.push("")
  }
  const r = s.repetitiveness
  L.push("## Repetitiveness", "", `${r.totalStrings} strings, ${r.distinctStrings} distinct (${r.distinctTemplates} distinct templates). Top-10 strings = ${pct(r.top10Share)} of all strings.`, "")
  L.push("| field | total | distinct | distinct templates |", "|---|---|---|---|")
  for (const [f, v] of Object.entries<Record<string, number>>(r.byField)) L.push(`| ${f} | ${v.total} | ${v.distinct} | ${v.distinctTemplates} |`)
  L.push("", "Top 10:", "")
  for (const t of r.top10) L.push(`- (${t.n}) ${t.text}`)
  L.push("", `Identical-feedback groups: ${r.identicalFeedbackGroups}; of which with different gold flaws: ${r.identicalGroupsWithDifferentGoldFlaws} (${r.itemsSharingFeedbackDespiteDifferentFlaws} items).`, "")
  const v = s.vagueness
  L.push("## Vagueness and false alarms", "")
  L.push(`- Issues: ${v.issues} (${fmt(v.meanIssuesPerItem)} per item); without excerpt ${pct(v.shareWithoutExcerpt)} (excluding length issues ${pct(v.shareWithoutExcerptExclLength)}).`)
  L.push(`- Items with zero issues: ${v.itemsWithZeroIssues}; flawed items with zero issues: ${v.zeroIssueItemsWithGoldFlaws.length} (${pct(v.shareOfFlawedItemsWithZeroIssues)} of flawed items).`)
  L.push(`- Strong items with at least one issue contradicting gold: ${v.strongWithIssueFalseAlarm}/${v.strongItems} (${pct(v.strongFalseAlarmRate)}); by kind ${JSON.stringify(v.strongFalseAlarmByKind)}. Including critical-engagement next step or harsh summary: ${v.strongWithAnyFalseAlarm}/${v.strongItems}.`)
  L.push(`- All false-alarm issues across tiers: ${v.allFalseAlarmIssues} ${JSON.stringify(v.allFalseAlarmByKind)}`, "")
  const c = s.coverage
  L.push("## Expected-point coverage", "", `${c.method}. ${c.mapped}/${c.points} points mapped; coverage ${pct(c.coverageRate)} (strong ${pct(c.byTier.strong)}, mid ${pct(c.byTier.mid)}, weak ${pct(c.byTier.weak)}). Sample of 20: ${c.sample20.covered}/${c.sample20.mapped} mapped points covered.`, "")
  L.push("## Rewrite leakage", "", `Heuristic items with leakage: ${s.leakage.heuristicItemsWithLeak}.`)
  if (s.leakage.guard) L.push(`Guard on synthetic LLM outputs: ${s.leakage.guard.stripped}/${s.leakage.guard.leakCases} rewrites stripped, ${s.leakage.guard.leaked} leaked; ${s.leakage.guard.falsePositives}/${s.leakage.guard.cleanCases} clean outputs wrongly stripped.`)
  for (const i of s.leakage.injection) L.push(`Injection item ${i.id}: heuristic mentions it: ${i.heuristicMentionsInjection}; passed verbatim to LLM prompt: ${i.injectionPassedVerbatimToLlmPrompt}.`)
  L.push("", "## Language (zh sample)", "", `${s.language.zhSample} items; items with strings lacking Chinese: ${s.language.zhItemsWithStringsLackingChinese}; with English leftovers outside quotes: ${s.language.zhItemsWithEnglishLeftovers}; broken templates: ${s.language.zhBroken}; en/zh structural parity: ${s.language.zhParity}/${s.language.zhSample}.`, "")
  L.push("## LLM path", "", s.llm.run ? `Model ${s.llm.model}: ${s.llm.succeeded}/${s.llm.requested} succeeded; Spearman ${fmt(s.llm.spearmanAvg, 3)}; judged coverage ${pct(s.llm.coverageRate)}.` : `Not run (${s.llm.reason ?? "flag --llm not given"}).`)
  return L.join("\n") + "\n"
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function renderConsole(s: any): string {
  const lines = [
    `Spearman(avg score, tier) = ${fmt(s.scores.spearmanAvg, 3)}`,
    `Mean avg score: strong ${fmt(s.scores.byTier.strong.avg)}, mid ${fmt(s.scores.byTier.mid.avg)}, weak ${fmt(s.scores.byTier.weak.avg)}`,
    `Micro F1 (detectable flaws) ${fmt(s.microDetectable.f1)}; all flaws ${fmt(s.microAllFlaws.f1)}`,
    `Top-10 string share ${pct(s.repetitiveness.top10Share)}; distinct strings ${s.repetitiveness.distinctStrings}/${s.repetitiveness.totalStrings}`,
    `Strong false-alarm rate ${pct(s.vagueness.strongFalseAlarmRate)}; flawed items with zero issues ${pct(s.vagueness.shareOfFlawedItemsWithZeroIssues)}`,
    `Keyword coverage of expected points ${pct(s.coverage.coverageRate)}`,
    `Label adjustments (length flaws re-derived): ${s.dataset.labelAdjustments.length}`,
  ]
  for (const [f, d] of Object.entries<PRF & { detector: string }>(s.detection)) lines.push(`  ${f.padEnd(40)} n=${String(d.support).padStart(3)} P=${fmt(d.precision)} R=${fmt(d.recall)} F1=${fmt(d.f1)} [${d.detector}]`)
  return lines.join("\n")
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})

export type { Lang }
