import {
  DECAY_FLOOR,
  DECAY_GRACE,
  DECAY_RATE,
  DEFAULT_QUESTS,
  OVERCAP_RATE,
  SKILL_IDS,
  SKILLS,
  findAction,
  levelFromXp,
  streakMultiplier,
  type QuestDef,
  type QuestPeriod,
  type SkillId,
} from "./rules";

export interface XpEvent {
  id: string;
  ts: number;
  skill: SkillId;
  action: string;
  label: string;
  amount: number;
  xp: number;
  multiplier: number;
  capped: boolean;
  big: boolean;
  note?: string;
  proof?: string;
  levelUp?: number;
}

export interface GameState {
  version: 1;
  xp: Record<SkillId, number>;
  stats: {
    pagesRead: number;
    books: string[];
    booksFinished: number;
    chineseMinutes: number;
    applications: number;
    interviews: number;
    offers: number;
    buildSessions: number;
    shipped: number;
    cardioMinutes: number;
    km: number;
    strengthSessions: number;
    prs: number;
  };
  streak: { current: number; best: number; lastDay: string | null };
  day: string;
  week: string;
  dayCounters: Record<string, number>;
  weekCounters: Record<string, number>;
  questsDone: Record<QuestPeriod, string[]>;
  customQuests: QuestDef[];
  events: XpEvent[];
  /** Best-ever XP per skill; gear is earned from this, so rust never takes items away. */
  peakXp: Record<SkillId, number>;
  /** Day each skill was last practised (null = never). */
  lastActive: Record<SkillId, string | null>;
  /** Last day rust was applied up to. */
  decayDay: string;
}

export interface QuestView extends QuestDef {
  progress: number;
  done: boolean;
}

export interface ViewState {
  xp: Record<SkillId, number>;
  totalXp: number;
  stats: GameState["stats"];
  streak: { current: number; best: number; alive: boolean; activeToday: boolean; multiplier: number };
  todayXp: number;
  quests: QuestView[];
  events: XpEvent[];
  serverTime: number;
  timeZone: string;
  peakXp: Record<SkillId, number>;
  /** Days since each skill was last practised (null = never). */
  idleDays: Record<SkillId, number | null>;
}

const MAX_EVENTS = 80;
const MAX_BOOKS = 60;

export function timeZone(): string {
  return process.env.XP_TIMEZONE || "Europe/London";
}

export function dayKey(ts: number, tz = timeZone()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(ts);
}

function shiftDay(day: string, delta: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/** Monday of the week containing `day`. */
export function weekKey(day: string): string {
  const dow = new Date(`${day}T12:00:00Z`).getUTCDay();
  return shiftDay(day, -((dow + 6) % 7));
}

export function initialState(now = Date.now()): GameState {
  const day = dayKey(now);
  return {
    version: 1,
    xp: { reading: 0, chinese: 0, jobs: 0, building: 0, cardio: 0, strength: 0 },
    stats: {
      pagesRead: 0,
      books: [],
      booksFinished: 0,
      chineseMinutes: 0,
      applications: 0,
      interviews: 0,
      offers: 0,
      buildSessions: 0,
      shipped: 0,
      cardioMinutes: 0,
      km: 0,
      strengthSessions: 0,
      prs: 0,
    },
    streak: { current: 0, best: 0, lastDay: null },
    day,
    week: weekKey(day),
    dayCounters: {},
    weekCounters: {},
    questsDone: { daily: [], weekly: [] },
    customQuests: [],
    events: [],
    peakXp: { reading: 0, chinese: 0, jobs: 0, building: 0, cardio: 0, strength: 0 },
    lastActive: { reading: null, chinese: null, jobs: null, building: null, cardio: null, strength: null },
    decayDay: day,
  };
}

/** Fills in skills, stats and rust tracking added after the state was first saved. */
export function migrate(saved: GameState): GameState {
  const fresh = initialState();
  const xp = { ...fresh.xp, ...saved.xp };
  const lastActive = { ...fresh.lastActive, ...saved.lastActive };
  for (const id of SKILL_IDS) if (lastActive[id] === null && xp[id] > 0) lastActive[id] = saved.day;
  return {
    ...fresh,
    ...saved,
    xp,
    stats: { ...fresh.stats, ...saved.stats },
    peakXp: { ...xp, ...saved.peakXp },
    lastActive,
    decayDay: saved.decayDay ?? saved.day,
  };
}

function dayDiff(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);
}

/** Applies rust for every day since the last run. Event ids are per skill per day so repeated views stay stable. */
function applyDecay(state: GameState, now: number): void {
  const today = dayKey(now);
  if (state.decayDay >= today) return;
  const lost: Partial<Record<SkillId, { xp: number; idle: number }>> = {};
  for (let d = shiftDay(state.decayDay, 1); d <= today; d = shiftDay(d, 1)) {
    for (const id of SKILL_IDS) {
      const grace = DECAY_GRACE[id];
      const last = state.lastActive[id];
      if (grace === null || last === null) continue;
      const idle = dayDiff(last, d);
      if (idle <= grace) continue;
      const floor = Math.floor(state.peakXp[id] * DECAY_FLOOR);
      const loss = Math.min(state.xp[id] - floor, Math.ceil(state.xp[id] * DECAY_RATE));
      if (loss <= 0) continue;
      state.xp[id] -= loss;
      lost[id] = { xp: (lost[id]?.xp ?? 0) + loss, idle };
    }
  }
  state.decayDay = today;
  for (const id of SKILL_IDS) {
    const l = lost[id];
    if (!l) continue;
    pushEvent(state, {
      id: `decay-${id}-${today}`,
      ts: Date.parse(`${today}T06:00:00Z`),
      skill: id,
      action: "decay",
      label: "is getting rusty",
      amount: 1,
      xp: -l.xp,
      multiplier: 1,
      capped: false,
      big: false,
      note: `${l.idle} days without practice`,
    });
  }
}

function rollPeriods(state: GameState, now: number): void {
  const today = dayKey(now);
  if (state.day !== today) {
    state.day = today;
    state.dayCounters = {};
    state.questsDone.daily = [];
  }
  const week = weekKey(today);
  if (state.week !== week) {
    state.week = week;
    state.weekCounters = {};
    state.questsDone.weekly = [];
  }
}

function bump(state: GameState, key: string, by: number): void {
  state.dayCounters[key] = (state.dayCounters[key] ?? 0) + by;
  state.weekCounters[key] = (state.weekCounters[key] ?? 0) + by;
}

function newId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

function allQuests(state: GameState): QuestDef[] {
  return [...DEFAULT_QUESTS, ...state.customQuests];
}

function questProgress(state: GameState, q: QuestDef): number {
  if (!q.counter) return 0;
  const counters = q.period === "daily" ? state.dayCounters : state.weekCounters;
  return counters[q.counter] ?? 0;
}

function pushEvent(state: GameState, ev: XpEvent): void {
  state.events.unshift(ev);
  if (state.events.length > MAX_EVENTS) state.events.length = MAX_EVENTS;
}

/** Returns the new level only when it beats the best-ever level, so winning back rusted levels isn't re-celebrated. */
function grantXp(state: GameState, skill: SkillId, xp: number): number | undefined {
  const bestBefore = levelFromXp(state.peakXp[skill]).level;
  state.xp[skill] += xp;
  state.peakXp[skill] = Math.max(state.peakXp[skill], state.xp[skill]);
  const after = levelFromXp(state.xp[skill]).level;
  return after > bestBefore ? after : undefined;
}

function completeQuest(state: GameState, q: QuestDef, now: number): XpEvent {
  state.questsDone[q.period].push(q.id);
  const levelUp = grantXp(state, q.skill, q.rewardXp);
  bump(state, "all.xp", q.rewardXp);
  const ev: XpEvent = {
    id: newId(),
    ts: now,
    skill: q.skill,
    action: "quest",
    label: `completed quest: ${q.label}`,
    amount: 1,
    xp: q.rewardXp,
    multiplier: 1,
    capped: false,
    big: q.period === "weekly",
    levelUp,
  };
  pushEvent(state, ev);
  return ev;
}

function checkQuests(state: GameState, now: number): XpEvent[] {
  const done: XpEvent[] = [];
  for (const q of allQuests(state)) {
    if (!q.counter || !q.target) continue;
    if (state.questsDone[q.period].includes(q.id)) continue;
    if (questProgress(state, q) >= q.target) done.push(completeQuest(state, q, now));
  }
  return done;
}

export interface EventInput {
  skill: SkillId;
  action: string;
  amount?: number;
  note?: string;
  proof?: string;
}

export type ApplyResult = { ok: true; events: XpEvent[] } | { ok: false; error: string };

export function applyEvent(state: GameState, input: EventInput, now = Date.now()): ApplyResult {
  const def = findAction(input.skill, input.action);
  if (!def) return { ok: false, error: `Unknown action "${input.action}" for skill "${input.skill}"` };
  const amount = input.amount ?? 1;
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: "amount must be a positive number" };
  if (amount > def.maxAmount) return { ok: false, error: `amount too large for ${input.action} (max ${def.maxAmount})` };

  rollPeriods(state, now);
  applyDecay(state, now);

  const today = state.day;
  state.lastActive[input.skill] = today;
  if (state.streak.lastDay !== today) {
    state.streak.current = state.streak.lastDay === shiftDay(today, -1) ? state.streak.current + 1 : 1;
    state.streak.lastDay = today;
    state.streak.best = Math.max(state.streak.best, state.streak.current);
  }
  const multiplier = streakMultiplier(state.streak.current);

  let base = def.xp * amount + (input.proof && def.proofBonus ? def.proofBonus : 0);
  let capped = false;
  if (!def.big) {
    const capKey = `${input.skill}.base`;
    const used = state.dayCounters[capKey] ?? 0;
    const room = Math.max(0, SKILLS[input.skill].dailyCap - used);
    bump(state, capKey, base);
    if (base > room) {
      capped = true;
      base = room + (base - room) * OVERCAP_RATE;
    }
  }
  const xp = Math.round(base * multiplier);
  const levelUp = grantXp(state, input.skill, xp);

  bump(state, `${input.skill}.${input.action}`, amount);
  bump(state, `${input.skill}.xp`, xp);
  bump(state, "all.xp", xp);

  const s = state.stats;
  const key = `${input.skill}.${input.action}`;
  if (key === "reading.pages") s.pagesRead += amount;
  if (key === "reading.book_finished") {
    s.booksFinished += amount;
    if (input.note) {
      s.books.push(input.note);
      if (s.books.length > MAX_BOOKS) s.books.shift();
    }
  }
  if (key === "chinese.minutes") s.chineseMinutes += amount;
  if (key === "jobs.application") s.applications += amount;
  if (key === "jobs.interview") s.interviews += amount;
  if (key === "jobs.offer") s.offers += amount;
  if (key === "building.session") s.buildSessions += amount;
  if (key === "building.shipped") s.shipped += amount;
  if (key === "cardio.minutes") s.cardioMinutes += amount;
  if (key === "cardio.km") s.km += amount;
  if (key === "strength.session") s.strengthSessions += amount;
  if (key === "strength.pr") s.prs += amount;

  const ev: XpEvent = {
    id: newId(),
    ts: now,
    skill: input.skill,
    action: input.action,
    label: def.label,
    amount,
    xp,
    multiplier,
    capped,
    big: !!def.big,
    note: input.note,
    proof: input.proof,
    levelUp,
  };
  pushEvent(state, ev);
  return { ok: true, events: [ev, ...checkQuests(state, now)] };
}

export function completeQuestManually(state: GameState, id: string, now = Date.now()): ApplyResult {
  rollPeriods(state, now);
  applyDecay(state, now);
  const q = allQuests(state).find((x) => x.id === id);
  if (!q) return { ok: false, error: `Unknown quest "${id}"` };
  if (state.questsDone[q.period].includes(q.id)) return { ok: false, error: "Quest already completed this period" };
  return { ok: true, events: [completeQuest(state, q, now)] };
}

export function addCustomQuest(
  state: GameState,
  q: { label: string; period: QuestPeriod; skill: SkillId; rewardXp: number },
): QuestDef {
  const quest: QuestDef = { id: `c-${newId()}`, ...q };
  state.customQuests.push(quest);
  return quest;
}

export function removeCustomQuest(state: GameState, id: string): boolean {
  const before = state.customQuests.length;
  state.customQuests = state.customQuests.filter((q) => q.id !== id);
  return state.customQuests.length < before;
}

export function toView(state: GameState, now = Date.now()): ViewState {
  const s: GameState = structuredClone(state);
  rollPeriods(s, now);
  applyDecay(s, now);
  const today = s.day;
  const alive = s.streak.lastDay === today || s.streak.lastDay === shiftDay(today, -1);
  const activeToday = s.streak.lastDay === today;
  const current = alive ? s.streak.current : 0;
  return {
    xp: s.xp,
    totalXp: SKILL_IDS.reduce((sum, id) => sum + s.xp[id], 0),
    stats: s.stats,
    streak: {
      current,
      best: s.streak.best,
      alive,
      activeToday,
      multiplier: streakMultiplier(activeToday ? current : current + 1),
    },
    todayXp: s.dayCounters["all.xp"] ?? 0,
    quests: allQuests(s).map((q) => ({
      ...q,
      progress: questProgress(s, q),
      done: s.questsDone[q.period].includes(q.id),
    })),
    events: s.events,
    serverTime: now,
    timeZone: timeZone(),
    peakXp: s.peakXp,
    idleDays: Object.fromEntries(
      SKILL_IDS.map((id) => [id, s.lastActive[id] === null ? null : dayDiff(s.lastActive[id]!, today)]),
    ) as Record<SkillId, number | null>,
  };
}
