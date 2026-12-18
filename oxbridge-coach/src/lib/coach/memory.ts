import { CATALOG_MAP } from "../discovery/catalog"
import { TAG_MAP } from "../discovery/tags"
import type { MemoryUpdate, Observation, StudentModel } from "../types"
import { uid } from "../utils"

export const EMPTY_MODEL: StudentModel = {
  sparks: {},
  interests: [],
  threads: [],
  commitments: [],
  observations: [],
  prefers: [],
  weeklyHours: 4,
}

const KINDS: Observation["kind"][] = ["strength", "gap", "misconception", "preference", "fact"]
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "")

/** Validate a memory object coming from a model or the network. Unknown fields are dropped. */
export function sanitizeMemory(raw: unknown): MemoryUpdate | undefined {
  if (!raw || typeof raw !== "object") return undefined
  const r = raw as Record<string, unknown>
  const arr = (v: unknown, n: number) => (Array.isArray(v) ? v.slice(0, n) : [])
  const out: MemoryUpdate = {
    interests: arr(r.interests, 3)
      .map((i: Record<string, unknown>) => ({
        label: str(i?.label, 60),
        strength: Math.max(1, Math.min(5, Math.round(Number(i?.strength) || 3))),
        evidence: str(i?.evidence, 200),
      }))
      .filter((i) => i.label),
    threads: arr(r.threads, 2)
      .map((t: Record<string, unknown>) => ({
        title: str(t?.title, 80),
        question: str(t?.question, 220),
        why: str(t?.why, 300),
        tags: arr(t?.tags, 4).map(String).filter((tag) => TAG_MAP.has(tag)),
      }))
      .filter((t) => t.title && t.question),
    commitments: arr(r.commitments, 2)
      .map((c: Record<string, unknown>) => ({
        text: str(c?.text, 200),
        dueInDays: Math.max(1, Math.min(30, Math.round(Number(c?.dueInDays) || 7))),
      }))
      .filter((c) => c.text),
    observations: arr(r.observations, 3)
      .map((o: Record<string, unknown>) => ({
        kind: (KINDS.includes(o?.kind as Observation["kind"]) ? o.kind : "fact") as Observation["kind"],
        text: str(o?.text, 200),
      }))
      .filter((o) => o.text),
    recommend: arr(r.recommend, 3).map(String).filter((id) => CATALOG_MAP.has(id)),
    completed: arr(r.completed, 5).map(String),
  }
  const empty = Object.values(out).every((v) => !v || (Array.isArray(v) && v.length === 0))
  return empty ? undefined : out
}

/** Split a model reply into visible text and the trailing <memory>{…}</memory> block. */
export function extractMemory(text: string): { reply: string; memory?: MemoryUpdate } {
  const m = text.match(/<memory>([\s\S]*?)<\/memory>/i)
  const reply = text.replace(/<memory>[\s\S]*?(<\/memory>|$)/gi, "").trim()
  if (!m) return { reply }
  try {
    return { reply, memory: sanitizeMemory(JSON.parse(m[1].trim())) }
  } catch {
    return { reply }
  }
}

const same = (a: string, b: string) => a.toLowerCase().replace(/\W+/g, " ").trim() === b.toLowerCase().replace(/\W+/g, " ").trim()

function isoInDays(days: number, now: Date) {
  const d = new Date(now)
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Merge an update into the model. Returns the ids created so the change can be undone. */
export function applyMemory(model: StudentModel, update: MemoryUpdate, now = new Date()): { model: StudentModel; created: string[] } {
  const created: string[] = []
  const t = now.getTime()
  const next: StudentModel = {
    ...model,
    interests: [...model.interests],
    threads: [...model.threads],
    commitments: [...model.commitments],
    observations: [...model.observations],
  }

  for (const i of update.interests ?? []) {
    const idx = next.interests.findIndex((x) => same(x.label, i.label))
    if (idx >= 0) {
      next.interests[idx] = { ...next.interests[idx], strength: Math.max(next.interests[idx].strength, i.strength ?? 3) }
      continue
    }
    const id = uid()
    created.push(id)
    next.interests.push({ id, label: i.label, strength: i.strength ?? 3, evidence: i.evidence ?? "", source: "coach", createdAt: t })
  }
  for (const th of update.threads ?? []) {
    if (next.threads.some((x) => same(x.title, th.title))) continue
    const id = uid()
    created.push(id)
    next.threads.push({ id, title: th.title, question: th.question, why: th.why ?? "", tags: th.tags ?? [], status: "active", createdAt: t })
  }
  for (const c of update.commitments ?? []) {
    if (next.commitments.some((x) => x.status === "open" && same(x.text, c.text))) continue
    const id = uid()
    created.push(id)
    next.commitments.push({ id, text: c.text, due: isoInDays(c.dueInDays ?? 7, now), status: "open", createdAt: t })
  }
  for (const o of update.observations ?? []) {
    if (next.observations.some((x) => same(x.text, o.text))) continue
    const id = uid()
    created.push(id)
    next.observations.push({ id, kind: o.kind, text: o.text, createdAt: t })
  }
  if (update.completed?.length) {
    const done = new Set(update.completed)
    next.commitments = next.commitments.map((c) => (done.has(c.id) ? { ...c, status: "done" as const } : c))
  }
  // Keep the model small enough to send with every request.
  next.observations = next.observations.slice(-30)
  next.commitments = next.commitments.slice(-40)
  return { model: next, created }
}

export function undoMemory(model: StudentModel, ids: string[]): StudentModel {
  const drop = new Set(ids)
  return {
    ...model,
    interests: model.interests.filter((x) => !drop.has(x.id)),
    threads: model.threads.filter((x) => !drop.has(x.id)),
    commitments: model.commitments.filter((x) => !drop.has(x.id)),
    observations: model.observations.filter((x) => !drop.has(x.id)),
  }
}
