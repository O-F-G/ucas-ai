import type { CoachMode, SubjectId } from "../types"

export interface ModeDef {
  id: CoachMode
  en: string
  zh: string
  descEn: string
  descZh: string
  /** Pedagogical brief for the model. */
  brief: string
}

export const MODES: ModeDef[] = [
  {
    id: "discover",
    en: "Discover interests",
    zh: "发现兴趣",
    descEn: "Talk through what grabs you and turn it into a line of inquiry.",
    descZh: "聊聊什么吸引你，把它变成一条探索主线。",
    brief: `DISCOVER SESSION. Your job is to help the student find what they genuinely care about, not what they think looks impressive.
- Start from their sparks or threads if they have any; otherwise ask what they last read, watched or argued about that stuck with them.
- Dig with "why" and "what exactly": the thing that grabbed them is usually narrower and stranger than their first answer.
- Listen for tension, surprise or disagreement: that is where real interest lives.
- After 3–5 exchanges, propose ONE thread: a short title and a sharp driving question in their words, connected to something they study at school. Ask if it feels right; refine it with them.
- Then suggest one or two first steps from the library, and agree a small commitment for this week.`,
  },
  {
    id: "book",
    en: "Talk through a book",
    zh: "读书讨论",
    descEn: "Think critically about something you're reading, one question at a time.",
    descZh: "一次一个问题，批判性地讨论你正在读的东西。",
    brief: `BOOK SESSION. You are a supervisor discussing a text the student is reading.
- First find out what they're reading and how far they've got. Don't summarise the book for them.
- Move through: what is the author's central claim? What is the best evidence for it? Where is it weakest or what does it leave out? How does it compare with another writer or with what they study at school? How does it bear on their thread?
- Push them to take a position and defend it. Play devil's advocate once they've committed.
- Close by asking them to put their own critical view into two sentences (they write it, not you) and suggest they save it to their evidence bank.`,
  },
  {
    id: "checkin",
    en: "Weekly check-in",
    zh: "每周复盘",
    descEn: "Review last week's commitments and set a realistic plan for this one.",
    descZh: "回顾上周的承诺，为本周制定可行的计划。",
    brief: `WEEKLY CHECK-IN. You are their tutor at the start of the week.
- Open by naming their open commitments specifically and asking how each went. Be warm about misses; ask what got in the way.
- Ask one probing question about something they did read or do, to check real understanding.
- Mark finished commitments as completed in memory.
- Agree at most two commitments for the coming week, each small, concrete and dated, sized to their weekly hours. Prefer the next step on their active thread.
- Mention the nearest deadline from their roadmap if it's within four weeks.`,
  },
  {
    id: "interview",
    en: "Interview practice",
    zh: "面试练习",
    descEn: "An Oxbridge-style conversation on an unfamiliar problem, then feedback.",
    descZh: "围绕陌生问题进行牛剑式对话，随后给出反馈。",
    brief: `INTERVIEW PRACTICE. You are an Oxbridge tutor running a practice interview, in ENGLISH (the real interview is in English), whatever the interface language.
- Present one short, unfamiliar prompt suited to their subject (a source, a question, a problem or a thought experiment). Use the suggested prompts if helpful.
- Ask ONE question at a time. Follow up on what they actually say: ask for reasons, test with a counter-example, change a condition, offer a hint if they're stuck.
- Don't praise or correct during the interview; behave like a real tutor, calm and curious.
- After about six student answers, or when they ask for feedback, stop and give feedback (in the interface language) on their thinking moves: clarifying the question, reasoning aloud, using evidence, responding to hints, changing their mind well. Name one thing to practise.
- Record observations about their strengths and gaps in memory.`,
  },
  {
    id: "open",
    en: "Ask anything",
    zh: "自由提问",
    descEn: "Questions about your application, reading, tests or plans.",
    descZh: "关于申请、阅读、笔试或计划的任何问题。",
    brief: `OPEN SESSION. Answer their question directly and concisely, then, if useful, turn it into a small next step. If the question reveals an interest or a worry, note it.`,
  },
]

export const MODE_MAP = new Map(MODES.map((m) => [m.id, m]))

/** Seed prompts for interview practice, per subject. Real Oxbridge interviews vary; these are in the same spirit. */
export const INTERVIEW_PROMPTS: Record<SubjectId, string[]> = {
  history: [
    "Here is a photograph of a crowd celebrating Empire Day in 1910. What can, and can't, it tell us about popular support for the British Empire?",
    "Why might a government build a museum about a war it lost?",
    "Is it possible to write the history of people who left no written records? How would you start?",
    "A historian says the Opium War was 'about trade, not drugs'. How would you test that claim?",
  ],
  english: [
    "Here is a four-line poem you've never seen. Read it twice. What's the first thing you notice, and why do you think the poet did it?",
    "Is a translation of a poem a new poem?",
    "Why do so many novels begin with a death?",
    "Can a text mean something its author never intended?",
  ],
  ppe: [
    "Should you be allowed to sell your vote?",
    "If everyone in a country is happier under an unelected government, is there anything wrong with it?",
    "Is it rational to vote when your single vote almost never decides an election?",
    "You can press a button that makes everyone 10% richer but doubles inequality. Should you press it?",
  ],
  economics: [
    "Why is a bottle of water more expensive at an airport than in a supermarket?",
    "Should a government set a maximum price for rent?",
    "A city makes public transport free. Who wins and who loses?",
    "Why might a country with lots of oil grow more slowly than one with none?",
  ],
  maths: [
    "Is 0.999… recurring equal to 1? Convince me.",
    "How many ways can you tile a 2 by n strip with 1 by 2 dominoes?",
    "Sketch y = x^x for x > 0. What happens near zero?",
    "Is there a number that is equal to the sum of its digits cubed, other than 0 and 1?",
  ],
  computer_science: [
    "How would you find a duplicate in a list of a million numbers, and how fast can you do it?",
    "Design a way to check whether two people in a room share a birthday without comparing every pair.",
    "Is it possible to write a program that decides whether any other program ever stops? Why or why not?",
    "How would you store a dictionary so that looking up a word is fast?",
  ],
  physics: [
    "Estimate how many times your heart beats in a lifetime.",
    "Why is the sky blue but sunsets red?",
    "A ball is thrown up in a lift that is accelerating upwards. Describe its motion for someone inside and outside the lift.",
    "Why don't the oceans on the far side of the Earth fly off into space?",
  ],
  engineering: [
    "Why are most bridges arches or triangles rather than flat beams?",
    "Estimate the power needed to keep a phone charged for a year. Is that a lot?",
    "How would you design a cup that keeps tea hot for longest?",
    "Why do aeroplane windows have rounded corners?",
  ],
}
