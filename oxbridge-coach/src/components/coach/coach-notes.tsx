"use client"

import { Check, Pause, Play, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useLang } from "@/lib/i18n"
import { stores, useStore } from "@/lib/storage"
import type { Observation } from "@/lib/types"
import { cn } from "@/lib/utils"

const OBS_LABELS: Record<Observation["kind"], [string, string]> = {
  strength: ["Strength", "优势"],
  gap: ["To work on", "待提升"],
  misconception: ["Misconception", "误解"],
  preference: ["Preference", "偏好"],
  fact: ["About you", "关于你"],
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-fill hover:text-foreground"
    >
      {children}
    </button>
  )
}

/** Everything the coach has recorded, visible and editable: the student stays in control of their profile. */
export function CoachNotes({ sections = ["commitments", "threads", "interests", "observations"], className }: { sections?: ("commitments" | "threads" | "interests" | "observations")[]; className?: string }) {
  const { pick } = useLang()
  const [model, setModel] = useStore(stores.model)
  const open = model.commitments.filter((c) => c.status === "open")
  const today = new Date().toISOString().slice(0, 10)

  const empty = !open.length && !model.threads.length && !model.interests.length && !model.observations.length

  return (
    <div className={cn("space-y-6", className)}>
      {empty && (
        <p className="text-sm leading-relaxed text-muted-foreground">
          {pick(
            "Nothing yet. As you react to sparks and talk with your coach, what it learns about you appears here, and you can edit or delete any of it.",
            "暂时还没有。随着你回应兴趣问题、与教练交流，它了解到的关于你的信息会显示在这里，你可以随时编辑或删除。"
          )}
        </p>
      )}

      {sections.includes("commitments") && open.length > 0 && (
        <section>
          <h3 className="mb-2 text-[0.8125rem] font-semibold text-muted-foreground">{pick("Commitments", "承诺")}</h3>
          <ul className="space-y-1.5">
            {open.map((c) => (
              <li key={c.id} className="flex items-start gap-2 rounded-2xl bg-card/70 p-2.5 shadow-[inset_0_0_0_1px_var(--border)]">
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-snug">{c.text}</p>
                  <p className={cn("text-xs", c.due < today ? "text-destructive" : "text-muted-foreground")}>
                    {pick("Due", "截止")} {c.due}
                  </p>
                </div>
                <IconButton
                  label={pick("Mark done", "标记完成")}
                  onClick={() => setModel((m) => ({ ...m, commitments: m.commitments.map((x) => (x.id === c.id ? { ...x, status: "done" } : x)) }))}
                >
                  <Check className="size-4" />
                </IconButton>
                <IconButton
                  label={pick("Drop", "放弃")}
                  onClick={() => setModel((m) => ({ ...m, commitments: m.commitments.map((x) => (x.id === c.id ? { ...x, status: "dropped" } : x)) }))}
                >
                  <Trash2 className="size-3.5" />
                </IconButton>
              </li>
            ))}
          </ul>
        </section>
      )}

      {sections.includes("threads") && model.threads.length > 0 && (
        <section>
          <h3 className="mb-2 text-[0.8125rem] font-semibold text-muted-foreground">{pick("Threads", "探索主线")}</h3>
          <ul className="space-y-1.5">
            {model.threads.map((t) => (
              <li key={t.id} className={cn("flex items-start gap-2 rounded-2xl bg-card/70 p-2.5 shadow-[inset_0_0_0_1px_var(--border)]", t.status === "parked" && "opacity-55")}>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{t.title}</p>
                  <p className="text-xs text-muted-foreground">{t.question}</p>
                </div>
                <IconButton
                  label={t.status === "active" ? pick("Park", "暂停") : pick("Resume", "恢复")}
                  onClick={() => setModel((m) => ({ ...m, threads: m.threads.map((x) => (x.id === t.id ? { ...x, status: x.status === "active" ? "parked" : "active" } : x)) }))}
                >
                  {t.status === "active" ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                </IconButton>
                <IconButton label={pick("Delete", "删除")} onClick={() => setModel((m) => ({ ...m, threads: m.threads.filter((x) => x.id !== t.id) }))}>
                  <Trash2 className="size-3.5" />
                </IconButton>
              </li>
            ))}
          </ul>
        </section>
      )}

      {sections.includes("interests") && model.interests.length > 0 && (
        <section>
          <h3 className="mb-2 text-[0.8125rem] font-semibold text-muted-foreground">{pick("Interests", "兴趣")}</h3>
          <div className="flex flex-wrap gap-1.5">
            {model.interests.map((i) => (
              <span key={i.id} className="group inline-flex items-center gap-1 rounded-full bg-fill py-1 pr-1 pl-3 text-[0.8125rem]">
                {i.label}
                <span className="text-muted-foreground">{"•".repeat(i.strength)}</span>
                <button
                  type="button"
                  aria-label={pick("Remove", "移除")}
                  onClick={() => setModel((m) => ({ ...m, interests: m.interests.filter((x) => x.id !== i.id) }))}
                  className="flex size-5 items-center justify-center rounded-full text-muted-foreground hover:bg-card hover:text-foreground"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </section>
      )}

      {sections.includes("observations") && model.observations.length > 0 && (
        <section>
          <h3 className="mb-2 text-[0.8125rem] font-semibold text-muted-foreground">{pick("What your coach has noticed", "教练的观察")}</h3>
          <ul className="space-y-1.5">
            {model.observations
              .slice()
              .reverse()
              .map((o) => (
                <li key={o.id} className="flex items-start gap-2 text-sm">
                  <Badge variant={o.kind === "strength" ? "default" : "secondary"} className="mt-0.5 shrink-0">
                    {pick(...OBS_LABELS[o.kind])}
                  </Badge>
                  <span className="min-w-0 flex-1 leading-snug">{o.text}</span>
                  <IconButton label={pick("Delete", "删除")} onClick={() => setModel((m) => ({ ...m, observations: m.observations.filter((x) => x.id !== o.id) }))}>
                    <Trash2 className="size-3.5" />
                  </IconButton>
                </li>
              ))}
          </ul>
        </section>
      )}
    </div>
  )
}
