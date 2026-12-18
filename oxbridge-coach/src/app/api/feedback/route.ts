import { sanitizeFeedback } from "@/lib/ai/guard"
import { scoreWithJev } from "@/lib/ai/jev"
import { feedbackSystemPrompt, feedbackUserMessage } from "@/lib/ai/prompts"
import { callModel, extractJson, resolveProvider } from "@/lib/ai/providers"
import { parseAnswers, parseEvidence, parseLang, parseProfile, parseProvider } from "@/lib/ai/validate"
import { heuristicFeedback } from "@/lib/heuristics"
import { clientIp, LIMITS, rateLimit, takeAiBudget, tooMany } from "@/lib/rate-limit"
import { getSubject } from "@/lib/subjects"
import type { Feedback } from "@/lib/types"

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  const profile = parseProfile(body?.profile)
  if (!profile) return Response.json({ error: "Missing or invalid profile" }, { status: 400 })

  if (!rateLimit(`feedback:${clientIp(request)}`, LIMITS.feedback.limit, LIMITS.feedback.windowMs)) return tooMany()

  const answers = parseAnswers(body?.answers)
  const evidence = parseEvidence(body?.evidence)
  const lang = parseLang(body?.lang)
  let provider = resolveProvider(parseProvider(body?.provider))
  if (provider !== "demo" && !takeAiBudget()) provider = "demo"
  const statement = [answers[1], answers[2], answers[3]].join("\n\n").trim()
  if (statement.length < 50) return Response.json({ error: "Statement too short" }, { status: 400 })

  const local = heuristicFeedback(answers, evidence, lang)
  const jevScores = body?.useJev ? await scoreWithJev(statement, getSubject(profile.subject).en) : null

  const base: Feedback = {
    summary: local.summary,
    scores: jevScores ?? local.analysis.scores,
    scoreSource: jevScores ? "jev" : "heuristic",
    perQuestion: local.perQuestion,
    nextSteps: local.nextSteps,
    provider: "demo",
    generatedAt: Date.now(),
    note: body?.useJev && !jevScores ? "jev-fallback" : undefined,
  }

  if (provider === "demo") return Response.json(base)

  try {
    const text = await callModel({
      provider,
      system: feedbackSystemPrompt(profile, lang),
      messages: [{ role: "user", content: feedbackUserMessage(answers, evidence, local.analysis) }],
      json: true,
      maxTokens: 2500,
    })
    const raw = extractJson<Record<string, unknown>>(text)
    if (!raw) throw new Error("Model did not return JSON")
    const clean = sanitizeFeedback(raw, answers)
    const feedback: Feedback = {
      ...base,
      summary: clean.summary || base.summary,
      perQuestion: clean.perQuestion.map((q, i) => ({
        ...q,
        issues: [...q.issues, ...base.perQuestion[i].issues.filter((x) => x.kind === "length")],
      })),
      nextSteps: clean.nextSteps.length ? clean.nextSteps : base.nextSteps,
      scores: jevScores ?? clean.scores ?? base.scores,
      scoreSource: jevScores ? "jev" : clean.scores ? "llm" : "heuristic",
      provider,
    }
    return Response.json(feedback)
  } catch (err) {
    console.error("[feedback]", err)
    return Response.json({ ...base, note: "provider-failed" })
  }
}
