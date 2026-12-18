import "server-only"
import type { ScoreKey, Scores } from "../types"

/**
 * Jev (TypeSafe AI) typed scoring: one POST returns calibrated "score" answers, which we map to 0–10.
 * Docs: https://www.jevtypesafeai.com/how-to-use
 */

const QUESTIONS: Record<ScoreKey, { instructions: string; criteria: string[] }> = {
  criticalEngagement: {
    instructions:
      "How critically does this university personal statement engage with the books, sources or projects it mentions? Critical engagement means weighing arguments, disagreeing with reasons, identifying strengths and weaknesses, or comparing interpretations.",
    criteria: [
      "Only mentions or summarises works; no judgement of its own",
      "Occasional mild opinions, mostly summary",
      "Some real evaluation of at least one work",
      "Consistently weighs and judges arguments with reasons",
      "Sharp, independent judgements that compare and challenge arguments throughout",
    ],
  },
  depthOverBreadth: {
    instructions:
      "Does the statement engage deeply with a few works, or list many works superficially like an annotated bibliography?",
    criteria: [
      "A reading list: many titles named with little said about each",
      "Several titles, mostly shallow",
      "A mix of depth and name-checking",
      "Mostly a few works discussed in depth",
      "Two or three works explored in real depth; nothing is name-dropped",
    ],
  },
  plainLanguage: {
    instructions:
      "Is the prose clear, precise and plain, or does it use florid, pretentious vocabulary (e.g. 'myriad', 'heretofore', 'delve', 'multifaceted') and clichés to sound clever?",
    criteria: [
      "Heavily florid or clichéd throughout",
      "Frequent pretentious words or clichés",
      "Occasional florid phrasing",
      "Mostly plain and precise",
      "Consistently clear, precise and unpretentious",
    ],
  },
  reflection: {
    instructions:
      "When the statement mentions experiences or anecdotes, does it reflect on what they changed in the writer's thinking, or does it just tell stories?",
    criteria: [
      "Storytelling with no reflection",
      "Mostly narrative, little reflection",
      "Some reflection, some unreflected narrative",
      "Experiences are usually turned into insight",
      "Every experience is used to show how the writer's thinking developed",
    ],
  },
  quotationUse: {
    instructions:
      "How much of the statement is spent quoting other people rather than expressing the writer's own ideas? Long quotations are bad; short quotations the writer then analyses are acceptable.",
    criteria: [
      "Long quotations dominate",
      "At least one long quotation not analysed",
      "Some quotation, partly analysed",
      "Little quotation, used purposefully",
      "Essentially all in the writer's own words",
    ],
  },
}

export function jevConfigured() {
  return Boolean(process.env.TYPESAFE_API_KEY)
}

interface JevResponse {
  answers?: Record<string, { type: string; score?: number; legend?: unknown[] }>
}

export async function scoreWithJev(statement: string, subject: string): Promise<Scores | null> {
  const key = process.env.TYPESAFE_API_KEY
  if (!key) return null
  const url = process.env.JEV_API_URL || "https://api.typesafe.ai/v1/systemone"
  try {
    const res = await fetch(url, {
      method: "POST",
      signal: AbortSignal.timeout(Number(process.env.JEV_TIMEOUT_MS || 8000)),
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: process.env.JEV_MODEL || "jev-latest",
        state: { subject, personal_statement: statement },
        questions: Object.fromEntries(
          Object.entries(QUESTIONS).map(([k, q]) => [k, { type: "score", instructions: q.instructions, criteria: q.criteria }])
        ),
      }),
    })
    if (!res.ok) return null
    const data = (await res.json()) as JevResponse
    const scores = {} as Scores
    for (const [k, q] of Object.entries(QUESTIONS) as [ScoreKey, (typeof QUESTIONS)[ScoreKey]][]) {
      const s = data.answers?.[k]?.score
      if (typeof s !== "number") return null
      scores[k] = Math.round((s / (q.criteria.length - 1)) * 100) / 10
    }
    return scores
  } catch {
    return null
  }
}
