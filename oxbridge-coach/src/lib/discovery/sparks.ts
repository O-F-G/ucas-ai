import type { SubjectId } from "../types"
import { RELATED } from "./tags"

/** A provocative question. Reactions to sparks are the fastest honest signal of interest. */
export interface Spark {
  id: string
  subject: SubjectId
  en: string
  zh: string
  tags: string[]
}

const S = (id: string, subject: SubjectId, tags: string[], en: string, zh: string): Spark => ({ id, subject, tags, en, zh })

export const SPARKS: Spark[] = [
  // History
  S("h1", "history", ["empire", "memory"], "Was the British Empire, on balance, a good or a bad thing, and who gets to decide?", "大英帝国总体上是好是坏？又该由谁来评判？"),
  S("h2", "history", ["nationalism"], "Did 'China' exist as a nation 2,000 years ago, or is the nation a 19th-century idea?", "两千年前存在作为民族国家的“中国”吗？还是说民族是 19 世纪的观念？"),
  S("h3", "history", ["divergence", "china_history"], "In 1750 China was as rich as Europe. Why did Britain industrialise first?", "1750 年中国和欧洲一样富裕。为什么英国先实现了工业化？"),
  S("h4", "history", ["historiography"], "If two historians read the same sources and disagree, can either of them be wrong?", "如果两位史学家读同样的史料却得出不同结论，他们有谁是错的吗？"),
  S("h5", "history", ["revolution", "china_history"], "The Taiping Rebellion killed more people than the First World War. Why is it so little known outside China?", "太平天国运动的死亡人数超过第一次世界大战。为什么它在中国以外鲜为人知？"),
  S("h6", "history", ["everyday_life"], "Most people in history never wrote anything down. Can we ever really know their lives?", "历史上大多数人从未留下文字。我们真能了解他们的生活吗？"),
  S("h7", "history", ["war", "memory"], "Why do China, Japan and Korea still remember the Second World War so differently?", "为什么中日韩对二战的记忆至今如此不同？"),
  S("h8", "history", ["ancient", "empire"], "Rome fell; Han China's tradition of empire survived. What made the difference?", "罗马灭亡了，而汉朝开创的帝国传统延续了下来。差别在哪里？"),

  // English
  S("e1", "english", ["translation", "poetry"], "Can a Tang poem really be translated into English, or only rewritten?", "唐诗真的能译成英文吗？还是只能重写？"),
  S("e2", "english", ["novel"], "Why do we cry over the death of someone who never existed?", "为什么我们会为一个从未存在的人的死去而哭泣？"),
  S("e3", "english", ["theory"], "Does it matter what the author meant, or only what the text says to you?", "作者的本意重要吗？还是只有文本对你说了什么才重要？"),
  S("e4", "english", ["drama"], "Is Shakespeare universal, or just the most successful export of British culture?", "莎士比亚是普世的，还是只是英国文化最成功的输出？"),
  S("e5", "english", ["close_reading", "poetry"], "Can changing one comma change the meaning of a whole poem?", "改动一个逗号能改变整首诗的意思吗？"),
  S("e6", "english", ["postcolonial"], "Should a writer from a former colony write in English, the coloniser's language?", "来自前殖民地的作家应该用殖民者的语言——英语——写作吗？"),
  S("e7", "english", ["gender"], "Why did so many 19th-century women novelists publish under men's names?", "为什么 19 世纪那么多女小说家用男性笔名发表作品？"),
  S("e8", "english", ["novel", "theory"], "Is a video game or a TV series ever as 'literary' as a novel?", "电子游戏或电视剧能像小说一样具有“文学性”吗？"),

  // PPE
  S("p1", "ppe", ["ethics"], "A runaway train will kill five people unless you push one person in front of it. Should you?", "失控的列车将撞死五个人，除非你把一个人推下去挡住它。你应该这么做吗？"),
  S("p2", "ppe", ["democracy", "power"], "Can an unelected government be more legitimate than an elected one?", "一个非选举产生的政府，能比选举产生的政府更具合法性吗？"),
  S("p3", "ppe", ["freedom"], "Should smoking be banned if it only harms the smoker?", "如果吸烟只伤害吸烟者本人，应该禁止吗？"),
  S("p4", "ppe", ["justice", "inequality"], "Is it unfair that some people are born far richer than others, even if nobody did anything wrong?", "即使没有人做错事，有些人生来就比别人富有得多，这不公平吗？"),
  S("p5", "ppe", ["mind", "ai"], "If an AI says it is suffering, should we believe it?", "如果一个 AI 说它在受苦，我们应该相信吗？"),
  S("p6", "ppe", ["knowledge"], "How do you know the news you read is true, when you can't check it yourself?", "你无法亲自核实，那你如何知道读到的新闻是真的？"),
  S("p7", "ppe", ["game_theory"], "Why do countries fail to cooperate on climate change when all of them would benefit?", "为什么各国都能从中受益，却无法在气候问题上合作？"),
  S("p8", "ppe", ["power", "democracy"], "Does voting actually change anything?", "投票真的能改变什么吗？"),

  // Economics
  S("c1", "economics", ["money"], "Why can't a government simply print more money to make everyone richer?", "为什么政府不能多印钱让所有人都变富？"),
  S("c2", "economics", ["china_economy", "growth"], "What really explains China's growth since 1978: markets, the state, or something else?", "1978 年以来中国增长的真正原因是什么：市场、国家，还是别的？"),
  S("c3", "economics", ["development"], "Does giving money directly to poor people work better than aid projects?", "直接给穷人发钱，比援助项目效果更好吗？"),
  S("c4", "economics", ["markets", "justice"], "Should people be allowed to sell their kidneys?", "应该允许人们出售自己的肾脏吗？"),
  S("c5", "economics", ["behaviour"], "Why do people pay for gym memberships they never use?", "为什么人们会为从不去的健身房买会员？"),
  S("c6", "economics", ["inequality"], "Is rising inequality the price of growth, or a threat to it?", "不平等加剧是增长的代价，还是对增长的威胁？"),
  S("c7", "economics", ["environment", "markets"], "Would a carbon tax work better than banning petrol cars?", "征收碳税会比禁售燃油车更有效吗？"),
  S("c8", "economics", ["growth", "divergence"], "Why did South Korea get rich while the Philippines, richer in 1960, did not?", "为什么韩国富裕起来了，而 1960 年更富的菲律宾却没有？"),

  // Maths
  S("m1", "maths", ["infinity"], "Are there more whole numbers than even numbers?", "整数比偶数多吗？"),
  S("m2", "maths", ["number_theory"], "Is there a largest prime number? How could you ever know?", "存在最大的素数吗？你怎么可能知道？"),
  S("m3", "maths", ["probability"], "On a game show, should you switch doors when the host opens one with a goat behind it?", "在游戏节目中，主持人打开一扇后面是山羊的门后，你应该换门吗？"),
  S("m4", "maths", ["proof"], "If a computer checks a proof no human can read, has anything been proved?", "如果计算机验证了一个人类无法读懂的证明，这算证明了什么吗？"),
  S("m5", "maths", ["geometry"], "Could the angles of a triangle add up to more than 180 degrees?", "三角形的内角和可能大于 180 度吗？"),
  S("m6", "maths", ["problem_solving"], "What do you do when you have no idea how to start a problem?", "当你完全不知道一道题从何下手时，你会怎么做？"),
  S("m7", "maths", ["modelling", "probability"], "How could you estimate how many piano tuners work in Shanghai?", "你如何估算上海有多少钢琴调音师？"),
  S("m8", "maths", ["proof", "number_theory"], "Why is it so hard to prove that every even number is the sum of two primes?", "为什么证明“每个偶数都是两个素数之和”如此困难？"),

  // Computer science
  S("s1", "computer_science", ["algorithms", "computation"], "Why are some problems easy to check but apparently impossible to solve quickly?", "为什么有些问题容易验证，却似乎无法快速求解？"),
  S("s2", "computer_science", ["ai"], "When AlphaGo beat Lee Sedol, did it understand Go?", "AlphaGo 击败李世石时，它理解围棋吗？"),
  S("s3", "computer_science", ["computation"], "Is there a program that can tell whether any other program will crash?", "是否存在一个程序，能判断任何其他程序是否会崩溃？"),
  S("s4", "computer_science", ["cryptography"], "How can your phone send a secret over Wi-Fi that anyone can listen to?", "你的手机如何通过人人都能监听的 Wi-Fi 发送秘密？"),
  S("s5", "computer_science", ["data", "ai"], "Can an algorithm that decides who gets a loan ever be fair?", "决定谁能获得贷款的算法能做到公平吗？"),
  S("s6", "computer_science", ["systems"], "How does pressing a key turn into a letter on your screen?", "按下一个键，是如何变成屏幕上的一个字母的？"),
  S("s7", "computer_science", ["algorithms"], "How does a map app find the fastest route through a city in milliseconds?", "地图应用如何在几毫秒内找到穿过城市的最快路线？"),
  S("s8", "computer_science", ["ai", "mind"], "Could a large language model ever be said to believe something?", "能说大语言模型“相信”某件事吗？"),

  // Physics
  S("f1", "physics", ["quantum"], "Does an electron have a position before anyone measures it?", "在任何人测量之前，电子有确定的位置吗？"),
  S("f2", "physics", ["relativity"], "Why do GPS satellites need Einstein to tell the time correctly?", "为什么 GPS 卫星需要爱因斯坦的理论才能准确计时？"),
  S("f3", "physics", ["cosmology"], "What was there before the Big Bang, and is that even a sensible question?", "大爆炸之前有什么？这个问题本身有意义吗？"),
  S("f4", "physics", ["thermodynamics"], "Why can you remember yesterday but not tomorrow?", "为什么你能记住昨天，却记不住明天？"),
  S("f5", "physics", ["estimation"], "Roughly how much energy does a person use in a lifetime, and what could you power with it?", "一个人一生大约消耗多少能量？这些能量能驱动什么？"),
  S("f6", "physics", ["mechanics"], "Why does a spinning top not fall over?", "陀螺旋转时为什么不会倒？"),
  S("f7", "physics", ["quantum", "cosmology"], "Why can't gravity and quantum physics be combined into one theory?", "为什么引力和量子物理无法统一成一个理论？"),
  S("f8", "physics", ["estimation", "energy"], "Could you power Shanghai with solar panels on its rooftops?", "用上海屋顶上的太阳能板能为整座城市供电吗？"),

  // Engineering
  S("g1", "engineering", ["structures"], "Why has the Zhaozhou Bridge stood for 1,400 years when modern bridges sometimes fail?", "赵州桥屹立了 1400 年，为什么现代桥梁有时却会坍塌？"),
  S("g2", "engineering", ["materials"], "Why is steel tough but glass brittle, when both are hard?", "钢和玻璃都很硬，为什么钢坚韧而玻璃易碎？"),
  S("g3", "engineering", ["energy"], "Could the UK or China really run entirely on renewable energy?", "英国或中国真的能完全依靠可再生能源运行吗？"),
  S("g4", "engineering", ["design"], "Why do engineers study disasters more closely than successes?", "为什么工程师研究灾难比研究成功更仔细？"),
  S("g5", "engineering", ["control"], "How does a drone stay level in a gust of wind?", "无人机如何在阵风中保持平稳？"),
  S("g6", "engineering", ["structures", "design"], "How tall could a building ever be?", "建筑最高能有多高？"),
  S("g7", "engineering", ["energy", "thermodynamics"], "Why can't a car engine turn all of its fuel into motion?", "为什么汽车发动机不能把所有燃料都转化为动力？"),
  S("g8", "engineering", ["materials", "environment"], "Can we build cities without concrete?", "我们能不用混凝土建造城市吗？"),
]

/** Subject sparks first, then a few from neighbouring subjects to widen the search. */
export function sparkDeck(subject: SubjectId): Spark[] {
  const own = SPARKS.filter((s) => s.subject === subject)
  const wide = RELATED[subject].flatMap((r) => SPARKS.filter((s) => s.subject === r).slice(0, 2)).slice(0, 4)
  return [...own, ...wide]
}
