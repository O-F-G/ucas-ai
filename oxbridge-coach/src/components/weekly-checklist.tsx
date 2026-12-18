"use client"

import { Checkbox } from "@/components/ui/checkbox"
import { Progress } from "@/components/ui/progress"
import { useLang } from "@/lib/i18n"
import { stores, useStore } from "@/lib/storage"
import { currentPhase, weekKey, weeklyTasks } from "@/lib/timeline"
import type { Profile } from "@/lib/types"
import { cn } from "@/lib/utils"

export function useWeeklyTasks(profile: Profile) {
  const [checklist, setChecklist] = useStore(stores.checklist)
  const week = weekKey()
  const tasks = weeklyTasks(profile, currentPhase(profile.entryYear))
  const done = checklist[week] ?? {}
  const toggle = (id: string, value: boolean) =>
    setChecklist((c) => ({ ...c, [week]: { ...(c[week] ?? {}), [id]: value } }))
  const doneCount = tasks.filter((t) => done[t.id]).length
  return { week, tasks, done, toggle, doneCount }
}

/** Reminders-style list: round checkmarks, hairline separators. */
export function WeeklyChecklist({ profile }: { profile: Profile }) {
  const { lang, t } = useLang()
  const { tasks, done, toggle, doneCount } = useWeeklyTasks(profile)

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Progress value={tasks.length ? (doneCount / tasks.length) * 100 : 0} className="flex-1" />
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
          {doneCount}/{tasks.length} {t("tasksDone")}
        </span>
      </div>
      <ul className="divide-y divide-border">
        {tasks.map((task) => {
          const id = `task-${task.id}`
          const checked = Boolean(done[task.id])
          return (
            <li key={task.id} className="flex items-start gap-3.5 py-3 first:pt-1 last:pb-0">
              <Checkbox
                id={id}
                checked={checked}
                onCheckedChange={(v) => toggle(task.id, v)}
                className="mt-px size-[1.3rem] rounded-full border-foreground/20"
              />
              <label
                htmlFor={id}
                className={cn(
                  "cursor-pointer text-[0.9375rem] leading-snug tracking-[-0.01em] transition-colors duration-300",
                  checked && "text-muted-foreground line-through decoration-foreground/25"
                )}
              >
                {lang === "zh" ? task.zh : task.en}
              </label>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
