import { CHAR_LIMIT, MIN_PER_QUESTION } from "./guide"
import type {
  EvidenceItem,
  FeedbackIssue,
  Lang,
  QuestionFeedback,
  Scores,
  StatementAnswers,
  StatementQuestionId,
} from "./types"

/**
 * Rule-based statement analysis. Used for demo mode, as the fallback when Jev is
 * unavailable, and as extra signal passed to LLM feedback. Deliberately conservative:
 * it flags patterns from the guide, it never proposes replacement wording.
 */

const FLORID = [
  "heretofore",
  "myriad",
  "plethora",
  "gleaned",
  "glean",
  "enthralled",
  "enthralling",
  "captivating",
  "captivated",
  "enticed",
  "multifaceted",
  "multi-faceted",
  "delve",
  "delved",
  "delving",
  "sine qua non",
  "exposition",
  "tapestry",
  "quintessential",
  "juxtaposition",
  "paradigm",
  "ubiquitous",
  "inexorable",
  "axiomatic",
  "insatiable",
  "unequalled",
  "unparalleled",
  "profoundly",
  "indubitably",
  "sophistry",
  "obfuscation",
  "thereby",
  "whilst",
  "nevertheless, it is",
  "it is imperative",
  "ignited my passion",
  "sparked my passion",
  "burning passion",
  "thirst for knowledge",
  "relish the opportunity",
]

// "whilst" is common British usage; count it only lightly.
const LIGHT_FLORID = new Set(["whilst", "thereby"])

const GENERIC = [
  "ever since i was",
  "from a young age",
  "from an early age",
  "i have always been passionate",
  "i have always been fascinated",
  "i have always been interested",
  "i find the subject fascinating",
  "fascinating subject",
  "appreciate the past as a whole",
  "in an increasingly global",
  "in today's society",
  "in today's world",
  "since the dawn of time",
  "throughout history",
  "a breadth of skills",
  "wide range of skills",
]

const CAREER = [/\bcareer\b/i, /\bbecome a (lawyer|banker|consultant|doctor|diplomat|politician|journalist)\b/i, /\bfuture job\b/i, /\bwell[- ]paid\b/i, /\bprofession\b/i]

/** Strong signs of judging an argument: taking a position, weighing, rejecting. */
const CRITICAL_STRONG = [
  /\b(most|more|less|un|not) ?persuad(ed|ing|es|ive)\b/i,
  /\bpersuaded (me|by)\b/i,
  /\b(more|less|un|not) ?convinc(ed|ing)\b/i,
  /\bconvinced me\b/i,
  /\bdisagree(d|s)?\b/i,
  /\bcontrary to\b/i,
  /\bchalleng(e|ed|ing|es) (the|this|his|her|their|its|received|a)\b/i,
  /\bquestion(ed|ing)? whether\b/i,
  /\bweak(er|ness|nesses)\b/i,
  /\blimitation(s)?\b/i,
  /\boverlook(s|ed)?\b/i,
  /\bunderplay(s|ed)?\b/i,
  /\boverstat(e|es|ed)\b/i,
  /\bmisunderstood|misrepresent(ed)?\b/i,
  /\bdistort(ed|ion|s)?\b/i,
  /\bi (would|do) not (support|accept|agree)\b/i,
  /\bwary of\b/i,
  /\bvindicated\b/i,
  /\bfutile\b/i,
  /\bunfair\b/i,
  /\bthan [A-Z][a-z]+ (and [A-Z][a-z]+ )?(cite|argue|claim|suggest)s?\b/,
  /\b(like|unlike) [A-Z][a-z]+,? i\b/,
]

/** Weaker signals: contrast and argument vocabulary. Only count lightly. */
const CRITICAL_WEAK = [
  /\b(although|though|whereas|however|nonetheless|nevertheless)\b/i,
  /\bin contrast\b/i,
  /\b(argues|argued|argument|claim(s|ed)?)\b/i,
  /\bevidence\b/i,
  /\binterpretation(s)?\b/i,
  /\bbias(ed)?\b/i,
  /\bstrength(s)?\b/i,
]

function criticalWeight(s: string) {
  return CRITICAL_STRONG.filter((re) => re.test(s)).length + 0.3 * CRITICAL_WEAK.filter((re) => re.test(s)).length
}

const REFLECTION = [
  /\bthis (showed|shows|made|led|helped|convinced|taught|emphasised|emphasized|highlighted|demonstrates|demonstrated) (me|clear)\b/i,
  /\bshowed me\b/i,
  /\bmade me (realise|realize|reconsider|question|think)\b/i,
  /\bi (realised|realized|noticed|discovered|learnt|learned|concluded)\b/i,
  /\bi (found|saw) (that|how|why|little|no|the lack)\b/i,
  /\bled me to\b/i,
  /\bforced me to\b/i,
  /\bi (now|began to) (see|think|understand|question)\b/i,
  /\bmy (understanding|view|perception|conclusion) (of|was|has|changed)\b/i,
  /\breconsider\b/i,
  /\bin retrospect\b/i,
  /\bfor me, this\b/i,
]

const NARRATIVE = [
  /\bwhen i was (a child|young|little|\d+|ten|eleven|twelve|nine|eight|seven|six|five)\b/i,
  /\bas a child\b/i,
  /\bat the age of\b/i,
  /\bmy (grand)?(parents|father|mother|grandmother|grandfather|cousins?)\b/i,
  /\bi (visited|travelled|traveled|went to)\b/i,
  /\bi (still )?remember\b/i,
  /\bon (a|one) (trip|holiday|visit)\b/i,
  /\bduring (a|one|my) (trip|holiday|visit|summer)\b/i,
]

const READING_LIST =
  /\b(i (have )?(also )?read|books? (such as|like|including)|works? (such as|like|including))\b[^.!?]{0,120}?,\s*[^.!?,]{2,60},\s*[^.!?,]{2,60}\s*,?\s*and\b/i

function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+(?=[A-Z“"'‘(])/)
    .map((s) => s.trim())
    .filter(Boolean)
}

function wordCount(s: string) {
  return s.trim().split(/\s+/).filter(Boolean).length
}

/** Clamp an excerpt to at most `max` words so feedback quotes the student but never reproduces whole passages. */
export function shortExcerpt(s: string, max = 14): string {
  const words = s.trim().split(/\s+/)
  return words.length <= max ? s.trim() : words.slice(0, max).join(" ") + " …"
}

interface Quoted {
  text: string
  words: number
}

function findQuoted(text: string): Quoted[] {
  const out: Quoted[] = []
  const patterns = [/“([^”]{2,600})”/g, /"([^"]{2,600})"/g, /‘([^’]{2,600})’/g, /(?<![A-Za-z])'([^']{2,600})'(?![A-Za-z])/g]
  for (const re of patterns) {
    for (const m of text.matchAll(re)) out.push({ text: m[1], words: wordCount(m[1]) })
  }
  return out
}

function isTitle(q: Quoted) {
  return q.words <= 8 && /^[A-Z0-9]/.test(q.text.trim())
}

export interface Analysis {
  totalChars: number
  perQuestionChars: Record<StatementQuestionId, number>
  florid: string[]
  generic: string[]
  career: boolean
  longQuotes: Quoted[]
  quoteRatio: number
  titles: string[]
  listingSentences: string[]
  unreflectedStories: string[]
  criticalSentences: string[]
  reflectionSentences: string[]
  criticalDensity: number
  reflectionDensity: number
  scores: Scores
}

const clamp = (n: number) => Math.max(0, Math.min(10, Math.round(n * 10) / 10))

export function analyse(answers: StatementAnswers, evidence: EvidenceItem[] = []): Analysis {
  const text = [answers[1], answers[2], answers[3]].join("\n\n").trim()
  const lower = text.toLowerCase()
  const totalChars = answers[1].length + answers[2].length + answers[3].length
  const sentences = splitSentences(text)
  const kChars = Math.max(text.length, 400) / 1000

  const florid: string[] = []
  let floridWeight = 0
  for (const w of FLORID) {
    const re = new RegExp(`\\b${w.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")}\\b`, "gi")
    const n = (lower.match(re) ?? []).length
    if (n > 0) {
      florid.push(w)
      floridWeight += n * (LIGHT_FLORID.has(w) ? 0.25 : 1)
    }
  }

  const generic = GENERIC.filter((g) => lower.includes(g))
  const career = CAREER.some((re) => re.test(answers[1]))

  const quoted = findQuoted(text)
  const longQuotes = quoted.filter((q) => q.words >= 12)
  const quoteChars = quoted.filter((q) => !isTitle(q)).reduce((a, q) => a + q.text.length, 0)
  const quoteRatio = text.length ? quoteChars / text.length : 0
  const titles = Array.from(new Set(quoted.filter(isTitle).map((q) => q.text.trim())))

  const listingSentences: string[] = []
  const criticalSentences: string[] = []
  const reflectionSentences: string[] = []
  const unreflectedStories: string[] = []

  let criticalTotal = 0
  sentences.forEach((s, i) => {
    const critical = criticalWeight(s)
    const reflective = REFLECTION.some((re) => re.test(s))
    criticalTotal += critical
    if (critical >= 1) criticalSentences.push(s)
    if (reflective) reflectionSentences.push(s)

    const titlesInSentence = findQuoted(s).filter(isTitle).length
    if ((titlesInSentence >= 3 || READING_LIST.test(s)) && critical < 1) listingSentences.push(s)
    else if (titlesInSentence >= 2 && critical < 0.5 && !reflective) listingSentences.push(s)

    if (NARRATIVE.some((re) => re.test(s))) {
      const window = sentences.slice(i, i + 3).join(" ")
      const reflected = REFLECTION.some((re) => re.test(window)) || criticalWeight(window) >= 1
      if (!reflected) unreflectedStories.push(s)
    }
  })

  const criticalDensity = criticalTotal / kChars
  const reflectionDensity = reflectionSentences.length / kChars
  const books = evidence.filter((e) => e.type === "book")
  const breadth = Math.max(titles.length, books.length)

  const scores: Scores = {
    criticalEngagement: clamp(2 + criticalDensity * 2.2 - listingSentences.length * 0.8),
    depthOverBreadth: clamp(10 - listingSentences.length * 2 - Math.max(0, breadth - 5) * 0.8),
    plainLanguage: clamp(10 - floridWeight * 1.2 - generic.length * 1.2),
    reflection: clamp(2.5 + reflectionDensity * 2 - unreflectedStories.length * 2),
    quotationUse: clamp(10 - longQuotes.length * 2.5 - quoteRatio * 60),
  }

  return {
    totalChars,
    perQuestionChars: { 1: answers[1].length, 2: answers[2].length, 3: answers[3].length },
    florid,
    generic,
    career,
    longQuotes,
    quoteRatio,
    titles,
    listingSentences,
    unreflectedStories,
    criticalSentences,
    reflectionSentences,
    criticalDensity,
    reflectionDensity,
    scores,
  }
}

type Bi = { en: string; zh: string }
const L = (lang: Lang, b: Bi) => (lang === "zh" ? b.zh : b.en)

function whichQuestion(answers: StatementAnswers, snippet: string): StatementQuestionId {
  const probe = snippet.slice(0, 40)
  for (const q of [1, 2, 3] as StatementQuestionId[]) if (answers[q].replace(/\s+/g, " ").includes(probe)) return q
  return 1
}

/** Turn an analysis into critique-only feedback. No replacement wording is ever produced. */
export function heuristicFeedback(
  answers: StatementAnswers,
  evidence: EvidenceItem[],
  lang: Lang
): { summary: string; perQuestion: QuestionFeedback[]; nextSteps: string[]; analysis: Analysis } {
  const a = analyse(answers, evidence)
  const per: Record<StatementQuestionId, QuestionFeedback> = {
    1: { question: 1, strengths: [], issues: [] },
    2: { question: 2, strengths: [], issues: [] },
    3: { question: 3, strengths: [], issues: [] },
  }
  const push = (q: StatementQuestionId, issue: FeedbackIssue) => per[q].issues.push(issue)

  for (const q of [1, 2, 3] as StatementQuestionId[]) {
    const n = a.perQuestionChars[q]
    if (n > 0 && n < MIN_PER_QUESTION) {
      push(q, {
        kind: "length",
        comment: L(lang, {
          en: `This answer is ${n} characters; UCAS requires at least ${MIN_PER_QUESTION}.`,
          zh: `这一题只有 ${n} 个字符，UCAS 要求至少 ${MIN_PER_QUESTION} 个。`,
        }),
      })
    }
  }
  if (a.totalChars > CHAR_LIMIT) {
    push(3, {
      kind: "length",
      comment: L(lang, {
        en: `The statement is ${a.totalChars} characters, over the ${CHAR_LIMIT} limit. Look for sentences that summarise rather than argue.`,
        zh: `文书共 ${a.totalChars} 个字符，超过 ${CHAR_LIMIT} 上限。找找那些只在复述、没有论证的句子。`,
      }),
    })
  }

  a.listingSentences.slice(0, 3).forEach((s) =>
    push(whichQuestion(answers, s), {
      kind: "listing",
      excerpt: shortExcerpt(s),
      comment: L(lang, {
        en: "This reads like a reading list. Naming several works without weighing them tells the tutor only that you've seen the titles.",
        zh: "这里像在列书单。只列出几部作品而不加以评判，导师只能知道你见过这些书名。",
      }),
      prompt: L(lang, {
        en: "Which one of these would you actually argue about for ten minutes? What does it get wrong, or what did it change in your thinking?",
        zh: "其中哪一本你真的能讨论十分钟？它哪里有问题，或改变了你的什么想法？",
      }),
    })
  )

  if (a.titles.length > 6) {
    push(2, {
      kind: "listing",
      comment: L(lang, {
        en: `You mention about ${a.titles.length} titles. Tutors prefer deep engagement with 2–3 works; each extra title is a question at interview.`,
        zh: `你提到了约 ${a.titles.length} 个书名/作品。导师更看重对 2–3 部作品的深入思考；每多一本，面试时就多一个会被追问的点。`,
      }),
      prompt: L(lang, {
        en: "Which titles are you mentioning for show rather than because you have something to say about them?",
        zh: "哪些书是为了“好看”而提，而不是因为你真的有话要说？",
      }),
    })
  }

  if (a.florid.length > 0) {
    const heavy = a.florid.filter((w) => !LIGHT_FLORID.has(w))
    if (heavy.length > 0) {
      const sentence = a.criticalSentences.concat(a.reflectionSentences, splitSentences([answers[1], answers[2], answers[3]].join(" "))).find((s) =>
        heavy.some((w) => s.toLowerCase().includes(w))
      )
      push(sentence ? whichQuestion(answers, sentence) : 1, {
        kind: "florid",
        excerpt: sentence ? shortExcerpt(sentence) : undefined,
        comment: L(lang, {
          en: `Watch the vocabulary: ${heavy.slice(0, 5).map((w) => `"${w}"`).join(", ")}. Words chosen to sound clever waste characters and can suggest you're struggling to be precise.`,
          zh: `注意用词：${heavy.slice(0, 5).map((w) => `“${w}”`).join("、")}。为了显得聪明而用的词会浪费字符，还可能让人觉得你表达不够精准。`,
        }),
        prompt: L(lang, {
          en: "How would you say this sentence out loud to a tutor across a table?",
          zh: "如果面对面跟导师说这句话，你会怎么说？",
        }),
      })
    }
  }

  if (a.generic.length > 0) {
    push(1, {
      kind: "generic",
      excerpt: a.generic[0],
      comment: L(lang, {
        en: "This is a sentence any applicant could write. It tells the tutor nothing about you or your thinking.",
        zh: "这句话任何申请人都能写，没有告诉导师任何关于你或你思考的信息。",
      }),
      prompt: L(lang, {
        en: "What specific question, period, problem or text actually drew you in?",
        zh: "真正吸引你的是哪个具体的问题、时期、难题或文本？",
      }),
    })
  }

  a.longQuotes.slice(0, 2).forEach((q) =>
    push(whichQuestion(answers, q.text), {
      kind: "quotation",
      excerpt: shortExcerpt(q.text, 10),
      comment: L(lang, {
        en: `A ${q.words}-word quotation. Every character of someone else's words is one fewer for your own ideas.`,
        zh: `这里引用了 ${q.words} 个词。别人的话每多一个字符，你自己的观点就少一个字符的空间。`,
      }),
      prompt: L(lang, {
        en: "What is your own point about this idea? Could a short reference to the author carry it instead?",
        zh: "你对这个观点有什么自己的看法？能否只简短提及作者来表达？",
      }),
    })
  )

  a.unreflectedStories.slice(0, 2).forEach((s) =>
    push(whichQuestion(answers, s), {
      kind: "storytelling",
      excerpt: shortExcerpt(s),
      comment: L(lang, {
        en: "An anecdote with no reflection. A brief spark is fine, but only if you show how your understanding changed.",
        zh: "这是一个没有反思的故事。简短的起因可以写，但要说明你的理解因此发生了什么变化。",
      }),
      prompt: L(lang, {
        en: "What do you think about this experience now that you didn't then?",
        zh: "现在回看这段经历，你有了哪些当时没有的想法？",
      }),
    })
  )

  if (a.career) {
    push(1, {
      kind: "motivation",
      comment: L(lang, {
        en: "Career plans come through in your first answer. Tutors want to see interest in the subject for its own sake.",
        zh: "第一题中出现了职业规划。导师希望看到你对学科本身的兴趣。",
      }),
      prompt: L(lang, {
        en: "If the subject led to no job at all, what would still make you want to study it?",
        zh: "如果这个专业完全不能带来工作，你还会因为什么想学它？",
      }),
    })
  }

  const topCritical = [...a.criticalSentences].sort((x, y) => criticalWeight(y) - criticalWeight(x))[0]
  if (topCritical && a.scores.criticalEngagement >= 6) {
    per[whichQuestion(answers, topCritical)].strengths.push(
      L(lang, {
        en: `You weigh arguments rather than summarise them, e.g. "${shortExcerpt(topCritical)}".`,
        zh: `你在权衡论点，而不是复述，例如 “${shortExcerpt(topCritical)}”。`,
      })
    )
  }
  const topReflect = a.reflectionSentences[0]
  if (topReflect && a.scores.reflection >= 6) {
    per[whichQuestion(answers, topReflect)].strengths.push(
      L(lang, {
        en: `You draw conclusions from your experiences, e.g. "${shortExcerpt(topReflect)}".`,
        zh: `你能从经历中得出结论，例如 “${shortExcerpt(topReflect)}”。`,
      })
    )
  }
  if (a.scores.plainLanguage >= 8.5 && a.totalChars > 800) {
    per[1].strengths.push(L(lang, { en: "The prose is mostly plain and direct.", zh: "行文大体朴实直接。" }))
  }

  const weakest = (Object.entries(a.scores) as [keyof Scores, number][]).sort((x, y) => x[1] - y[1]).slice(0, 2)
  const stepText: Record<keyof Scores, Bi> = {
    criticalEngagement: {
      en: "For each book or project, add one sentence on what you found unpersuasive or limited, and why.",
      zh: "每提到一本书或一个项目，补一句你觉得哪里不够有说服力或有局限，以及原因。",
    },
    depthOverBreadth: {
      en: "Cut the list down to the 2–3 works you know best and go deeper on those.",
      zh: "把书单缩减到你最熟悉的 2–3 部，并在这些上写得更深入。",
    },
    plainLanguage: {
      en: "Read the statement aloud and mark every word you wouldn't use when speaking.",
      zh: "朗读文书，标出所有你说话时不会用的词。",
    },
    reflection: {
      en: "After each experience, ask yourself: what did this change in how I think about the subject?",
      zh: "每写完一段经历，问问自己：它改变了我对这个学科的什么看法？",
    },
    quotationUse: {
      en: "Replace long quotations with your own summary of the idea and your response to it.",
      zh: "把长引用换成你对观点的概括和回应。",
    },
  }
  const nextSteps = weakest.map(([k]) => L(lang, stepText[k]))
  nextSteps.push(
    L(lang, {
      en: "Check that every claim in the statement is something you could defend at interview.",
      zh: "确认文书中的每个观点你都能在面试中为之辩护。",
    })
  )

  const avg = Object.values(a.scores).reduce((x, y) => x + y, 0) / 5
  const summary =
    avg >= 7.5
      ? L(lang, {
          en: "A strong draft: it engages critically with a small number of works and mostly avoids the common traps. Focus on precision.",
          zh: "这是一份不错的草稿：对少数作品有批判性思考，也基本避开了常见问题。接下来专注于表达的精准。",
        })
      : avg >= 5
        ? L(lang, {
            en: "A workable draft with some good moments, but parts still describe rather than argue. The issues below are where a tutor would push back.",
            zh: "草稿可用，有一些亮点，但部分内容仍在描述而非论证。下面列出的是导师可能会质疑的地方。",
          })
        : L(lang, {
            en: "This draft mostly tells the tutor what you've read or done rather than what you think. Focus on fewer works and your own judgements about them.",
            zh: "这份草稿主要在告诉导师你读过、做过什么，而不是你怎么想。请聚焦更少的作品，写出你自己的判断。",
          })

  return { summary, perQuestion: [per[1], per[2], per[3]], nextSteps, analysis: a }
}
