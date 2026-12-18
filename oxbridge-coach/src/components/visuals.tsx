"use client"

import { Check } from "lucide-react"
import { useLang } from "@/lib/i18n"
import { PHASES, type PhaseId } from "@/lib/timeline"
import { cn } from "@/lib/utils"

/** Activity-ring style progress. `value` is 0–1. */
export function ProgressRing({
  value,
  size = 112,
  stroke = 11,
  tone = "primary",
  children,
}: {
  value: number
  size?: number
  stroke?: number
  tone?: "primary" | "destructive"
  children?: React.ReactNode
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const v = Math.max(0, Math.min(1, value))
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--fill)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={tone === "destructive" ? "var(--destructive)" : "var(--primary)"}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  )
}

/** Horizontal phase track: completed, current and upcoming phases on one hairline. */
export function PhaseTrack({ current, showLabels = true }: { current: PhaseId; showLabels?: boolean }) {
  const { pick } = useLang()
  const idx = PHASES.findIndex((p) => p.id === current)
  const pct = (idx / (PHASES.length - 1)) * 100
  return (
    <div className="relative px-3">
      <div className="absolute top-3 right-3 left-3 h-[3px] rounded-full bg-fill" />
      <div className="absolute top-3 left-3 h-[3px] rounded-full bg-primary transition-all duration-700 ease-out" style={{ width: `calc((100% - 1.5rem) * ${pct / 100})` }} />
      <ol className="relative flex justify-between">
        {PHASES.map((p, i) => (
          <li key={p.id} className="flex w-0 flex-col items-center gap-2">
            <span
              className={cn(
                "flex size-[1.625rem] items-center justify-center rounded-full text-[0.7rem] font-semibold transition-all duration-500",
                i < idx && "bg-primary text-primary-foreground",
                i === idx && "bg-primary text-primary-foreground ring-[5px] ring-primary/20",
                i > idx && "border-[1.5px] border-foreground/15 bg-card text-muted-foreground"
              )}
            >
              {i < idx ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
            </span>
            {showLabels && (
              <span className={cn("hidden text-center text-xs leading-tight whitespace-nowrap md:block", i === idx ? "font-semibold text-foreground" : "text-muted-foreground")}>
                {pick(p.en, p.zh)}
              </span>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}

export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("text-[0.8125rem] font-medium text-muted-foreground", className)}>{children}</p>
}
