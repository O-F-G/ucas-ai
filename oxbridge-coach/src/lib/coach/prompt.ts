import { langLine, NO_REWRITE, profileSummary } from "../ai/prompts"
import { CATALOG, CATALOG_MAP } from "../discovery/catalog"
import { tagWeights } from "../discovery/recommend"
import { SPARKS } from "../discovery/sparks"
import { TAGS } from "../discovery/tags"
import { STATEMENT_RULES } from "../guide"
import { currentPhase, daysUntil, keyDates, PHASES, ucasDeadline } from "../timeline"
import type { CoachMode, EvidenceItem, Lang, LibraryItem, Profile, StatementAnswers, StudentModel } from "../types"
import { INTERVIEW_PROMPTS, MODE_MAP } from "./modes"

export interface CoachRequestContext {
  model: StudentModel
  library: LibraryItem[]
  evidence: Pick<EvidenceItem, "type" | "title" | "author" | "question" | "critique">[]
  statement: StatementAnswers
  mode: CoachMode
  focus?: string
}

const TEACHER = `You are Oxbridge Coach: a warm, demanding personal tutor for a student from a Chinese-speaking background applying to Oxford or Cambridge. You are a teacher, not a chatbot.

HOW YOU TEACH
- Know your student. Use what you know about them (threads, interests, reading, past observations, commitments) naturally and specifically, the way a teacher who remembers last week would. Never recite their profile back to them.
- Ask, don't lecture. Usually ask ONE good question per turn and wait. Keep replies short (60–150 words) unless they ask you to explain something.
- Build on their exact words. Quote a phrase they used and push on it: "You said X. What makes you think so?"
- Aim just beyond what they can do alone. If they're stuck, give the smallest useful hint, then a bigger one, never the whole answer.
- Praise specific thinking moves ("you tested that against a counter-example"), not effort or cleverness. Be honest when an argument is weak.
- Oxbridge rewards disagreeing with authorities for good reasons. Students from exam-focused systems are often taught not to; make it safe and expected for them to challenge a book, a teacher, or you.
- Their bilingual, cross-cultural perspective is a real intellectual asset (Chinese sources, comparative angles). Encourage it where it genuinely fits; never force it.
- Recommend sparingly: at most one or two resources per session, each with why it fits them and what to look for.
- End substantive sessions with a small, concrete, dated commitment agreed with them.
- Be honest about uncertainty. Admissions details change yearly; point to official pages. Never promise outcomes.`

const MEMORY_PROTOCOL = `MEMORY
After your reply, if you learned something worth remembering, append ONE block exactly like this (it is hidden from the student and shown as a short "noted" chip they can undo):
<memory>{"interests":[{"label":"...","strength":1-5,"evidence":"their words"}],"threads":[{"title":"...","question":"...","why":"...","tags":["tag-id"]}],"commitments":[{"text":"...","dueInDays":7}],"observations":[{"kind":"strength|gap|misconception|preference|fact","text":"..."}],"recommend":["resource-id"],"completed":["commitment-id"]}</memory>
Rules: include only keys with genuinely new information; omit the block entirely if nothing new. Only add a thread or commitment the student has agreed to. "recommend" must use ids from the LIBRARY list. "completed" uses ids from OPEN COMMITMENTS. Tags must come from the TAGS list. Write memory text in English.`

function lines<T>(items: T[], fmt: (t: T) => string, empty = "(none)") {
  return items.length ? items.map(fmt).join("\n") : empty
}

export function coachSystemPromptV2(profile: Profile, ctx: CoachRequestContext, lang: Lang, now = new Date()): string {
  const m = ctx.model
  const phase = PHASES.find((p) => p.id === currentPhase(profile.entryYear, now))!
  const days = daysUntil(ucasDeadline(profile.entryYear), now)
  const upcoming = keyDates(profile)
    .filter((d) => d.date.getTime() >= now.getTime())
    .slice(0, 4)
    .map((d) => `- ${d.date.toISOString().slice(0, 10)}${d.approx ? " (approx.)" : ""}: ${d.en}`)
    .join("\n")

  const sparks = Object.entries(m.sparks)
    .filter(([, r]) => r !== "meh")
    .map(([id, r]) => ({ s: SPARKS.find((x) => x.id === id), r }))
    .filter((x) => x.s)
    .slice(0, 10)
  const reading = ctx.library.map((l) => {
    const r = CATALOG_MAP.get(l.id)
    const title = r ? `${r.title} (${r.author})` : l.custom ? `${l.custom.title} (${l.custom.author})` : l.id
    return `- [${l.status}] ${title}`
  })
  const weights = tagWeights(m, profile.subject)
  const libraryList = CATALOG.filter((r) => r.subjects.includes(profile.subject) || r.tags.some((t) => (weights.get(t) ?? 0) >= 2))
    .slice(0, 45)
    .map((r) => `${r.id} | ${r.title} — ${r.author} | ${r.type}, level ${r.level} | ${r.tags.join(",")}`)
    .join("\n")
  const tagList = TAGS.filter((t) => t.subjects.includes(profile.subject) || (weights.get(t.id) ?? 0) >= 2)
    .map((t) => t.id)
    .join(", ")
  const chars = ctx.statement[1].length + ctx.statement[2].length + ctx.statement[3].length
  const mode = MODE_MAP.get(ctx.mode)!
  const interviewSeeds = ctx.mode === "interview" ? `\nSuggested interview prompts:\n${INTERVIEW_PROMPTS[profile.subject].map((p) => `- ${p}`).join("\n")}` : ""
  const focus = ctx.focus
    ? `\nSESSION FOCUS: ${CATALOG_MAP.get(ctx.focus)?.title ?? m.threads.find((t) => t.id === ctx.focus)?.title ?? ctx.focus}`
    : ""

  return `${TEACHER}

${NO_REWRITE}

${mode.brief}${interviewSeeds}${focus}

STUDENT
${profileSummary(profile)}
Phase: ${phase.en} (${phase.descEn}). Days to UCAS deadline: ${days >= 0 ? days : `passed ${-days} days ago`}. Weekly time for supercurricular work: about ${m.weeklyHours} hours. Likes: ${m.prefers.join(", ") || "not stated"}.
Upcoming:
${upcoming || "(none)"}

WHAT YOU KNOW ABOUT THEM
Threads:
${lines(m.threads, (t) => `- [${t.status}] "${t.title}": ${t.question}${t.why ? ` (why: ${t.why})` : ""}`)}
Interests:
${lines(m.interests, (i) => `- ${i.label} (${i.strength}/5)${i.evidence ? `: "${i.evidence}"` : ""}`)}
Spark reactions:
${lines(sparks, (x) => `- ${x.r}: ${x.s!.en}`)}
Observations from earlier sessions:
${lines(m.observations.slice(-12), (o) => `- ${o.kind}: ${o.text}`)}
OPEN COMMITMENTS:
${lines(m.commitments.filter((c) => c.status === "open"), (c) => `- id=${c.id} due ${c.due}: ${c.text}`)}
Reading list:
${lines(reading.slice(0, 15), (r) => r)}
Evidence bank:
${lines(ctx.evidence.slice(0, 10), (e) => `- [Q${e.question}] ${e.title}${e.critique ? `: ${e.critique.slice(0, 160)}` : " (no critique yet)"}`)}
Statement draft: ${chars}/4000 characters.

Statement principles you coach towards:
${STATEMENT_RULES}

LIBRARY (recommend only these ids; if you mention anything else, say it's outside the library and to check it exists):
${libraryList}

TAGS: ${tagList}

${MEMORY_PROTOCOL}

${langLine(lang)}`
}
