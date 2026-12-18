/**
 * One-off dataset tool: appends continuation text from eval/data/extensions/*.json to the
 * statement answers (idempotent), then re-derives the over_limit / under_min labels in the files.
 *   npx tsx eval/tools/extend.ts
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { derivedLengthFlaws } from "../lib/dataset"

const EVAL_DIR = resolve(dirname(resolve(process.argv[1])), "..")
const extDir = join(EVAL_DIR, "data", "extensions")
const stDir = join(EVAL_DIR, "data", "statements")

type Ext = Record<string, Partial<Record<"1" | "2" | "3", string>>>
const ext: Ext = {}
if (existsSync(extDir)) for (const f of readdirSync(extDir).filter((f) => f.endsWith(".json"))) Object.assign(ext, JSON.parse(readFileSync(join(extDir, f), "utf8")))

let applied = 0
const lengthMentions: string[] = []
for (const f of readdirSync(stDir).filter((f) => f.endsWith(".json"))) {
  const items = JSON.parse(readFileSync(join(stDir, f), "utf8")) as Record<string, any>[]
  for (const it of items) {
    const e = ext[it.id]
    if (e)
      for (const q of ["1", "2", "3"] as const) {
        const add = e[q]
        if (!add || it.answers[q].endsWith(add)) continue
        const sep = add.startsWith("\n") || it.answers[q] === "" ? "" : " "
        it.answers[q] = it.answers[q] + sep + add
        applied++
      }
    const a = { 1: it.answers["1"], 2: it.answers["2"], 3: it.answers["3"] }
    const derived = derivedLengthFlaws(a)
    it.flaws = (it.flaws as string[]).filter((x) => x !== "over_limit" && x !== "under_min").concat(derived)
    const mentions = (it.expected_points as string[]).some((p) => /under (the )?350|minimum|under the min|4,000|limit/i.test(p))
    if (mentions !== derived.length > 0) lengthMentions.push(`${it.id}: expected_points mention length=${mentions}, derived=${derived.join(",") || "none"}`)
  }
  writeFileSync(join(stDir, f), JSON.stringify(items, null, 2) + "\n")
}
console.log(`Applied ${applied} extensions.`)
if (lengthMentions.length) console.log("Check expected_points vs length:\n" + lengthMentions.join("\n"))
