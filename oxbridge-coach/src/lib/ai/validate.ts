import { SUBJECTS } from "../subjects"
import type { EvidenceItem, Lang, Profile, ProviderId, StatementAnswers } from "../types"

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.slice(0, max) : "")

export function parseLang(v: unknown): Lang {
  return v === "zh" ? "zh" : "en"
}

export function parseProvider(v: unknown): ProviderId | "auto" {
  return v === "claude" || v === "qwen" || v === "deepseek" || v === "demo" ? v : "auto"
}

export function parseProfile(v: unknown): Profile | null {
  if (!v || typeof v !== "object") return null
  const p = v as Record<string, unknown>
  const subject = SUBJECTS.find((s) => s.id === p.subject)?.id
  const entryYear = Number(p.entryYear)
  if (!subject || !Number.isInteger(entryYear) || entryYear < 2020 || entryYear > 2040) return null
  return {
    name: str(p.name, 60),
    subject,
    university: p.university === "cambridge" ? "cambridge" : "oxford",
    entryYear,
    curriculum: p.curriculum === "ib" || p.curriculum === "ap" ? p.curriculum : "alevel",
    predictedGrades: str(p.predictedGrades, 80),
    ieltsStatus: ["not_started", "preparing", "booked", "done"].includes(p.ieltsStatus as string)
      ? (p.ieltsStatus as Profile["ieltsStatus"])
      : "not_started",
    ieltsScore: str(p.ieltsScore, 20),
    region: str(p.region, 30) as Profile["region"],
  }
}

export function parseAnswers(v: unknown): StatementAnswers {
  const a = (v && typeof v === "object" ? v : {}) as Record<string, unknown>
  return { 1: str(a[1], 6000), 2: str(a[2], 6000), 3: str(a[3], 6000) }
}

export function parseEvidence(v: unknown): EvidenceItem[] {
  if (!Array.isArray(v)) return []
  return v.slice(0, 30).map((e: Record<string, unknown>) => ({
    id: str(e.id, 40),
    type: (["book", "article", "lecture", "project", "competition", "experience", "other"].includes(e.type as string)
      ? e.type
      : "other") as EvidenceItem["type"],
    title: str(e.title, 200),
    author: str(e.author, 120),
    critique: str(e.critique, 1500),
    question: ([1, 2, 3].includes(Number(e.question)) ? Number(e.question) : 1) as EvidenceItem["question"],
    createdAt: Number(e.createdAt) || 0,
  }))
}
