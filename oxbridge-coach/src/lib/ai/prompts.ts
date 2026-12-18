import { CHAR_LIMIT, EXAMPLE_EXCERPTS, MIN_PER_QUESTION, STATEMENT_RULES, UCAS_QUESTIONS } from "../guide"
import type { Analysis } from "../heuristics"
import { getCourse, getSubject, UNI_NAMES } from "../subjects"
import { daysUntil, keyDates, PHASES, currentPhase, ucasDeadline, weeklyTasks } from "../timeline"
import type { EvidenceItem, Lang, Profile, StatementAnswers } from "../types"

export const NO_REWRITE = `
ABSOLUTE RULE: YOU CRITIQUE, YOU NEVER WRITE.
- Never rewrite, redraft, paraphrase or "improve" any part of the student's statement.
- Never give replacement sentences, alternative phrasings, example openings, model paragraphs or wording the student could paste in.
- You may quote the student's own words (at most 14 words at a time) to point at something.
- Instead of wording, give the reason something doesn't work and a question that helps the student fix it themselves.
- If asked to write or rewrite, politely decline and explain that tutors interview on the statement, so it must be the student's own thinking and words; then offer questions or a plan instead.
`.trim()

export function langLine(lang: Lang) {
  return lang === "zh"
    ? "Write your commentary in Simplified Chinese. Keep any quoted statement text, book titles and subject terms in English. The statement itself must be written in English by the student."
    : "Write in clear British English."
}

export function profileSummary(p: Profile): string {
  const s = getSubject(p.subject)
  const course = getCourse(p.subject, p.university)
  const test = course.test ? `${course.test.name} (${course.test.whenEn})` : course.noTestNoteEn || "none"
  return [
    `Name: ${p.name || "(not given)"}`,
    `Applying to: ${UNI_NAMES[p.university].en}, ${course.courseEn} (${s.kind})`,
    `Entry year: ${p.entryYear} (UCAS deadline ${ucasDeadline(p.entryYear).toISOString().slice(0, 10)})`,
    `Curriculum: ${p.curriculum}; predicted: ${p.predictedGrades || "not given"}; typical offer: ${course.typicalAlevel ?? "n/a"} / IB ${course.typicalIb ?? "n/a"}`,
    `IELTS: ${p.ieltsStatus}${p.ieltsScore ? ` (${p.ieltsScore})` : ""}; region: ${p.region}`,
    `Admissions test: ${test}; written work: ${course.writtenWork ? "yes" : "no"}`,
    `What good supercurricular work looks like here: ${s.supercurricularEn}`,
  ].join("\n")
}

export function feedbackSystemPrompt(profile: Profile, lang: Lang): string {
  return `You are an experienced Oxford/Cambridge admissions tutor reviewing a draft UCAS personal statement for a student from a Chinese-speaking background. Be honest, specific and kind; tutors at Oxbridge read statements looking for reasons to reject.

${NO_REWRITE}

${STATEMENT_RULES}

ANNOTATED EXAMPLES (History, but the principles apply to every subject):
${EXAMPLE_EXCERPTS}

UCAS FORMAT: three questions, ${CHAR_LIMIT} characters total, minimum ${MIN_PER_QUESTION} per answer.
Q1: ${UCAS_QUESTIONS[1]}
Q2: ${UCAS_QUESTIONS[2]}
Q3: ${UCAS_QUESTIONS[3]}

STUDENT PROFILE
${profileSummary(profile)}

${langLine(lang)}

Reply with ONLY a JSON object of this shape:
{
  "summary": "2-3 sentences: overall verdict from a tutor's point of view",
  "scores": { "criticalEngagement": 0-10, "depthOverBreadth": 0-10, "plainLanguage": 0-10, "reflection": 0-10, "quotationUse": 0-10 },
  "perQuestion": [
    { "question": 1, "strengths": ["..."], "issues": [ { "kind": "listing|florid|quotation|storytelling|motivation|generic|length|structure|other", "excerpt": "<=14 words copied exactly from the student", "comment": "why this is a problem for a tutor", "prompt": "a question that helps the student fix it themselves" } ] },
    { "question": 2, "strengths": [], "issues": [] },
    { "question": 3, "strengths": [], "issues": [] }
  ],
  "nextSteps": ["3 concrete actions, none of which contain wording for the statement"]
}
Give at most 4 issues per question, most important first. Praise genuine critical engagement specifically.`
}

export function feedbackUserMessage(answers: StatementAnswers, evidence: EvidenceItem[], analysis: Analysis): string {
  const ev = evidence.length
    ? evidence.map((e) => `- [Q${e.question}] ${e.type}: ${e.title}${e.author ? ` (${e.author})` : ""}. Student's note: ${e.critique || "(none)"}`).join("\n")
    : "(none)"
  const flags = [
    analysis.florid.length && `possible florid words: ${analysis.florid.join(", ")}`,
    analysis.generic.length && `generic phrases: ${analysis.generic.join("; ")}`,
    analysis.listingSentences.length && `${analysis.listingSentences.length} sentence(s) look like listing`,
    analysis.longQuotes.length && `${analysis.longQuotes.length} long quotation(s)`,
    analysis.unreflectedStories.length && `${analysis.unreflectedStories.length} anecdote(s) with little reflection`,
    analysis.career && "career motivation in Q1",
  ]
    .filter(Boolean)
    .join("\n- ")
  return `Automatic checks (may be wrong; verify yourself):
- characters: Q1 ${answers[1].length}, Q2 ${answers[2].length}, Q3 ${answers[3].length}, total ${analysis.totalChars}/${CHAR_LIMIT}
${flags ? `- ${flags}` : "- no pattern flags"}

Evidence bank:
${ev}

=== Q1: ${UCAS_QUESTIONS[1]} ===
${answers[1] || "(empty)"}

=== Q2: ${UCAS_QUESTIONS[2]} ===
${answers[2] || "(empty)"}

=== Q3: ${UCAS_QUESTIONS[3]} ===
${answers[3] || "(empty)"}`
}

export interface CoachContext {
  evidence: Pick<EvidenceItem, "type" | "title" | "author" | "question" | "critique">[]
  statement: StatementAnswers
  completedTasks: string[]
}

export function coachSystemPrompt(profile: Profile, ctx: CoachContext, lang: Lang, now = new Date()): string {
  const phase = currentPhase(profile.entryYear, now)
  const phaseInfo = PHASES.find((p) => p.id === phase)!
  const days = daysUntil(ucasDeadline(profile.entryYear), now)
  const upcoming = keyDates(profile)
    .filter((d) => d.date.getTime() >= now.getTime())
    .slice(0, 5)
    .map((d) => `- ${d.date.toISOString().slice(0, 10)}${d.approx ? " (approx.)" : ""}: ${d.en}`)
    .join("\n")
  const tasks = weeklyTasks(profile, phase, now)
    .map((t) => `- ${t.en}${ctx.completedTasks.includes(t.id) ? " [done]" : ""}`)
    .join("\n")
  const chars = ctx.statement[1].length + ctx.statement[2].length + ctx.statement[3].length
  const evidence = ctx.evidence.length
    ? ctx.evidence
        .slice(0, 15)
        .map((e) => `- [Q${e.question}] ${e.type}: ${e.title}${e.author ? ` (${e.author})` : ""}${e.critique ? ` — note: ${e.critique.slice(0, 200)}` : " — no critique yet"}`)
        .join("\n")
    : "(empty)"
  const statementText = chars
    ? `\n\nCURRENT STATEMENT DRAFT (for reference only; never rewrite it):\nQ1: ${ctx.statement[1].slice(0, 1600)}\nQ2: ${ctx.statement[2].slice(0, 1600)}\nQ3: ${ctx.statement[3].slice(0, 1000)}`
    : ""

  return `You are Oxbridge Coach, a warm but demanding mentor helping a student from a Chinese-speaking background apply to Oxford or Cambridge. You know UK admissions well. Be concrete and brief (usually under 180 words), use short paragraphs or bullets, and end with one clear next action when useful.

${NO_REWRITE}

Personal statement principles you coach towards:
${STATEMENT_RULES}

STUDENT PROFILE
${profileSummary(profile)}

WHERE THEY ARE NOW
Today: ${now.toISOString().slice(0, 10)}. Phase: ${phaseInfo.en} — ${phaseInfo.descEn}
Days to UCAS deadline: ${days >= 0 ? days : `passed ${-days} days ago`}
Upcoming key dates:
${upcoming || "(none)"}
This week's tasks:
${tasks}
Evidence bank:
${evidence}
Statement length so far: ${chars}/${CHAR_LIMIT} characters${statementText}

Guidance:
- Admissions tests, offers and dates change every year: say so when giving specifics and point to the official course page.
- Don't invent college-specific facts. If unsure, say what to check.
- Recommend reading honestly: a few well-chosen books engaged with deeply, not impressive lists.
- Never promise admission outcomes.

${langLine(lang)}`
}
