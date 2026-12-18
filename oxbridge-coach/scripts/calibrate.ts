import { readFileSync } from "node:fs"
import { analyse } from "../src/lib/heuristics"
import type { StatementAnswers } from "../src/lib/types"

const guide = readFileSync(process.argv[2], "utf8")
const own = readFileSync(process.argv[3], "utf8")

const parts = guide.split(/^Personal Statement (I{1,3})\s*$/m)
const samples: Record<string, string> = {}
for (let i = 1; i < parts.length; i += 2) samples[`Guide ${parts[i]}`] = parts[i + 1]
samples["Oliver final"] = own.replace(/^.*Personal Statement Final.*$/m, "")

const mistakes: Record<string, string> = {
  florid: "…thus, in our reading heretofore of Carr’s exposition, we have gleaned myriad notions of objective historical truth…",
  quotation:
    "I agree fully with Jacques Derrida in his criticism of Fukuyama, when he wrote: “For it must be cried out, at a time when some have the audacity to neo-evangelize in the name of the ideal of a liberal democracy that has finally realized itself as the ideal of human history”",
  storytelling:
    "When I was ten, I visited Bodiam Castle with my grandparents and cousins. During this trip, I found the size of the structure fascinating, was enthralled by the castle’s defensive devices, and was fortunate enough to witness an archery demonstration in the gardens. From this time I have considered studying History.",
  listing:
    "During the summer break I read Ferdinand Mount’s book, Tears of the Rajas, Gildea’s Empires of the Mind, and all three of Jan Morris’s Pax Britannica series, all of which are discussions of the history of the British Empire. These books were interesting because they explored the Empire from different perspectives.",
}
for (const [kind, text] of Object.entries(mistakes)) {
  const a = analyse({ 1: text, 2: "", 3: "" })
  console.log(`mistake:${kind}`, a.scores, { florid: a.florid, listing: a.listingSentences.length, stories: a.unreflectedStories.length, longQuotes: a.longQuotes.length })
}

function toAnswers(text: string): StatementAnswers {
  const paras = text.split(/\n+/).map((p) => p.trim()).filter((p) => p.length > 40)
  const third = Math.ceil(paras.length / 3)
  return {
    1: paras.slice(0, third).join("\n\n"),
    2: paras.slice(third, third * 2).join("\n\n"),
    3: paras.slice(third * 2).join("\n\n"),
  }
}

for (const [name, text] of Object.entries(samples)) {
  const a = analyse(toAnswers(text))
  const avg = Object.values(a.scores).reduce((x, y) => x + y, 0) / 5
  console.log(`\n== ${name}  avg=${avg.toFixed(1)} chars=${a.totalChars}`)
  console.log(a.scores)
  console.log({
    florid: a.florid,
    generic: a.generic,
    listing: a.listingSentences.length,
    stories: a.unreflectedStories.length,
    longQuotes: a.longQuotes.map((q) => q.words),
    titles: a.titles.length,
    critDensity: a.criticalDensity.toFixed(2),
    reflDensity: a.reflectionDensity.toFixed(2),
  })
  a.listingSentences.forEach((s) => console.log("  LISTING:", s.slice(0, 120)))
}
