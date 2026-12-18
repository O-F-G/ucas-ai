import type { LibraryItem, Profile, StudentModel, SubjectId, Thread } from "../types"
import { CATALOG, type Resource } from "./catalog"
import { SPARKS } from "./sparks"
import { TAG_MAP, TAGS } from "./tags"

type Bi = { en: string; zh: string }

const REACTION_WEIGHT = { hooked: 3, interesting: 1.5, disagree: 2, meh: -1 } as const

/** Interest weight per tag, from spark reactions, stated interests and active threads. */
export function tagWeights(model: StudentModel, subject: SubjectId): Map<string, number> {
  const w = new Map<string, number>()
  const add = (tag: string, v: number) => w.set(tag, (w.get(tag) ?? 0) + v)

  for (const t of TAGS) if (t.subjects[0] === subject) add(t.id, 0.4)
  for (const [sparkId, reaction] of Object.entries(model.sparks)) {
    const spark = SPARKS.find((s) => s.id === sparkId)
    spark?.tags.forEach((tag) => add(tag, REACTION_WEIGHT[reaction]))
  }
  for (const i of model.interests) {
    const label = i.label.toLowerCase().trim()
    if (label.length < 3) continue
    for (const t of TAGS) {
      if (label.includes(t.en.toLowerCase()) || label.includes(t.zh) || t.en.toLowerCase().includes(label)) add(t.id, i.strength * 0.8)
    }
  }
  for (const th of model.threads) if (th.status === "active") th.tags.forEach((tag) => add(tag, 3))
  return w
}

export interface WeightedTag {
  id: string
  weight: number
  en: string
  zh: string
}

export function interestProfile(model: StudentModel, subject: SubjectId, limit = 8): WeightedTag[] {
  return [...tagWeights(model, subject).entries()]
    .filter(([, v]) => v >= 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id, weight]) => ({ id, weight, en: TAG_MAP.get(id)?.en ?? id, zh: TAG_MAP.get(id)?.zh ?? id }))
}

export interface SuggestedThread {
  tag: string
  title: Bi
  question: Bi
  /** The sparks that led here, for "because you…". */
  because: string[]
}

export function suggestThreads(model: StudentModel, subject: SubjectId, limit = 3): SuggestedThread[] {
  const taken = new Set(model.threads.flatMap((t) => t.tags))
  return interestProfile(model, subject, 12)
    .filter((t) => t.weight >= 2 && !taken.has(t.id))
    .slice(0, limit)
    .map((t) => {
      const def = TAG_MAP.get(t.id)!
      const because = Object.entries(model.sparks)
        .filter(([, r]) => r === "hooked" || r === "disagree" || r === "interesting")
        .map(([id]) => SPARKS.find((s) => s.id === id))
        .filter((s) => s?.tags.includes(t.id))
        .map((s) => s!.id)
      return {
        tag: t.id,
        title: { en: def.thread.en, zh: def.thread.zh },
        question: { en: def.thread.qEn, zh: def.thread.qZh },
        because,
      }
    })
}

export interface Recommendation {
  resource: Resource
  score: number
  reason: Bi
}

interface RecOptions {
  thread?: Thread
  types?: Resource["type"][]
  limit?: number
  exclude?: Set<string>
}

/** Rank catalogue resources for this student. Deterministic, explainable, and runs anywhere. */
export function recommend(model: StudentModel, library: LibraryItem[], profile: Profile, opts: RecOptions = {}): Recommendation[] {
  const weights = tagWeights(model, profile.subject)
  const owned = new Set(library.map((l) => l.id))
  const finished = library.filter((l) => l.status === "finished").length
  const targetLevel = finished < 2 ? 1.3 : finished < 5 ? 2 : 2.6
  const activeThreads = model.threads.filter((t) => t.status === "active")
  const planned = model.commitments.filter((c) => c.status !== "dropped").map((c) => c.text.toLowerCase())

  const scored = CATALOG.filter((r) => !owned.has(r.id) && !opts.exclude?.has(r.id))
    .filter((r) => !planned.some((text) => text.includes(r.title.toLowerCase())))
    .filter((r) => !opts.types || opts.types.includes(r.type))
    .filter((r) => r.subjects.includes(profile.subject) || r.tags.some((t) => (weights.get(t) ?? 0) >= 3))
    .map((r) => {
      let score = r.subjects[0] === profile.subject ? 1.5 : r.subjects.includes(profile.subject) ? 0.8 : 0
      let bestTag = ""
      let bestTagW = 0
      for (const tag of r.tags) {
        const v = weights.get(tag) ?? 0
        score += v
        if (v > bestTagW) {
          bestTagW = v
          bestTag = tag
        }
      }
      if (opts.thread) score += r.tags.filter((t) => opts.thread!.tags.includes(t)).length * 4
      score -= Math.abs(r.level - targetLevel) * 1.2
      if (model.prefers.includes("problems") && (r.type === "problems" || r.type === "competition")) score += 1.5
      if (model.prefers.includes("watching") && (r.type === "watch" || r.type === "course")) score += 1.5
      if (model.prefers.includes("reading") && r.type === "book") score += 1
      if (model.weeklyHours > 0 && r.hours > model.weeklyHours * 4) score -= 1
      return { resource: r, score, reason: explain(r, bestTag, activeThreads, model, targetLevel) }
    })
    .sort((a, b) => b.score - a.score)

  // Light diversity: don't let one type dominate the top of the list.
  const out: Recommendation[] = []
  const typeCount = new Map<string, number>()
  for (const rec of scored) {
    const n = typeCount.get(rec.resource.type) ?? 0
    if (n >= 3 && out.length < 6) continue
    typeCount.set(rec.resource.type, n + 1)
    out.push(rec)
    if (out.length >= (opts.limit ?? 12)) break
  }
  return out
}

function explain(r: Resource, bestTag: string, threads: Thread[], model: StudentModel, targetLevel: number): Bi {
  const thread = threads.find((t) => r.tags.some((tag) => t.tags.includes(tag)))
  if (thread) {
    const angle = TAG_MAP.get(r.tags.find((tag) => !thread.tags.includes(tag)) ?? "")
    return angle
      ? { en: `Feeds your thread “${thread.title}” from another angle: ${angle.en}.`, zh: `从“${angle.zh}”的角度推进你的主线“${thread.title}”。` }
      : { en: `Goes straight to the heart of your thread “${thread.title}”.`, zh: `直指你的主线“${thread.title}”的核心。` }
  }
  const spark = Object.entries(model.sparks)
    .filter(([, v]) => v === "hooked" || v === "disagree")
    .map(([id]) => SPARKS.find((s) => s.id === id))
    .find((s) => s?.tags.includes(bestTag))
  if (spark) {
    const verb = model.sparks[spark.id] === "disagree" ? { en: "pushed back on", zh: "反驳了" } : { en: "were hooked by", zh: "被吸引于" }
    return { en: `Because you ${verb.en}: “${spark.en}”`, zh: `因为你${verb.zh}：“${spark.zh}”` }
  }
  const tag = TAG_MAP.get(bestTag)
  if (tag) return { en: `Matches your interest in ${tag.en}.`, zh: `契合你对“${tag.zh}”的兴趣。` }
  if (r.level < targetLevel) return { en: "A gentle, well-loved place to start.", zh: "一个温和、广受好评的起点。" }
  return { en: "A respected core text for your subject.", zh: "本专业备受推崇的核心读物。" }
}
