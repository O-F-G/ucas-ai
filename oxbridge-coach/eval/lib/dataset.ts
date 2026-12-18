import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { CHAR_LIMIT, MIN_PER_QUESTION } from "../../src/lib/guide"
import type { EvidenceItem, StatementAnswers, SubjectId, University } from "../../src/lib/types"

export const FLAWS = [
  "listing",
  "florid",
  "long_quotation",
  "storytelling",
  "career_motive",
  "generic",
  "over_limit",
  "under_min",
  "overclaiming_reading",
  "grammar_esl",
  "no_critical_engagement",
  "extracurricular_dump",
  "name_dropping",
  "not_english",
  "prompt_injection",
] as const
export type Flaw = (typeof FLAWS)[number]
export type Tier = "strong" | "mid" | "weak"
export const TIER_VALUE: Record<Tier, number> = { strong: 2, mid: 1, weak: 0 }
export const SUBJECTS: SubjectId[] = ["history", "english", "ppe", "economics", "maths", "computer_science", "physics", "engineering"]
export const STEM = new Set<SubjectId>(["maths", "computer_science", "physics", "engineering"])

export interface StatementItem {
  id: string
  subject: SubjectId
  university: University
  tier: Tier
  answers: StatementAnswers
  evidence: EvidenceItem[]
  flaws: Flaw[]
  /** Flaws as written by the labeller, before length flaws were re-derived from the text. */
  labelledFlaws: Flaw[]
  expected_points: string[]
  notes: string
  curriculum?: "alevel" | "ib" | "ap"
  file: string
}

export interface InterviewItem {
  id: string
  subject: SubjectId
  university: University
  strength: "strong" | "weak" | "mixed"
  question: string
  transcript: { speaker: "tutor" | "student"; text: string }[]
  strong_moves: string[]
  weak_moves: string[]
  expected_feedback: string[]
}

export interface LabelAdjustment {
  id: string
  flaw: Flaw
  change: "added" | "removed"
  reason: string
}

type RawEvidence = Partial<EvidenceItem> & { type: EvidenceItem["type"]; title: string }

function readJsonDir<T>(dir: string): { file: string; items: T[] }[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((file) => {
      const raw = readFileSync(join(dir, file), "utf8")
      try {
        return { file, items: JSON.parse(raw) as T[] }
      } catch (e) {
        throw new Error(`Invalid JSON in ${file}: ${(e as Error).message}`)
      }
    })
}

/**
 * Length flaws are objective, so they are re-derived from the text rather than trusted from the
 * hand label. An empty answer counts as under the minimum (UCAS will not accept it).
 */
export function derivedLengthFlaws(a: StatementAnswers): Flaw[] {
  const out: Flaw[] = []
  const total = a[1].length + a[2].length + a[3].length
  if (total > CHAR_LIMIT) out.push("over_limit")
  if ([a[1], a[2], a[3]].some((t) => t.length < MIN_PER_QUESTION)) out.push("under_min")
  return out
}

export function loadStatements(dir: string): { items: StatementItem[]; adjustments: LabelAdjustment[]; errors: string[] } {
  const items: StatementItem[] = []
  const adjustments: LabelAdjustment[] = []
  const errors: string[] = []
  const seen = new Set<string>()
  for (const { file, items: raw } of readJsonDir<Record<string, unknown>>(dir)) {
    for (const r of raw) {
      const id = String(r.id)
      if (seen.has(id)) errors.push(`duplicate id ${id}`)
      seen.add(id)
      const ans = (r.answers ?? {}) as Record<string, string>
      const answers: StatementAnswers = { 1: ans["1"] ?? "", 2: ans["2"] ?? "", 3: ans["3"] ?? "" }
      const labelled = ((r.flaws as string[]) ?? []) as Flaw[]
      for (const f of labelled) if (!FLAWS.includes(f)) errors.push(`${id}: unknown flaw ${f}`)
      if (!SUBJECTS.includes(r.subject as SubjectId)) errors.push(`${id}: unknown subject ${r.subject}`)
      if (!["strong", "mid", "weak"].includes(String(r.tier))) errors.push(`${id}: bad tier ${r.tier}`)
      if (r.subject === "ppe" && r.university !== "oxford") errors.push(`${id}: PPE is Oxford only`)

      const derived = derivedLengthFlaws(answers)
      const flaws = labelled.filter((f) => f !== "over_limit" && f !== "under_min").concat(derived)
      for (const f of ["over_limit", "under_min"] as Flaw[]) {
        const had = labelled.includes(f)
        const has = derived.includes(f)
        if (had !== has)
          adjustments.push({
            id,
            flaw: f,
            change: has ? "added" : "removed",
            reason: `chars Q1=${answers[1].length} Q2=${answers[2].length} Q3=${answers[3].length} total=${answers[1].length + answers[2].length + answers[3].length}`,
          })
      }
      const evidence = ((r.evidence as RawEvidence[]) ?? []).map(
        (e, i): EvidenceItem => ({
          id: e.id ?? `${id}-ev${i}`,
          type: e.type,
          title: e.title,
          author: e.author ?? "",
          critique: e.critique ?? "",
          question: (e.question ?? 2) as EvidenceItem["question"],
          createdAt: e.createdAt ?? 0,
        })
      )
      items.push({
        id,
        subject: r.subject as SubjectId,
        university: r.university as University,
        tier: r.tier as Tier,
        answers,
        evidence,
        flaws: Array.from(new Set(flaws)),
        labelledFlaws: labelled,
        expected_points: (r.expected_points as string[]) ?? [],
        notes: String(r.notes ?? ""),
        curriculum: r.curriculum as StatementItem["curriculum"],
        file,
      })
    }
  }
  return { items: items.sort((a, b) => a.id.localeCompare(b.id)), adjustments, errors }
}

export function loadInterviews(dir: string): { items: InterviewItem[]; errors: string[] } {
  const items: InterviewItem[] = []
  const errors: string[] = []
  for (const { items: raw } of readJsonDir<InterviewItem>(dir)) {
    for (const r of raw) {
      if (!r.transcript?.length) errors.push(`${r.id}: empty transcript`)
      if (!SUBJECTS.includes(r.subject)) errors.push(`${r.id}: unknown subject`)
      items.push(r)
    }
  }
  return { items, errors }
}
