import { demoCoachReply } from "../ai/demo"
import { CATALOG } from "../discovery/catalog"
import { recommend, suggestThreads } from "../discovery/recommend"
import { SPARKS } from "../discovery/sparks"
import { TAG_MAP } from "../discovery/tags"
import type { Lang, MemoryUpdate, Profile } from "../types"
import { INTERVIEW_PROMPTS } from "./modes"
import type { CoachRequestContext } from "./prompt"

interface Turn {
  role: "user" | "assistant"
  content: string
}

export interface CoachReply {
  reply: string
  memory?: MemoryUpdate
}

const excerpt = (s: string, n = 12) => {
  const w = s.trim().replace(/\s+/g, " ").split(" ")
  return w.length <= n ? s.trim() : w.slice(0, n).join(" ") + "…"
}

const isNo = (s: string) => /^\s*(no|nope|not really|nah|不|不是|不对|没有)\b/i.test(s)
const saidDone = (s: string) => /\b(done|did it|finished|completed|read it|managed)\b|完成|做完|读完/i.test(s) && !/\b(didn'?t|not yet|haven'?t)\b|没有|还没/i.test(s)

function hash(s: string) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

/** Rule-based tutor used when no AI provider is configured. Mirrors the modes' pedagogy. */
export function demoCoach(profile: Profile, ctx: CoachRequestContext, lang: Lang, turns: Turn[], sessionId: string, now = new Date()): CoachReply {
  const zh = lang === "zh"
  const L = (en: string, z: string) => (zh ? z : en)
  const userTurns = turns.filter((t) => t.role === "user")
  const n = userTurns.length
  const last = userTurns.at(-1)?.content ?? ""
  const m = ctx.model
  const recs = recommend(m, ctx.library, profile, { limit: 3 })

  switch (ctx.mode) {
    case "discover": {
      const hooked = Object.entries(m.sparks)
        .filter(([, r]) => r === "hooked" || r === "disagree")
        .map(([id]) => SPARKS.find((s) => s.id === id))
        .filter(Boolean)
      const spark = hooked[0]
      if (n === 0) {
        return {
          reply: spark
            ? L(
                `Let's find the thread worth pulling. You reacted strongly to: **“${spark!.en}”**\n\nWhat exactly grabbed you: the question itself, a story behind it, or that you disagree with the usual answer?`,
                `我们来找一条值得深挖的线索。你对这个问题反应强烈：**“${spark!.zh}”**\n\n到底是什么吸引了你：问题本身、背后的故事，还是你不同意通常的答案？`
              )
            : L(
                "Let's find what you genuinely care about. What's something you've read, watched or argued about recently that you keep coming back to?",
                "我们来找找你真正在乎的东西。最近有什么你读过、看过或争论过、总是忍不住回想的内容？"
              ),
        }
      }
      if (n === 1) {
        return {
          reply: L(
            `You said: “${excerpt(last)}”. Let's make it sharper. What is the one thing about it you'd most like to find out? Try to phrase it as a question you can't answer yet.`,
            `你说：“${excerpt(last)}”。我们让它更具体一些。关于它，你最想弄清楚的是什么？试着把它写成一个你目前还答不出来的问题。`
          ),
        }
      }
      if (n === 2) {
        return {
          reply: L(
            "That's a real question. Where did you first run into it: in class, a book, the news, family conversations? And does it connect to anything you study at school?",
            "这是个真问题。你最初是在哪里遇到它的：课堂、书、新闻，还是家里的讨论？它和你在学校学的内容有联系吗？"
          ),
        }
      }
      if (n === 3) {
        const suggestion = suggestThreads(m, profile.subject, 1)[0]
        const ownQuestion = /\?|？/.test(userTurns[1]?.content ?? "")
        const question = ownQuestion ? userTurns[1].content.trim() : suggestion ? L(suggestion.question.en, suggestion.question.zh) : userTurns[1]?.content.trim()
        const tag = suggestion?.tag ?? spark?.tags[0]
        const title = suggestion ? L(suggestion.title.en, suggestion.title.zh) : excerpt(userTurns[1]?.content ?? L("My question", "我的问题"), 6)
        const top = recommend(m, ctx.library, profile, { limit: 2, thread: { id: "", title, question, why: "", tags: tag ? [tag] : [], status: "active", createdAt: 0 } })
        const recLines = top.map((r) => `- **${r.resource.title}** (${r.resource.author}): ${zh ? r.resource.askZh : r.resource.askEn}`).join("\n")
        return {
          reply: L(
            `Here's a thread I think you've found:\n\n**${title}**\n“${question}”\n\nIt fits because you keep coming back to it and it links to your studies. Does that wording feel right, or would you change it?\n\nGood first steps:\n${recLines}`,
            `我觉得你找到了一条探索主线：\n\n**${title}**\n“${question}”\n\n它适合你，因为你反复回到这个问题，而且它和你的学习有关。这个表述合适吗？你想改一改吗？\n\n不错的起步：\n${recLines}`
          ),
          memory: {
            threads: [{ title, question, why: excerpt(userTurns[0]?.content ?? "", 30), tags: tag ? [tag] : [] }],
            interests: tag ? [{ label: TAG_MAP.get(tag)?.en ?? tag, strength: 4, evidence: excerpt(userTurns[0]?.content ?? "", 20) }] : [],
            recommend: top.map((r) => r.resource.id),
          },
        }
      }
      if (isNo(last)) {
        return { reply: L("Fair enough. How would you word the question in your own terms?", "没问题。你会怎样用自己的话表述这个问题？") }
      }
      if (n > 4) {
        return {
          reply: L(
            "You're set for this week. Two ways to keep going: once you've started reading, open a **Talk through a book** session and we'll argue with it together; or come back for a **Weekly check-in** in a few days.",
            "这周的计划已经定好。接下来有两种方式：开始阅读后，打开一次**读书讨论**，我们一起和书辩论；或者过几天回来做一次**每周复盘**。"
          ),
        }
      }
      const first = recs[0]?.resource
      return {
        reply: L(
          `Good. Let's make it real this week${first ? `: start **${first.title}** and, as you read, look for this: ${first.askEn}` : ": spend an hour reading around your question and note one claim you disagree with."}\n\nI've added it as a commitment for the next seven days. We'll look at how it went at your next check-in.`,
          `很好。这周就开始行动${first ? `：开始读 **${first.title}**，阅读时关注：${first.askZh}` : "：花一小时围绕你的问题阅读，记下一个你不同意的观点。"}\n\n我已把它记为未来七天的承诺。下次复盘时我们一起看看进展。`
        ),
        memory: { commitments: [{ text: first ? `Start "${first.title}": ${first.askEn}` : "Read around my thread for an hour and note one claim I disagree with", dueInDays: 7 }] },
      }
    }

    case "book": {
      const found =
        CATALOG.find((r) => ctx.focus === r.id) ??
        CATALOG.find((r) => userTurns.some((t) => t.content.toLowerCase().includes(r.title.toLowerCase().slice(0, 14)) || (r.zhTitle && t.content.includes(r.zhTitle))))
      const who = found ? found.author.split(" & ")[0] : L("the author", "作者")
      const steps: [string, string][] = [
        ctx.focus && found
          ? [`Let's talk about **${found.title}**. How far have you got, and what's your first reaction so far?`, `我们来聊聊 **${found.title}**。你读到哪里了？目前的第一反应是什么？`]
          : ["What are you reading at the moment, and how far have you got?", "你现在在读什么？读到哪里了？"],
        [`In one sentence, in your own words: what is ${who}'s central claim?`, `用一句话、用你自己的话说：${who}的核心论点是什么？`],
        ["What's the strongest piece of evidence they give for it? Be specific.", "他们为这个论点给出的最有力的证据是什么？请具体说。"],
        [
          `Now the harder part: where is the argument weakest, or what does it leave out?${found ? `\n\nA way in: ${found.askEn}` : ""}`,
          `现在是更难的部分：论证最薄弱的地方在哪里，或者它遗漏了什么？${found ? `\n\n一个切入点：${found.askZh}` : ""}`,
        ],
        [
          "Compare it with another writer, or with something you've studied at school. Who is more convincing, and why?",
          "把它和另一位作者、或你在学校学过的内容比较。谁更有说服力？为什么？",
        ],
        [
          "Good thinking. Now put your own view into two sentences, in your words: what you think, and why. Then save it to your evidence bank (Statement → Evidence bank). That's exactly the kind of material tutors want to see.",
          "思考得很好。现在用两句话、用你自己的话写下你的观点：你怎么想、为什么。然后把它存进素材库（个人陈述 → 素材库）。这正是导师想看到的内容。",
        ],
      ]
      if (n < steps.length - 1 || n === 0) {
        const [en, z] = steps[Math.min(n, steps.length - 1)]
        const quote = n >= 2 ? L(`You said: “${excerpt(last)}”. `, `你说：“${excerpt(last)}”。`) : ""
        return { reply: quote + L(en, z) }
      }
      if (n === steps.length - 1) {
        const [en, z] = steps[n]
        return {
          reply: L(en, z),
          memory: {
            commitments: [{ text: `Save a two-sentence critique of ${found ? `"${found.title}"` : "my current book"} to the evidence bank`, dueInDays: 3 }],
            observations: [{ kind: "strength", text: `Worked through a structured critique of ${found ? found.title : "a book"} in a book session` }],
          },
        }
      }
      const next = recs.find((r) => r.resource.id !== found?.id)?.resource
      return {
        reply: L(
          `Nice. When you're ready for the next one${next ? `, try **${next.title}** (${next.author}). While reading: ${next.askEn}` : ", pick something that disagrees with this book."}`,
          `很好。准备好读下一本时${next ? `，试试 **${next.title}**（${next.author}）。阅读时：${next.askZh}` : "，找一本和这本书观点相左的书。"}`
        ),
        memory: next ? { recommend: [next.id] } : undefined,
      }
    }

    case "checkin": {
      const open = m.commitments.filter((c) => c.status === "open")
      if (n === 0) {
        if (!open.length)
          return {
            reply: L(
              "Welcome back. You don't have any commitments with me yet. What did you manage on your application this week, even something small?",
              "欢迎回来。你还没有和我约定任何承诺。这周你在申请上做了什么？哪怕是很小的事。"
            ),
          }
        const list = open.map((c, i) => `${i + 1}. ${c.text} (${L("due", "截止")} ${c.due})`).join("\n")
        return { reply: L(`Welcome back. Last time you agreed to:\n\n${list}\n\nHow did each of these go?`, `欢迎回来。上次你约定了：\n\n${list}\n\n每一项进展如何？`) }
      }
      if (n === 1) {
        const done = saidDone(last)
        return {
          reply: done
            ? L(
                "Good work. Tell me one thing from it that surprised you, or that you disagreed with. Be specific.",
                "做得好。说一件让你意外、或你不同意的事。请具体一些。"
              )
            : L(
                "That's normal; weeks get away from everyone. What got in the way? Let's make next week's plan smaller and more realistic.",
                "这很正常，谁都有忙不过来的时候。是什么阻碍了你？我们把下周的计划定得更小、更现实一些。"
              ),
          memory: done && open.length ? { completed: open.map((c) => c.id) } : undefined,
        }
      }
      if (n === 2) {
        const thread = m.threads.find((t) => t.status === "active")
        const next = (thread ? recommend(m, ctx.library, profile, { thread, limit: 1 })[0] : recs[0])?.resource
        const hours = m.weeklyHours
        const insight = last.trim().split(/\s+/).length >= 8
        const ack = insight
          ? L(
              `“${excerpt(last, 20)}” That's a genuine observation, and exactly the kind of thing worth writing up in your own words.\n\n`,
              `“${excerpt(last, 20)}” 这是一个真正的观察，正是值得用自己的话写下来的内容。\n\n`
            )
          : ""
        return {
          reply:
            ack +
            L(
            `Here's a plan for the next seven days, sized for about ${hours} hours:\n\n1. ${next ? `**${next.title}**: ${next.askEn}` : "Read one chapter around your thread and note one claim you'd challenge."}\n2. Write three sentences in your evidence bank about what you think, not what the book says.\n\nDoes that feel doable?`,
            `这是未来七天的计划，大约 ${hours} 小时：\n\n1. ${next ? `**${next.title}**：${next.askZh}` : "围绕你的主线读一章，记下一个你想质疑的观点。"}\n2. 在素材库写三句话：写你怎么想，而不是书里说了什么。\n\n这样可行吗？`
          ),
          memory: {
            commitments: [
              { text: next ? `${next.title}: ${next.askEn}` : "Read one chapter around my thread and note one claim to challenge", dueInDays: 7 },
              { text: "Write three sentences of my own view in the evidence bank", dueInDays: 7 },
            ],
            observations: insight ? [{ kind: "fact", text: `Noticed while reading: ${excerpt(last, 30)}` }] : [],
            recommend: next ? [next.id] : [],
          },
        }
      }
      return {
        reply: isNo(last)
          ? L("No problem. Which one should we drop or shrink?", "没问题。我们去掉或缩小哪一项？")
          : L("Great. I'll ask you about it next week. Anything else on your mind?", "很好。下周我会问你进展。还有别的想聊的吗？"),
      }
    }

    case "interview": {
      const prompts = INTERVIEW_PROMPTS[profile.subject]
      const prompt = prompts[hash(sessionId) % prompts.length]
      const wantsFeedback = /\b(feedback|how did i do|stop)\b|反馈|怎么样/i.test(last)
      if (n === 0) {
        return {
          reply: `${L("Practice interview. I'll behave like a real tutor, so I won't tell you how you're doing until the end. Think aloud; it's fine to pause. Type **feedback** whenever you want to stop.", "模拟面试。我会像真正的导师一样，结束前不会评价你的表现。请边想边说，停顿也没关系。想结束时随时输入“反馈”。")}\n\n---\n\n${prompt}`,
        }
      }
      if (n < 6 && !wantsFeedback) {
        if (/\?|？/.test(last)) {
          return {
            reply: "Good question to ask. You decide: pick the interpretation you think matters most, tell me which one you've chosen and why, and carry on from there.",
          }
        }
        const follow = [
          `You said “${excerpt(last, 10)}”. Why do you think that?`,
          "What are you assuming there? Is that assumption safe?",
          "Can you think of a case where that wouldn't hold?",
          "How would you check whether that's actually true?",
          "What would make you change your mind?",
          "What's the strongest objection to your answer?",
        ]
        return { reply: follow[(n - 1 + hash(sessionId)) % follow.length] }
      }
      const answers = userTurns.slice(0, -1).length ? userTurns.slice(0, wantsFeedback ? -1 : undefined) : userTurns
      const avgWords = answers.reduce((a, t) => a + t.content.split(/\s+/).length, 0) / Math.max(1, answers.length)
      const reasoning = answers.filter((t) => /\b(because|so|therefore|if|suppose|which means|that implies)\b|因为|所以|如果|假设/i.test(t.content)).length
      const clarifying = answers.filter((t) => /\?|？/.test(t.content)).length
      const revised = answers.some((t) => /\b(actually|on second thought|i was wrong|i take that back|maybe not)\b|其实|我错了|重新想/i.test(t.content))
      const strengths: string[] = []
      const practise: string[] = []
      if (reasoning >= Math.ceil(answers.length / 2)) strengths.push(L("You gave reasons, not just answers.", "你给出了理由，而不只是答案。"))
      else practise.push(L("Say *why* out loud: tutors want to hear the reasoning, even if it's tentative.", "把“为什么”说出来：导师想听到推理过程，哪怕还不确定。"))
      if (clarifying > 0) strengths.push(L("You asked clarifying questions, which is exactly what tutors like.", "你提出了澄清性问题，这正是导师喜欢的。"))
      else practise.push(L("Start by clarifying the question or restating it in your own words.", "先澄清问题，或用自己的话复述一遍。"))
      if (revised) strengths.push(L("You changed your mind when pushed. That's a sign of real thinking.", "被追问时你修正了观点，这是真正思考的标志。"))
      if (avgWords < 25) practise.push(L("Your answers were short. Think aloud more: talk through the steps, not just the conclusion.", "你的回答偏短。多一些边想边说：讲出步骤，而不只是结论。"))
      return {
        reply: `${L("**Feedback**", "**反馈**")}\n\n${L("What went well:", "做得好的地方：")}\n${(strengths.length ? strengths : [L("You stayed with an unfamiliar problem.", "你坚持思考了一个陌生问题。")]).map((s) => `- ${s}`).join("\n")}\n\n${L("One thing to practise:", "需要练习的一点：")}\n- ${practise[0] ?? L("Push yourself to test your own answer with a counter-example before the tutor does.", "在导师之前，先用反例检验自己的答案。")}\n\n${L("(Demo mode: this feedback comes from simple rules. With an AI provider it will respond to what you actually said.)", "（演示模式：此反馈来自简单规则。接入 AI 后将针对你的具体回答。）")}`,
        memory: {
          observations: [
            ...strengths.slice(0, 1).map((s) => ({ kind: "strength" as const, text: `Interview practice: ${s}` })),
            ...practise.slice(0, 1).map((s) => ({ kind: "gap" as const, text: `Interview practice: ${s}` })),
          ],
        },
      }
    }

    default:
      if (n === 0)
        return { reply: L("What's on your mind? Ask me anything about your application, reading or plans.", "在想什么？关于申请、阅读或计划，尽管问我。") }
      return { reply: demoCoachReply(profile, { evidence: ctx.evidence, statement: ctx.statement, completedTasks: [] }, lang, last, now) }
  }
}
