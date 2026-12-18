import { CHAR_LIMIT } from "../guide"
import { getCourse, getSubject, UNI_NAMES } from "../subjects"
import { currentPhase, daysUntil, keyDates, PHASES, ucasDeadline, weeklyTasks } from "../timeline"
import type { Lang, Profile } from "../types"
import type { CoachContext } from "./prompts"

type Topic = "rewrite" | "week" | "reading" | "test" | "interview" | "ielts" | "deadline" | "statement" | "grades" | "general"

const TOPICS: [Topic, RegExp][] = [
  ["rewrite", /\b(write|rewrite|redraft|improve|fix|paraphrase)\b.*\b(my|the|this)\b.*\b(statement|ps|paragraph|sentence|answer|opening)\b|帮我(写|改)|改写|代写|润色/i],
  ["week", /\b(this week|focus|what should i do|next step|priorit)|本周|这周|重点|下一步/i],
  ["reading", /\b(book|read|reading|critical|critic|author|historian)|书|阅读|批判/i],
  ["test", /\b(test|hat|tsa|mat|pat|esat|tmua|step|past paper|aptitude)\b|笔试|考试|真题/i],
  ["interview", /\b(interview|mock)|面试/i],
  ["ielts", /\b(ielts|english test)|雅思/i],
  ["deadline", /\b(deadline|when|date|timeline|how long)|截止|时间|日期/i],
  ["statement", /\b(statement|ps|ucas question|characters?)\b|文书|陈述|个人陈述/i],
  ["grades", /\b(grade|offer|predicted|a\*|ib score)|成绩|录取要求/i],
]

function detect(message: string): Topic {
  return TOPICS.find(([, re]) => re.test(message))?.[0] ?? "general"
}

export function demoCoachReply(profile: Profile, ctx: CoachContext, lang: Lang, message: string, now = new Date()): string {
  const zh = lang === "zh"
  const s = getSubject(profile.subject)
  const course = getCourse(profile.subject, profile.university)
  const uni = UNI_NAMES[profile.university][zh ? "zh" : "en"]
  const courseName = zh ? course.courseZh : course.courseEn
  const phase = PHASES.find((p) => p.id === currentPhase(profile.entryYear, now))!
  const days = daysUntil(ucasDeadline(profile.entryYear), now)
  const chars = ctx.statement[1].length + ctx.statement[2].length + ctx.statement[3].length
  const books = ctx.evidence.filter((e) => e.type === "book")
  const noCritique = ctx.evidence.filter((e) => !e.critique || e.critique.trim().length < 40)
  const testName = course.test?.name
  const tasks = weeklyTasks(profile, phase.id, now)

  const lines: string[] = []
  const add = (en: string, zhText: string) => lines.push(zh ? zhText : en)

  switch (detect(message)) {
    case "rewrite":
      add(
        "I can't write or rewrite any part of your statement: tutors will interview you on it, so every sentence has to be your own thinking. What I can do is help you find what to say.",
        "我不能替你写或改写文书的任何部分：导师会就文书内容面试你，所以每一句都必须是你自己的思考。我可以帮你想清楚要写什么。"
      )
      add(
        "Try this: pick one book or project from your evidence bank and answer three questions in note form. What is its main argument? Where do you think it's weak or incomplete? What did it make you want to find out next?",
        "试试这样做：从素材库里选一本书或一个项目，用笔记形式回答三个问题：它的核心论点是什么？你认为哪里薄弱或不完整？它让你接下来想弄清楚什么？"
      )
      add("Then write the paragraph yourself from those notes and run Feedback on it.", "然后根据笔记自己写这一段，再用“反馈”功能检查。")
      break

    case "week":
      add(`You're in the **${phase.en}** phase. ${phase.descEn}`, `你目前处于**${phase.zh}**阶段。${phase.descZh}`)
      add("This week I'd prioritise:", "本周建议优先完成：")
      tasks.slice(0, 3).forEach((t) => lines.push(`- ${zh ? t.zh : t.en}`))
      if (noCritique.length) {
        add(
          `Also: ${noCritique.length} evidence item(s) have no real critique yet. Adding your own judgement is the fastest way to improve your statement.`,
          `另外：素材库中有 ${noCritique.length} 条素材还没有真正的评价。写下你自己的判断，是提升文书最快的方法。`
        )
      }
      break

    case "reading":
      add(
        "Tutors aren't impressed by how many books you've read; they want to see you think with a few of them.",
        "导师不在乎你读了多少本书，他们想看到你借助少数几本书进行思考。"
      )
      add(
        "For each book you mention, try to say: which argument persuaded you and why; where it is weak, one-sided or overlooks evidence; how it compares with another writer or with what you study at school.",
        "每提到一本书，尽量说清楚：哪个论点说服了你、为什么；它哪里薄弱、片面或忽略了证据；它和另一位作者或你在学校学的内容相比如何。"
      )
      if (books.length > 4) {
        add(
          `You have ${books.length} books in your evidence bank. Pick the 2–3 you could talk about for ten minutes each and build around those.`,
          `你的素材库有 ${books.length} 本书。选出其中 2–3 本你能各讨论十分钟的，以它们为核心。`
        )
      }
      add(`For ${s.en}, good supercurricular work means you ${s.supercurricularEn}.`, `对于${s.zh}，好的课外探索意味着：${s.supercurricularZh}。`)
      break

    case "test":
      if (testName) {
        add(
          `For ${courseName} at ${uni}, the admissions test is **${testName}**, ${zh ? course.test!.whenZh : course.test!.whenEn}.`,
          `${uni}${courseName}的入学笔试是 **${testName}**，时间：${course.test!.whenZh}。`
        )
        add(
          "Start with the official specification and past papers. Do one untimed paper to learn the style, then move to timed papers, and keep an error log of every question you got wrong and why.",
          "先看官方大纲和真题。先不限时做一套熟悉题型，再做限时练习，并建立错题本，记录每道错题及原因。"
        )
      } else {
        add(
          `${courseName} at ${uni}: ${course.noTestNoteEn ?? "no pre-interview test"}.`,
          `${uni}${courseName}：${course.noTestNoteZh ?? "无面试前笔试"}。`
        )
      }
      add("Tests change often, so check the official course page before you register.", "笔试安排经常变化，报名前请查看官方课程页面。")
      break

    case "interview":
      add(
        "Oxbridge interviews feel like a short tutorial: a tutor gives you something unfamiliar (a text, source, problem or data) and watches how you think.",
        "牛剑面试像一次简短的导师课：导师会给你陌生的材料（文本、史料、题目或数据），观察你如何思考。"
      )
      add(
        "Practise thinking aloud, asking clarifying questions, and changing your mind when given new evidence. Expect questions on anything in your statement, so re-read every book you mention.",
        "练习边想边说、主动提出澄清问题、面对新证据时愿意修正观点。文书中的任何内容都可能被问到，所以要重读你提到的每一本书。"
      )
      if (profile.region === "mainland_china") {
        add(
          "Interviews are usually online: test the interview platform from home well in advance, so you know your connection is reliable.",
          "面试通常在线上进行：请提前在家测试面试平台，确保网络连接稳定。"
        )
      }
      break

    case "ielts":
      add(
        `Your IELTS status: ${profile.ieltsStatus.replace("_", " ")}. Oxford and Cambridge typically ask for 7.5 overall with 7.0 in each component.`,
        `你的雅思状态：${{ not_started: "未开始", preparing: "备考中", booked: "已预约", done: "已完成" }[profile.ieltsStatus]}。牛剑通常要求总分 7.5、单项 7.0。`
      )
      add(
        "It can be an offer condition, but finishing it before the summer of your application year frees you to focus on the statement and admissions test.",
        "雅思可以作为录取条件后补，但在申请当年暑假前考完，能让你专心准备文书和笔试。"
      )
      break

    case "deadline": {
      add(
        days >= 0
          ? `The UCAS deadline is 15 October ${profile.entryYear - 1} at 18:00 UK time, ${days} days from now.`
          : `The UCAS deadline (15 October ${profile.entryYear - 1}) passed ${-days} days ago.`,
        days >= 0
          ? `UCAS 截止时间是 ${profile.entryYear - 1} 年 10 月 15 日英国时间 18:00（北京时间次日 01:00），还有 ${days} 天。`
          : `UCAS 截止日（${profile.entryYear - 1} 年 10 月 15 日）已过去 ${-days} 天。`
      )
      const next = keyDates(profile).filter((d) => d.date.getTime() >= now.getTime()).slice(0, 3)
      if (next.length) {
        add("Coming up:", "接下来：")
        next.forEach((d) => lines.push(`- ${d.date.toISOString().slice(0, 10)}${d.approx ? (zh ? "（约）" : " (approx.)") : ""}: ${zh ? d.zh : d.en}`))
      }
      break
    }

    case "statement":
      add(
        `Your draft is ${chars}/${CHAR_LIMIT} characters. UCAS asks three questions, at least 350 characters each.`,
        `你的草稿目前 ${chars}/${CHAR_LIMIT} 字符。UCAS 共三个问题，每题至少 350 字符。`
      )
      add(
        "Most of your characters should go on Q1 and Q2 (your ideas and studies). Keep Q3 short and link every activity back to the subject.",
        "大部分篇幅应放在第一、二题（你的思考和学习），第三题简短，每项活动都要联系回专业。"
      )
      add(
        "Avoid the classic traps: listing books, fancy vocabulary, long quotations, and stories with no reflection.",
        "避开常见陷阱：列书单、华丽辞藻、长引用、只讲故事不反思。"
      )
      break

    case "grades":
      add(
        `The typical offer for ${courseName} at ${uni} is around ${course.typicalAlevel ?? "n/a"} (A-level) or ${course.typicalIb ?? "n/a"} (IB). You entered: ${profile.predictedGrades || "not given"}.`,
        `${uni}${courseName}的常见录取要求约为 A-level ${course.typicalAlevel ?? "无"} 或 IB ${course.typicalIb ?? "无"}。你填写的预估成绩：${profile.predictedGrades || "未填写"}。`
      )
      add("Always check the official course page, and ask your school how predictions are set.", "请以官方课程页面为准，并向学校了解预估成绩的评定方式。")
      break

    default:
      add(
        `You're applying for ${courseName} at ${uni} for ${profile.entryYear} entry, currently in the ${phase.en} phase. ${phase.descEn}`,
        `你申请的是${uni}${courseName}，${profile.entryYear} 年入学，目前处于${phase.zh}阶段。${phase.descZh}`
      )
      add(
        "Ask me about this week's priorities, reading critically, your admissions test, the interview, or your statement.",
        "可以问我本周重点、如何批判性阅读、入学笔试、面试或个人陈述相关的问题。"
      )
  }

  return lines.join("\n\n")
}
