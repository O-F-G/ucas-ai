export type Lang = "en" | "zh"

export type University = "oxford" | "cambridge"

export type Curriculum = "alevel" | "ib" | "ap"

export type IeltsStatus = "not_started" | "preparing" | "booked" | "done"

export type SubjectId =
  | "history"
  | "english"
  | "ppe"
  | "economics"
  | "maths"
  | "computer_science"
  | "physics"
  | "engineering"

export type Region =
  | "mainland_china"
  | "hong_kong"
  | "macau"
  | "taiwan"
  | "singapore"
  | "uk"
  | "other"

export interface Profile {
  name: string
  subject: SubjectId
  university: University
  entryYear: number
  curriculum: Curriculum
  predictedGrades: string
  ieltsStatus: IeltsStatus
  ieltsScore: string
  region: Region
}

export type StatementQuestionId = 1 | 2 | 3

export type EvidenceType = "book" | "article" | "lecture" | "project" | "competition" | "experience" | "other"

export interface EvidenceItem {
  id: string
  type: EvidenceType
  title: string
  author: string
  /** What the student actually thinks: where they agree, disagree, what it made them question. */
  critique: string
  question: StatementQuestionId
  createdAt: number
}

export type StatementAnswers = Record<StatementQuestionId, string>

export type ProviderId = "claude" | "qwen" | "deepseek" | "demo"

export interface Settings {
  lang: Lang
  /** "auto" = first provider with a key on the server, otherwise demo mode. */
  provider: ProviderId | "auto"
  useJev: boolean
}

export interface ChatMessage {
  id: string
  role: "user" | "assistant"
  content: string
  createdAt: number
  demo?: boolean
  /** What the coach recorded from this turn, shown under the reply so the student can see and undo it. */
  noted?: MemoryUpdate
  notedIds?: string[]
  undone?: boolean
}

/* ---------- Discovery, learner model and coaching ---------- */

export type SparkReaction = "hooked" | "interesting" | "meh" | "disagree"

export interface Interest {
  id: string
  label: string
  /** 1 (curious) to 5 (can't stop thinking about it). */
  strength: number
  evidence: string
  source: "spark" | "coach" | "manual"
  createdAt: number
}

export interface Thread {
  id: string
  title: string
  /** The driving question the student is chasing. */
  question: string
  /** In the student's words: why this matters to them. */
  why: string
  tags: string[]
  status: "active" | "parked"
  createdAt: number
}

export interface Commitment {
  id: string
  text: string
  /** ISO date (YYYY-MM-DD). */
  due: string
  status: "open" | "done" | "dropped"
  createdAt: number
}

export interface Observation {
  id: string
  kind: "strength" | "gap" | "misconception" | "preference" | "fact"
  text: string
  createdAt: number
}

export interface StudentModel {
  sparks: Record<string, SparkReaction>
  interests: Interest[]
  threads: Thread[]
  commitments: Commitment[]
  observations: Observation[]
  /** How they like to learn and what they can access; set on Discover. */
  prefers: ("reading" | "problems" | "watching" | "building" | "writing")[]
  weeklyHours: number
  lastCheckIn?: number
}

export interface MemoryUpdate {
  interests?: { label: string; strength?: number; evidence?: string }[]
  threads?: { title: string; question: string; why?: string; tags?: string[] }[]
  commitments?: { text: string; dueInDays?: number }[]
  observations?: { kind: Observation["kind"]; text: string }[]
  recommend?: string[]
  completed?: string[]
}

export type CoachMode = "discover" | "book" | "checkin" | "interview" | "open"

export interface CoachSession {
  id: string
  mode: CoachMode
  title: string
  /** Optional focus: a thread id, resource id or book title. */
  focus?: string
  messages: ChatMessage[]
  createdAt: number
  updatedAt: number
}

export type LibraryStatus = "saved" | "reading" | "finished"

export interface LibraryItem {
  /** Catalogue id, or "custom:<uid>" for things the student added. */
  id: string
  status: LibraryStatus
  threadId?: string
  custom?: { title: string; author: string; type: ResourceType }
  addedAt: number
  finishedAt?: number
}

export type ResourceType = "book" | "course" | "problems" | "competition" | "watch" | "website"

export type ScoreKey = "criticalEngagement" | "depthOverBreadth" | "plainLanguage" | "reflection" | "quotationUse"

export type Scores = Record<ScoreKey, number>

export interface FeedbackIssue {
  kind: "listing" | "florid" | "quotation" | "storytelling" | "motivation" | "generic" | "length" | "structure" | "other"
  /** Short excerpt from the student's own text (never a rewrite). */
  excerpt?: string
  comment: string
  /** A question for the student to think about, instead of replacement wording. */
  prompt?: string
}

export interface QuestionFeedback {
  question: StatementQuestionId
  strengths: string[]
  issues: FeedbackIssue[]
}

export interface Feedback {
  summary: string
  scores: Scores
  scoreSource: "jev" | "heuristic" | "llm"
  perQuestion: QuestionFeedback[]
  nextSteps: string[]
  provider: ProviderId
  generatedAt: number
  note?: string
  /** Set client-side: fingerprint of the statement this feedback was generated for. */
  statementHash?: string
}
