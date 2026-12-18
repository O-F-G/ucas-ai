import type { SubjectId } from "../types"

/**
 * One shared vocabulary links sparks, the resource catalogue, threads and the coach.
 * Each tag carries a thread template: the line of inquiry it most naturally opens.
 */

export interface TagDef {
  id: string
  en: string
  zh: string
  subjects: SubjectId[]
  thread: { en: string; zh: string; qEn: string; qZh: string }
}

const T = (
  id: string,
  en: string,
  zh: string,
  subjects: SubjectId[],
  thread: [string, string, string, string]
): TagDef => ({ id, en, zh, subjects, thread: { en: thread[0], zh: thread[1], qEn: thread[2], qZh: thread[3] } })

export const TAGS: TagDef[] = [
  // History
  T("empire", "Empire", "帝国", ["history", "ppe"], [
    "How empires win consent", "帝国如何赢得认同",
    "Why did so many people accept, or even celebrate, being ruled by an empire?", "为什么那么多人接受甚至拥护帝国统治？",
  ]),
  T("nationalism", "Nations and nationalism", "民族与民族主义", ["history", "ppe"], [
    "Where nations come from", "民族从何而来",
    "Are nations ancient communities or modern inventions?", "民族是古老的共同体，还是现代的发明？",
  ]),
  T("china_history", "Modern Chinese history", "中国近现代史", ["history"], [
    "Telling China's modern story", "讲述中国的近代故事",
    "Who gets to tell the story of China's 'century of humiliation', and how has that story changed?", "谁在讲述中国的“百年屈辱”？这个叙事如何变化？",
  ]),
  T("historiography", "How we know the past", "史学方法", ["history"], [
    "Can history be objective?", "历史能客观吗？",
    "If every historian has a perspective, what makes one account better than another?", "如果每位史学家都有立场，什么让一种叙述优于另一种？",
  ]),
  T("revolution", "Revolutions", "革命", ["history", "ppe"], [
    "Why revolutions happen", "革命为何发生",
    "Are revolutions caused by ideas, by hunger, or by weak states?", "革命源于思想、饥饿，还是国家的虚弱？",
  ]),
  T("memory", "Memory and the politics of history", "记忆与历史政治", ["history", "ppe"], [
    "History as a political weapon", "作为政治工具的历史",
    "How do governments use the past, and can historians push back?", "政府如何利用历史？史学家能否反驳？",
  ]),
  T("divergence", "Why some countries got rich", "大分流", ["history", "economics"], [
    "The Great Divergence", "大分流",
    "Why did industrialisation start in Britain rather than China?", "为什么工业化始于英国而不是中国？",
  ]),
  T("everyday_life", "History from below", "底层史", ["history", "english"], [
    "Ordinary lives in the archive", "档案中的普通人",
    "How can we recover the lives of people who left no writing behind?", "如何重建那些没有留下文字的人的生活？",
  ]),
  T("war", "War and society", "战争与社会", ["history", "ppe"], [
    "How wars change societies", "战争如何改变社会",
    "Do wars mostly destroy societies, or remake them?", "战争主要是摧毁社会，还是重塑社会？",
  ]),
  T("ancient", "The ancient world", "古代世界", ["history", "english"], [
    "Rome and Han compared", "罗马与汉朝的比较",
    "What can comparing the Roman and Han empires tell us that studying one alone can't?", "比较罗马与汉朝，能告诉我们什么单独研究一方所不能的？",
  ]),

  // English
  T("close_reading", "Close reading", "细读", ["english"], [
    "How a text makes meaning", "文本如何生成意义",
    "How much of a poem's meaning lives in its sound and form rather than its words?", "一首诗的意义有多少存在于音韵和形式而非字面？",
  ]),
  T("poetry", "Poetry", "诗歌", ["english"], [
    "What poetry can do that prose can't", "诗能做散文做不到的事",
    "Why do some poems survive centuries while most are forgotten?", "为什么有些诗流传数百年，而大多数被遗忘？",
  ]),
  T("novel", "The novel", "小说", ["english"], [
    "Whose mind are we in?", "我们在谁的脑海里？",
    "How do novels make us believe in minds that don't exist?", "小说如何让我们相信并不存在的心灵？",
  ]),
  T("drama", "Drama and Shakespeare", "戏剧与莎士比亚", ["english"], [
    "Shakespeare across cultures", "跨文化的莎士比亚",
    "What survives, and what breaks, when Shakespeare is staged in another culture?", "莎士比亚在另一种文化中上演时，什么得以保留，什么会断裂？",
  ]),
  T("translation", "Translation", "翻译", ["english", "history"], [
    "What gets lost, or found, in translation", "翻译中失去与获得的",
    "Can a poem really be translated between Chinese and English?", "诗歌真的能在中英文之间翻译吗？",
  ]),
  T("theory", "Literary theory", "文学理论", ["english"], [
    "Does the author matter?", "作者重要吗？",
    "Should we read a text through its author's life, or on its own terms?", "应该通过作者生平来读文本，还是就文本本身来读？",
  ]),
  T("postcolonial", "Empire and literature", "殖民与文学", ["english", "history"], [
    "Writing back to empire", "对帝国的回应书写",
    "How have writers from colonised places reshaped English literature?", "来自被殖民地区的作家如何重塑了英语文学？",
  ]),
  T("gender", "Gender and writing", "性别与写作", ["english", "history"], [
    "Who was allowed to write?", "谁被允许写作？",
    "How did being a woman shape what, and how, writers could publish?", "女性身份如何影响作家能发表什么、如何发表？",
  ]),

  // PPE
  T("ethics", "Ethics", "伦理学", ["ppe"], [
    "What makes an action right?", "什么让行为正确？",
    "Is it ever right to sacrifice one person to save five?", "牺牲一人拯救五人，是否可能是正确的？",
  ]),
  T("justice", "Justice and fairness", "正义与公平", ["ppe", "economics"], [
    "What does a fair society owe people?", "公平社会欠人们什么？",
    "Is inequality unjust in itself, or only when it harms the worst off?", "不平等本身不公正，还是只有伤害最弱势者时才不公正？",
  ]),
  T("democracy", "Democracy", "民主", ["ppe", "history"], [
    "Is democracy the best system?", "民主是最好的制度吗？",
    "What, exactly, is democracy better at than the alternatives?", "民主究竟在哪些方面优于其他制度？",
  ]),
  T("freedom", "Freedom", "自由", ["ppe"], [
    "Where should freedom stop?", "自由的边界在哪里？",
    "Should a state ever stop people doing things that only harm themselves?", "国家是否应该阻止只伤害自己的行为？",
  ]),
  T("mind", "Philosophy of mind", "心灵哲学", ["ppe", "computer_science"], [
    "Could a machine think?", "机器能思考吗？",
    "If an AI behaves exactly like a person, does it have a mind?", "如果 AI 的行为和人完全一样，它有心灵吗？",
  ]),
  T("knowledge", "Knowledge and belief", "知识与信念", ["ppe"], [
    "How do we know anything?", "我们如何知道任何事？",
    "When is it rational to trust an expert you can't check?", "什么时候相信一个你无法核实的专家是理性的？",
  ]),
  T("power", "Power and the state", "权力与国家", ["ppe", "history"], [
    "Why do people obey?", "人们为何服从？",
    "Is legitimacy about consent, performance, or tradition?", "合法性来自同意、政绩，还是传统？",
  ]),
  T("game_theory", "Game theory and strategy", "博弈论", ["ppe", "economics", "maths"], [
    "When cooperation breaks down", "合作何时破裂",
    "Why do rational people end up with outcomes nobody wants?", "为什么理性的人会得到没人想要的结果？",
  ]),

  // Economics
  T("development", "Development and poverty", "发展与贫困", ["economics", "ppe"], [
    "What actually reduces poverty?", "什么真正减少贫困？",
    "Does aid work, or does growth matter more?", "援助有效吗？还是增长更重要？",
  ]),
  T("inequality", "Inequality", "不平等", ["economics", "ppe"], [
    "Is rising inequality inevitable?", "不平等加剧是必然的吗？",
    "What drives inequality, and which parts can policy change?", "是什么推动了不平等？哪些部分可以通过政策改变？",
  ]),
  T("markets", "Markets and prices", "市场与价格", ["economics"], [
    "When markets fail", "市场何时失灵",
    "Should the price of everything be set by the market, even kidneys or university places?", "所有东西的价格都应由市场决定吗，即使是肾脏或大学名额？",
  ]),
  T("money", "Money, banks and crises", "货币、银行与危机", ["economics"], [
    "What money really is", "货币的本质",
    "Why can't a government just print money to pay for everything?", "为什么政府不能靠印钞支付一切？",
  ]),
  T("growth", "Economic growth", "经济增长", ["economics", "history"], [
    "The secret of growth", "增长的秘密",
    "Why did some Asian economies take off while others stalled?", "为什么有些亚洲经济体腾飞，而另一些停滞？",
  ]),
  T("behaviour", "Behavioural economics", "行为经济学", ["economics", "ppe"], [
    "Are people rational?", "人是理性的吗？",
    "If people make predictable mistakes, should governments nudge them?", "如果人会犯可预测的错误，政府应该“助推”他们吗？",
  ]),
  T("china_economy", "China's economy", "中国经济", ["economics"], [
    "Explaining China's growth", "解释中国的增长",
    "What really explains China's growth since 1978, and can it continue?", "1978 年以来中国增长的真正原因是什么？能否持续？",
  ]),
  T("environment", "Climate and environment", "气候与环境", ["economics", "engineering", "physics"], [
    "Paying for the planet", "为地球买单",
    "Who should pay for climate change: rich countries, polluters or future generations?", "谁该为气候变化买单：富国、污染者，还是后代？",
  ]),

  // Maths
  T("number_theory", "Number theory", "数论", ["maths", "computer_science"], [
    "The mystery of primes", "素数之谜",
    "Why are the primes so hard to predict?", "为什么素数如此难以预测？",
  ]),
  T("proof", "Proof", "证明", ["maths"], [
    "What makes a proof convincing?", "什么让证明令人信服？",
    "Is a computer-checked proof that no human can follow really a proof?", "一个人类无法读懂、由计算机验证的证明真的算证明吗？",
  ]),
  T("infinity", "Infinity", "无穷", ["maths"], [
    "Taming infinity", "驯服无穷",
    "How can one infinity be bigger than another?", "为什么一个无穷可以比另一个更大？",
  ]),
  T("probability", "Probability and uncertainty", "概率与不确定性", ["maths", "economics"], [
    "Reasoning under uncertainty", "不确定性下的推理",
    "Why is human intuition about probability so often wrong?", "为什么人类对概率的直觉经常出错？",
  ]),
  T("geometry", "Geometry and symmetry", "几何与对称", ["maths", "physics"], [
    "The shape of space", "空间的形状",
    "Is geometry discovered in nature or invented by us?", "几何是在自然中发现的，还是人类发明的？",
  ]),
  T("problem_solving", "Problem solving", "解题", ["maths", "physics", "computer_science", "engineering"], [
    "How mathematicians get unstuck", "数学家如何突破卡点",
    "What do you actually do when you have no idea how to start a problem?", "当你完全不知道如何开始一道题时，你会怎么做？",
  ]),
  T("modelling", "Mathematical modelling", "数学建模", ["maths", "physics", "engineering", "economics"], [
    "When models meet reality", "当模型遇到现实",
    "How simple can a model be and still tell us something true?", "一个模型可以简单到什么程度，仍能告诉我们真相？",
  ]),

  // Computer science
  T("algorithms", "Algorithms", "算法", ["computer_science", "maths"], [
    "What makes an algorithm clever?", "什么让算法巧妙？",
    "Why are some problems easy to check but seemingly hard to solve?", "为什么有些问题容易验证却似乎很难求解？",
  ]),
  T("computation", "Limits of computation", "计算的极限", ["computer_science", "maths"], [
    "What computers can never do", "计算机永远做不到的事",
    "Are there questions no computer could ever answer, however powerful?", "是否存在任何计算机，无论多强大，都无法回答的问题？",
  ]),
  T("ai", "Artificial intelligence", "人工智能", ["computer_science", "ppe"], [
    "How machines learn", "机器如何学习",
    "What does a neural network actually 'know' after training?", "神经网络训练后究竟“知道”了什么？",
  ]),
  T("systems", "How computers work", "计算机系统", ["computer_science", "engineering"], [
    "From transistors to apps", "从晶体管到应用",
    "How do billions of on/off switches become something that understands a search?", "数十亿个开关如何变成能理解搜索的东西？",
  ]),
  T("cryptography", "Cryptography and security", "密码学与安全", ["computer_science", "maths"], [
    "Keeping secrets with maths", "用数学保守秘密",
    "How can two strangers agree a secret over a channel everyone can hear?", "两个陌生人如何在人人都能听到的信道上约定秘密？",
  ]),
  T("data", "Data and society", "数据与社会", ["computer_science", "ppe", "economics"], [
    "Algorithms that judge us", "评判我们的算法",
    "Can an algorithm that decides who gets a loan ever be fair?", "决定谁能获得贷款的算法能做到公平吗？",
  ]),

  // Physics
  T("quantum", "Quantum physics", "量子物理", ["physics"], [
    "What quantum mechanics means", "量子力学意味着什么",
    "Does a particle have a position before we measure it?", "在测量之前，粒子有确定的位置吗？",
  ]),
  T("relativity", "Relativity", "相对论", ["physics"], [
    "Space, time and gravity", "时空与引力",
    "Why does time pass differently for a GPS satellite than for us?", "为什么 GPS 卫星上的时间流逝与地面不同？",
  ]),
  T("cosmology", "Cosmology", "宇宙学", ["physics"], [
    "The history of the universe", "宇宙的历史",
    "How can we know what happened in the first second after the Big Bang?", "我们如何知道大爆炸后第一秒发生了什么？",
  ]),
  T("thermodynamics", "Energy and entropy", "能量与熵", ["physics", "engineering"], [
    "Why time has a direction", "时间为何有方向",
    "Why do we remember the past but not the future?", "为什么我们记得过去却记不得未来？",
  ]),
  T("mechanics", "Mechanics", "力学", ["physics", "engineering"], [
    "Motion from first principles", "从第一性原理看运动",
    "How far can Newton's laws take you before they break?", "牛顿定律能带你走多远才会失效？",
  ]),
  T("estimation", "Estimation and physical intuition", "估算与物理直觉", ["physics", "engineering"], [
    "Physics on the back of an envelope", "信封背面的物理",
    "How close can you get to a real answer with only rough numbers?", "只用粗略的数字，你能多接近真实答案？",
  ]),

  // Engineering
  T("structures", "Structures", "结构", ["engineering"], [
    "Why things stand up", "东西为何能立住",
    "Why do some bridges last centuries while others collapse?", "为什么有些桥屹立数百年，另一些却倒塌？",
  ]),
  T("materials", "Materials", "材料", ["engineering", "physics"], [
    "What things are made of", "东西由什么构成",
    "Why is steel strong but glass brittle, when both are hard?", "钢和玻璃都很硬，为什么钢坚韧而玻璃易碎？",
  ]),
  T("energy", "Energy systems", "能源系统", ["engineering", "physics", "economics"], [
    "Powering a country", "为国家供能",
    "Could a country like the UK or China really run on renewables?", "像英国或中国这样的国家真的能靠可再生能源运行吗？",
  ]),
  T("design", "Design and failure", "设计与失败", ["engineering", "computer_science"], [
    "Learning from failure", "从失败中学习",
    "Why do engineers learn more from failures than successes?", "为什么工程师从失败中学到的比成功更多？",
  ]),
  T("control", "Robotics and control", "机器人与控制", ["engineering", "computer_science"], [
    "Machines that balance", "会保持平衡的机器",
    "How does a drone stay level in a gust of wind?", "无人机如何在阵风中保持平稳？",
  ]),
]

export const TAG_MAP = new Map(TAGS.map((t) => [t.id, t]))

export function tagLabel(id: string, lang: "en" | "zh") {
  const t = TAG_MAP.get(id)
  return t ? t[lang] : id
}

/** Neighbouring subjects: a few sparks from these widen the search beyond the obvious. */
export const RELATED: Record<SubjectId, SubjectId[]> = {
  history: ["ppe", "english", "economics"],
  english: ["history", "ppe"],
  ppe: ["history", "economics", "computer_science"],
  economics: ["ppe", "maths", "history"],
  maths: ["computer_science", "physics", "economics"],
  computer_science: ["maths", "ppe", "engineering"],
  physics: ["maths", "engineering"],
  engineering: ["physics", "computer_science", "economics"],
}
