import { getCourse, getSubject } from "./subjects"
import type { Profile } from "./types"

export type PhaseId = "explore" | "build" | "write" | "submit" | "test" | "interview" | "decision"

export const PHASES: { id: PhaseId; en: string; zh: string; descEn: string; descZh: string }[] = [
  {
    id: "explore",
    en: "Explore",
    zh: "探索",
    descEn: "Read around your subject, follow what genuinely interests you, and keep grades strong.",
    descZh: "围绕专业广泛阅读，追随真正的兴趣，同时保持成绩优秀。",
  },
  {
    id: "build",
    en: "Build",
    zh: "积累",
    descEn: "Go deep on a few topics. Build your evidence bank with notes on what you actually think.",
    descZh: "在少数几个话题上深入钻研，把真实想法记录进素材库。",
  },
  {
    id: "write",
    en: "Write",
    zh: "写作",
    descEn: "Draft the three UCAS answers from your evidence bank. Redraft for clarity, not decoration.",
    descZh: "根据素材库撰写 UCAS 三个问题的回答。修改是为了清晰，不是为了华丽。",
  },
  {
    id: "submit",
    en: "Submit",
    zh: "提交",
    descEn: "Finalise the statement, check the reference and grades, and submit before 15 October.",
    descZh: "定稿文书，确认推荐信和预估成绩，在 10 月 15 日前提交。",
  },
  {
    id: "test",
    en: "Admissions test",
    zh: "笔试",
    descEn: "Sit your admissions test and send any written work. Keep reading: interviewers will ask.",
    descZh: "参加入学笔试并提交写作样本。继续阅读：面试官会问到。",
  },
  {
    id: "interview",
    en: "Interview",
    zh: "面试",
    descEn: "Practise thinking aloud on unfamiliar problems and defending everything in your statement.",
    descZh: "练习面对陌生问题时边想边说，并能为文书里的每一句话辩护。",
  },
  {
    id: "decision",
    en: "Decision",
    zh: "结果",
    descEn: "Decisions arrive in January. Then focus on meeting your offer conditions.",
    descZh: "一月出结果。之后专注于达成录取条件。",
  },
]

/** UCAS Oxbridge deadline: 15 October, 18:00 UK time (BST = UTC+1), the year before entry. */
export function ucasDeadline(entryYear: number): Date {
  return new Date(Date.UTC(entryYear - 1, 9, 15, 17, 0, 0))
}

const DAY = 24 * 60 * 60 * 1000

export function daysUntil(target: Date, now: Date = new Date()): number {
  return Math.ceil((target.getTime() - now.getTime()) / DAY)
}

export function currentPhase(entryYear: number, now: Date = new Date()): PhaseId {
  const a = entryYear - 1
  const t = now.getTime()
  const at = (m: number, d: number, y = a) => new Date(y, m, d).getTime()
  if (t < at(0, 1)) return "explore"
  if (t < at(5, 1)) return "build"
  if (t < at(8, 1)) return "write"
  if (t <= ucasDeadline(entryYear).getTime()) return "submit"
  if (t < at(10, 16)) return "test"
  if (t < at(11, 21)) return "interview"
  return "decision"
}

export function phaseIndex(id: PhaseId) {
  return PHASES.findIndex((p) => p.id === id)
}

export interface KeyDate {
  id: string
  date: Date
  en: string
  zh: string
  approx: boolean
  noteEn?: string
  noteZh?: string
}

export function keyDates(profile: Profile): KeyDate[] {
  const a = profile.entryYear - 1
  const e = profile.entryYear
  const course = getCourse(profile.subject, profile.university)
  const isOx = profile.university === "oxford"
  const dates: KeyDate[] = [
    { id: "ucas-open", date: new Date(a, 4, 15), en: "UCAS Apply opens for your cycle", zh: "UCAS 申请系统开放", approx: true },
    { id: "ucas-submit-open", date: new Date(a, 8, 2), en: "UCAS submissions open", zh: "UCAS 开始接受提交", approx: true },
  ]

  if (profile.ieltsStatus !== "done") {
    dates.push({
      id: "ielts",
      date: new Date(a, 8, 1),
      en: "Aim to have IELTS done (7.5 overall, 7.0 each component is typical)",
      zh: "建议完成雅思（常见要求：总分 7.5，单项 7.0）",
      approx: true,
      noteEn: "Our recommendation, not an official deadline. It can also be an offer condition.",
      noteZh: "这是建议时间，不是官方截止日。雅思也可以作为录取条件后补。",
    })
  }

  if (course.test && !course.test.name.startsWith("STEP")) {
    dates.push({
      id: "test-register",
      date: new Date(a, 8, 26),
      en: `Register for ${course.test.name}`,
      zh: `报名 ${course.test.name}`,
      approx: true,
    })
    dates.push({
      id: "test-sit",
      date: new Date(a, 9, isOx ? 22 : 14),
      en: `Sit ${course.test.name}`,
      zh: `参加 ${course.test.name}`,
      approx: true,
      noteEn: isOx ? undefined : "Cambridge test dates can fall before the UCAS deadline.",
      noteZh: isOx ? undefined : "剑桥的笔试可能早于 UCAS 截止日。",
    })
  }

  dates.push({
    id: "ucas-deadline",
    date: ucasDeadline(e),
    en: "UCAS deadline for Oxford and Cambridge (18:00 UK time)",
    zh: "牛津剑桥 UCAS 截止（英国时间 18:00，北京时间次日 01:00）",
    approx: false,
  })

  if (!isOx) {
    dates.push({
      id: "mca",
      date: new Date(a, 9, 22),
      en: "My Cambridge Application questionnaire",
      zh: "剑桥补充申请问卷 (My Cambridge Application)",
      approx: true,
    })
  }

  if (course.writtenWork) {
    dates.push({
      id: "written-work",
      date: new Date(a, 10, 10),
      en: isOx ? "Submit written work" : "Submit written work (set by your college)",
      zh: isOx ? "提交写作样本" : "提交写作样本（以学院要求为准）",
      approx: true,
    })
  }

  dates.push(
    {
      id: "shortlist",
      date: new Date(a, 10, 25),
      en: "Interview shortlisting",
      zh: "面试名单公布",
      approx: true,
    },
    {
      id: "interviews",
      date: new Date(a, 11, 8),
      en: "Interviews (usually online, early to mid December)",
      zh: "面试（通常线上，12 月上中旬）",
      approx: true,
    },
    {
      id: "decisions",
      date: new Date(e, 0, isOx ? 14 : 27),
      en: "Decisions released",
      zh: "公布录取结果",
      approx: true,
    }
  )

  if (course.test?.name.startsWith("STEP")) {
    dates.push({ id: "step", date: new Date(e, 5, 15), en: "Sit STEP (offer condition)", zh: "参加 STEP（录取条件）", approx: true })
  }

  const results =
    profile.curriculum === "alevel"
      ? { date: new Date(e, 7, 13), en: "A-level results", zh: "A-level 放榜" }
      : profile.curriculum === "ib"
        ? { date: new Date(e, 6, 5), en: "IB results", zh: "IB 出分" }
        : { date: new Date(e, 6, 7), en: "AP scores released", zh: "AP 出分" }
  dates.push({ id: "results", ...results, approx: true })

  return dates.sort((x, y) => x.date.getTime() - y.date.getTime())
}

export interface WeeklyTask {
  id: string
  en: string
  zh: string
}

interface TaskTemplate extends WeeklyTask {
  when?: (p: Profile) => boolean
}

const humanities = (p: Profile) => getSubject(p.subject).kind === "humanities"
const stem = (p: Profile) => getSubject(p.subject).kind === "stem"
const hasTest = (p: Profile) => Boolean(getCourse(p.subject, p.university).test)
const hasWrittenWork = (p: Profile) => getCourse(p.subject, p.university).writtenWork
const needsIelts = (p: Profile) => p.ieltsStatus !== "done"

const TASKS: Record<PhaseId, TaskTemplate[]> = {
  explore: [
    { id: "ex-read", en: "Read one chapter beyond the syllabus and write 3 sentences on what you'd question in it", zh: "读一章超纲内容，写 3 句话说明你会质疑什么", when: humanities },
    { id: "ex-problem", en: "Try 3 problems beyond the syllabus and note where you got stuck", zh: "做 3 道超纲题，记录卡住的地方", when: stem },
    { id: "ex-lecture", en: "Watch one university lecture or podcast episode in your subject", zh: "看一个本专业的大学讲座或播客" },
    { id: "ex-interest", en: "Write down one question about your subject you genuinely want answered", zh: "写下一个你真心想弄明白的专业问题" },
    { id: "ex-grades", en: "Review this week's schoolwork; fix one weak topic", zh: "复盘本周课业，补一个薄弱知识点" },
    { id: "ex-english", en: "Read one long-form English article and note 3 precise words or phrases", zh: "读一篇英文长文，记下 3 个精准的表达", when: needsIelts },
  ],
  build: [
    { id: "bu-evidence", en: "Add one item to your evidence bank with a real critique (agree / disagree / why)", zh: "向素材库添加一条素材，写出真实评价（同意/不同意/为什么）" },
    { id: "bu-deep", en: "Pick one book you've started and finish it properly rather than starting another", zh: "选一本读到一半的书认真读完，而不是开新书", when: humanities },
    { id: "bu-project", en: "Spend 2 hours on a project or problem set you could discuss at interview", zh: "花 2 小时做一个面试时能谈的项目或题目", when: stem },
    { id: "bu-source", en: "Find and read a primary source related to your main interest", zh: "找一份与主要兴趣相关的一手史料并阅读", when: (p) => p.subject === "history" },
    { id: "bu-test", en: "Read the specification for your admissions test and do one practice section", zh: "阅读笔试大纲，完成一个练习部分", when: hasTest },
    { id: "bu-ielts", en: "Book or plan your IELTS test date", zh: "预约或规划雅思考试日期", when: (p) => p.ieltsStatus === "not_started" || p.ieltsStatus === "preparing" },
    { id: "bu-teacher", en: "Tell your teacher/referee what you're reading so the reference can match your statement", zh: "告诉老师/推荐人你在读什么，使推荐信与文书呼应" },
  ],
  write: [
    { id: "wr-plan", en: "Map your evidence bank to the three UCAS questions (aim for 2–3 books max in depth)", zh: "把素材对应到 UCAS 三个问题（深入写 2–3 本书即可）" },
    { id: "wr-draft", en: "Write or redraft one answer; then cut anything that summarises instead of arguing", zh: "写或修改一个问题的回答，删掉只在复述而没有论证的句子" },
    { id: "wr-feedback", en: "Run AI feedback on your draft and fix the top issue it raises", zh: "用 AI 反馈检查草稿，解决最主要的问题" },
    { id: "wr-plain", en: "Read your draft aloud; replace any word you wouldn't use when speaking to a tutor", zh: "朗读草稿，替换那些你和导师交谈时不会用的词" },
    { id: "wr-test", en: "Do one timed past paper for your admissions test", zh: "完成一套限时笔试真题", when: hasTest },
    { id: "wr-written", en: "Choose which school essay you'll submit as written work", zh: "选定作为写作样本提交的学校论文", when: hasWrittenWork },
  ],
  submit: [
    { id: "su-final", en: "Check the statement is under 4,000 characters and each answer is at least 350", zh: "确认文书不超过 4,000 字符，每题至少 350 字符" },
    { id: "su-defend", en: "For every book or claim in your statement, prepare to talk about it for 5 minutes", zh: "为文书中每本书、每个观点准备 5 分钟的讨论" },
    { id: "su-reference", en: "Confirm your reference and predicted grades are ready", zh: "确认推荐信和预估成绩已准备好" },
    { id: "su-test", en: "Timed past paper plus review of every mistake", zh: "限时做真题，并复盘每一个错误", when: hasTest },
    { id: "su-submit", en: "Submit on UCAS well before 15 October (don't wait for the last day)", zh: "在 10 月 15 日前尽早提交 UCAS（不要拖到最后一天）" },
  ],
  test: [
    { id: "te-paper", en: "Timed practice paper under exam conditions", zh: "在考试条件下完成一套限时练习", when: hasTest },
    { id: "te-written", en: "Finalise and send your written work", zh: "定稿并提交写作样本", when: hasWrittenWork },
    { id: "te-mca", en: "Complete the My Cambridge Application questionnaire", zh: "完成剑桥补充申请问卷", when: (p) => p.university === "cambridge" },
    { id: "te-reread", en: "Re-read your personal statement and note 5 questions an interviewer might ask", zh: "重读个人陈述，写下面试官可能问的 5 个问题" },
    { id: "te-read", en: "Keep reading: one new chapter or article this week", zh: "继续阅读：本周读一章新内容或一篇文章" },
  ],
  interview: [
    { id: "in-mock", en: "Do one mock interview and ask for honest feedback", zh: "做一次模拟面试，请对方坦诚反馈" },
    { id: "in-aloud", en: "Practise thinking aloud on an unfamiliar problem or text for 20 minutes", zh: "对一个陌生问题或文本练习 20 分钟边想边说" },
    { id: "in-defend", en: "Pick one claim from your statement and argue the opposite side", zh: "选文书中一个观点，站在对立面进行论证" },
    { id: "in-tech", en: "Test your camera, microphone and internet for online interviews", zh: "测试线上面试用的摄像头、麦克风和网络" },
    { id: "in-news", en: "Read around one recent development in your subject", zh: "了解本专业的一个最新进展" },
  ],
  decision: [
    { id: "de-grades", en: "Focus on your predicted grades: one revision block per subject", zh: "专注预估成绩：每科安排一次复习" },
    { id: "de-ielts", en: "If IELTS is an offer condition, book it now", zh: "如果雅思是录取条件，现在就预约", when: needsIelts },
    { id: "de-step", en: "Start STEP preparation: one past question a day", zh: "开始准备 STEP：每天一道真题", when: (p) => p.subject === "maths" && p.university === "cambridge" },
    { id: "de-reflect", en: "Write down what worked in your application process for next steps", zh: "总结申请过程中有效的方法" },
    { id: "de-read", en: "Keep reading for enjoyment in your subject", zh: "继续享受专业阅读" },
  ],
}

export function weekKey(now: Date = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const day = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - day)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

export function weeklyTasks(profile: Profile, phase: PhaseId, now: Date = new Date()): WeeklyTask[] {
  const pool = TASKS[phase].filter((t) => !t.when || t.when(profile))
  const max = 5
  if (pool.length <= max) return pool.map(({ id, en, zh }) => ({ id, en, zh }))
  const weekNum = Math.floor(new Date(weekKey(now)).getTime() / (7 * DAY))
  const start = weekNum % pool.length
  return Array.from({ length: max }, (_, i) => pool[(start + i) % pool.length]).map(({ id, en, zh }) => ({ id, en, zh }))
}
