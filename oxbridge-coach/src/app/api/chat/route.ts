import { stripRewrites } from "@/lib/ai/guard"
import { callModel, resolveProvider, type ModelMessage } from "@/lib/ai/providers"
import { parseAnswers, parseEvidence, parseLang, parseProfile, parseProvider } from "@/lib/ai/validate"
import { demoCoach } from "@/lib/coach/demo"
import { EMPTY_MODEL, extractMemory, sanitizeMemory } from "@/lib/coach/memory"
import { MODE_MAP } from "@/lib/coach/modes"
import { coachSystemPromptV2, type CoachRequestContext } from "@/lib/coach/prompt"
import { clientIp, LIMITS, rateLimit, takeAiBudget, tooMany } from "@/lib/rate-limit"
import type { CoachMode, LibraryItem, StudentModel } from "@/lib/types"

function parseModel(v: unknown): StudentModel {
  if (!v || typeof v !== "object") return EMPTY_MODEL
  const m = v as Partial<StudentModel>
  const arr = <T,>(x: unknown, n: number) => (Array.isArray(x) ? (x.slice(-n) as T[]) : [])
  return {
    sparks: m.sparks && typeof m.sparks === "object" ? (m.sparks as StudentModel["sparks"]) : {},
    interests: arr(m.interests, 30),
    threads: arr(m.threads, 12),
    commitments: arr(m.commitments, 30),
    observations: arr(m.observations, 30),
    prefers: arr(m.prefers, 5),
    weeklyHours: Math.max(1, Math.min(40, Number(m.weeklyHours) || 4)),
    lastCheckIn: Number(m.lastCheckIn) || undefined,
  }
}

function parseLibrary(v: unknown): LibraryItem[] {
  return Array.isArray(v) ? (v.slice(0, 40) as LibraryItem[]).filter((l) => l && typeof l.id === "string") : []
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  const profile = parseProfile(body?.profile)
  if (!profile) return Response.json({ error: "Missing or invalid profile" }, { status: 400 })
  if (!rateLimit(`chat:${clientIp(request)}`, LIMITS.chat.limit, LIMITS.chat.windowMs)) return tooMany()

  const lang = parseLang(body?.lang)
  const mode = (MODE_MAP.has(body?.mode as CoachMode) ? body!.mode : "open") as CoachMode
  const sessionId = typeof body?.sessionId === "string" ? body.sessionId.slice(0, 40) : "session"
  const messages: ModelMessage[] = (Array.isArray(body?.messages) ? (body!.messages as Record<string, unknown>[]) : [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-20)
    .map((m) => ({ role: m.role as ModelMessage["role"], content: String(m.content).slice(0, 4000) }))

  const ctx: CoachRequestContext = {
    model: parseModel(body?.model),
    library: parseLibrary(body?.library),
    evidence: parseEvidence(body?.evidence),
    statement: parseAnswers(body?.statement),
    mode,
    focus: typeof body?.focus === "string" ? body.focus.slice(0, 80) : undefined,
  }

  let provider = resolveProvider(parseProvider(body?.provider))
  if (provider !== "demo" && !takeAiBudget()) provider = "demo"

  const demo = (note?: string) => {
    const out = demoCoach(profile, ctx, lang, messages, sessionId)
    return Response.json({ reply: out.reply, memory: out.memory, provider: "demo", note })
  }
  if (provider === "demo") return demo()

  // The model needs a user turn first; a session opener is requested with a stage direction.
  const opener = `(Stage direction, not from the student: they have just opened a new "${MODE_MAP.get(mode)!.en}" session. Open it as their tutor, in character, using what you know about them. Keep it short and end with one question.)`
  const convo: ModelMessage[] = messages[0]?.role === "user" ? messages : [{ role: "user", content: opener }, ...messages]

  try {
    const text = await callModel({ provider, system: coachSystemPromptV2(profile, ctx, lang), messages: convo, maxTokens: 1000 })
    const { reply, memory } = extractMemory(text)
    const studentText = [ctx.statement[1], ctx.statement[2], ctx.statement[3]].join("\n")
    return Response.json({ reply: stripRewrites(reply, studentText), memory: sanitizeMemory(memory), provider })
  } catch (err) {
    console.error("[chat]", err)
    return demo("provider-failed")
  }
}
