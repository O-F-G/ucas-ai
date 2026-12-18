export const SKILL_IDS = ["reading", "chinese", "jobs", "building", "cardio", "strength"] as const;
export type SkillId = (typeof SKILL_IDS)[number];

export interface SkillDef {
  id: SkillId;
  name: string;
  title: string;
  color: string;
  /** Base XP per day before diminishing returns kick in. Big (boss) actions ignore the cap. */
  dailyCap: number;
}

export const SKILLS: Record<SkillId, SkillDef> = {
  reading: { id: "reading", name: "Reading", title: "Scholar", color: "#4ab3ff", dailyCap: 300 },
  chinese: { id: "chinese", name: "Chinese", title: "Linguist", color: "#ff5a5a", dailyCap: 300 },
  jobs: { id: "jobs", name: "Job Hunt", title: "Adventurer", color: "#ffd54a", dailyCap: 600 },
  building: { id: "building", name: "Building", title: "Engineer", color: "#6ad04a", dailyCap: 400 },
  cardio: { id: "cardio", name: "Cardio", title: "Runner", color: "#ff7ab6", dailyCap: 250 },
  strength: { id: "strength", name: "Strength", title: "Warrior", color: "#b07cff", dailyCap: 250 },
};

export interface ActionDef {
  id: string;
  label: string;
  /** XP per unit of `amount`. */
  xp: number;
  unit: string;
  maxAmount: number;
  /** Boss drop: ignores the daily cap and triggers the chest animation. */
  big?: boolean;
  /** Extra XP when the bot supplies a proof link. */
  proofBonus?: number;
}

export const ACTIONS: Record<SkillId, ActionDef[]> = {
  reading: [
    { id: "pages", label: "read pages", xp: 2, unit: "pages", maxAmount: 500 },
    { id: "minutes", label: "read", xp: 1, unit: "minutes", maxAmount: 600 },
    { id: "notes", label: "wrote reading notes", xp: 25, unit: "notes", maxAmount: 10 },
    { id: "book_finished", label: "finished a book", xp: 150, unit: "books", maxAmount: 3, big: true },
  ],
  chinese: [
    { id: "minutes", label: "practised Chinese", xp: 3, unit: "minutes", maxAmount: 300 },
    { id: "characters", label: "learnt new characters", xp: 2, unit: "characters", maxAmount: 200 },
    { id: "lesson", label: "had a Chinese lesson", xp: 40, unit: "lessons", maxAmount: 5 },
    { id: "conversation", label: "held a Chinese conversation", xp: 60, unit: "conversations", maxAmount: 5 },
    { id: "hsk_mock", label: "sat an HSK mock", xp: 150, unit: "mocks", maxAmount: 2, big: true },
  ],
  jobs: [
    { id: "application", label: "sent a job application", xp: 60, unit: "applications", maxAmount: 20 },
    { id: "cover_letter", label: "tailored a cover letter", xp: 40, unit: "letters", maxAmount: 20 },
    { id: "networking", label: "reached out to someone", xp: 30, unit: "messages", maxAmount: 20 },
    { id: "interview", label: "had an interview", xp: 300, unit: "interviews", maxAmount: 3, big: true },
    { id: "offer", label: "got an offer", xp: 1000, unit: "offers", maxAmount: 1, big: true },
  ],
  building: [
    { id: "session", label: "had a build session", xp: 40, unit: "sessions", maxAmount: 6, proofBonus: 15 },
    { id: "commit", label: "pushed commits", xp: 10, unit: "commits", maxAmount: 30 },
    { id: "shipped", label: "shipped something", xp: 100, unit: "launches", maxAmount: 3, big: true, proofBonus: 50 },
  ],
  cardio: [
    { id: "minutes", label: "did cardio", xp: 2, unit: "minutes", maxAmount: 240 },
    { id: "km", label: "covered distance", xp: 12, unit: "km", maxAmount: 100 },
    { id: "session", label: "had a cardio session", xp: 30, unit: "sessions", maxAmount: 3 },
    { id: "race", label: "ran a race", xp: 200, unit: "races", maxAmount: 1, big: true },
  ],
  strength: [
    { id: "session", label: "had a strength session", xp: 50, unit: "sessions", maxAmount: 3 },
    { id: "sets", label: "did working sets", xp: 5, unit: "sets", maxAmount: 60 },
    { id: "pr", label: "hit a personal record", xp: 120, unit: "PRs", maxAmount: 3, big: true },
  ],
};

export function findAction(skill: SkillId, action: string): ActionDef | undefined {
  return ACTIONS[skill].find((a) => a.id === action);
}

export function isSkill(value: unknown): value is SkillId {
  return typeof value === "string" && (SKILL_IDS as readonly string[]).includes(value);
}

/**
 * Rust: after `graceDays` without any activity in a skill, it loses DECAY_RATE of its XP per day,
 * but never drops below DECAY_FLOOR of that skill's best-ever XP. Building never rusts.
 */
export const DECAY_GRACE: Record<SkillId, number | null> = {
  reading: 5,
  chinese: 5,
  jobs: 14,
  building: null,
  cardio: 5,
  strength: 7,
};
export const DECAY_RATE = 0.005;
export const DECAY_FLOOR = 0.9;

/** Over the daily cap, each extra base XP is only worth this fraction. */
export const OVERCAP_RATE = 0.25;

/** +10% per consecutive active day after the first, capped at 1.5x. */
export function streakMultiplier(streak: number): number {
  return Math.min(1.5, 1 + 0.1 * Math.max(0, streak - 1));
}

/** XP needed to go from level n to n+1. */
export function xpForLevel(n: number): number {
  return Math.round(50 * Math.pow(n, 1.6));
}

export interface LevelInfo {
  level: number;
  into: number;
  needed: number;
  progress: number;
}

export function levelFromXp(xp: number): LevelInfo {
  let level = 1;
  let remaining = Math.max(0, Math.floor(xp));
  while (remaining >= xpForLevel(level)) {
    remaining -= xpForLevel(level);
    level++;
  }
  const needed = xpForLevel(level);
  return { level, into: remaining, needed, progress: remaining / needed };
}

/**
 * Skill level needed for each gear tier, paced so a steadily trained skill reaches the top in ~1 year.
 * Levels are endless: to extend, append higher levels here (plus names and colours).
 */
export const GEAR_LEVELS = [3, 5, 8, 11, 14, 17, 19, 21] as const;
export const TIER_NAMES = ["", "Leather", "Copper", "Silver", "Gold", "Hellstone", "Mythril", "Hallowed", "Luminite"];
export const GEAR_ITEMS: Record<SkillId, string> = {
  reading: "Glasses",
  chinese: "Scarf",
  jobs: "Tailoring",
  building: "Pickaxe",
  cardio: "Sneakers",
  strength: "Wristbands",
};

/** Muscle stage from current Strength level (so it fades a little if you stop lifting). */
export function physiqueFor(strengthLevel: number): number {
  return strengthLevel >= 17 ? 3 : strengthLevel >= 10 ? 2 : strengthLevel >= 4 ? 1 : 0;
}

/** Grooming/style stage from current total level. */
export function looksFor(totalLevel: number): number {
  return totalLevel >= 100 ? 3 : totalLevel >= 60 ? 2 : totalLevel >= 30 ? 1 : 0;
}

export function gearTier(level: number): number {
  return GEAR_LEVELS.filter((min) => level >= min).length;
}

export interface Aura {
  tier: number;
  name: string;
  color: string;
  min: number;
}

/**
 * Aura is earned from total level (sum of all skill levels; a fresh character starts at 6).
 * Pacing: steady days reach Golden in ~6 weeks and Ascended in ~10-12 months. To extend, append higher tiers.
 */
export const AURAS: Aura[] = [
  { tier: 0, name: "None", color: "#6b76b8", min: 0 },
  { tier: 1, name: "Spark", color: "#e8f4ff", min: 18 },
  { tier: 2, name: "Azure", color: "#4ab3ff", min: 30 },
  { tier: 3, name: "Violet", color: "#b07cff", min: 45 },
  { tier: 4, name: "Golden", color: "#ffd54a", min: 60 },
  { tier: 5, name: "Crimson", color: "#ff4a4a", min: 75 },
  { tier: 6, name: "Emerald", color: "#3fe08a", min: 90 },
  { tier: 7, name: "Prismatic", color: "#ff7ab6", min: 100 },
  { tier: 8, name: "Celestial", color: "#9fe8ff", min: 110 },
  { tier: 9, name: "Ascended", color: "#fff3c4", min: 120 },
];

export function auraFor(totalLevel: number): { aura: Aura; next: Aura | null } {
  let i = 0;
  while (i + 1 < AURAS.length && totalLevel >= AURAS[i + 1].min) i++;
  return { aura: AURAS[i], next: AURAS[i + 1] ?? null };
}

export function totalLevelOf(xp: Record<SkillId, number>): number {
  return SKILL_IDS.reduce((n, id) => n + levelFromXp(xp[id]).level, 0);
}

export type QuestPeriod = "daily" | "weekly";

export interface QuestDef {
  id: string;
  period: QuestPeriod;
  label: string;
  rewardXp: number;
  skill: SkillId;
  /** Counter key tracked per period, e.g. "chinese.minutes" (sum of amount) or "reading.xp". Omit for manual quests. */
  counter?: string;
  target?: number;
}

export const DEFAULT_QUESTS: QuestDef[] = [
  { id: "d-chinese-30", period: "daily", label: "30 min of Chinese", rewardXp: 40, skill: "chinese", counter: "chinese.minutes", target: 30 },
  { id: "d-read-20", period: "daily", label: "Read 20 pages", rewardXp: 30, skill: "reading", counter: "reading.pages", target: 20 },
  { id: "d-build-1", period: "daily", label: "One build session", rewardXp: 30, skill: "building", counter: "building.session", target: 1 },
  { id: "d-cardio-20", period: "daily", label: "20 min of cardio", rewardXp: 25, skill: "cardio", counter: "cardio.minutes", target: 20 },
  { id: "w-strength-3", period: "weekly", label: "3 strength sessions", rewardXp: 120, skill: "strength", counter: "strength.session", target: 3 },
  { id: "w-cardio-15k", period: "weekly", label: "Cover 15 km", rewardXp: 120, skill: "cardio", counter: "cardio.km", target: 15 },
  { id: "w-apply-3", period: "weekly", label: "Send 3 applications", rewardXp: 150, skill: "jobs", counter: "jobs.application", target: 3 },
  { id: "w-book-1", period: "weekly", label: "Finish a book", rewardXp: 120, skill: "reading", counter: "reading.book_finished", target: 1 },
  { id: "w-chinese-convo", period: "weekly", label: "2 Chinese conversations", rewardXp: 100, skill: "chinese", counter: "chinese.conversation", target: 2 },
  { id: "w-ship-1", period: "weekly", label: "Ship something", rewardXp: 150, skill: "building", counter: "building.shipped", target: 1 },
];
