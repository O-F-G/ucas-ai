"use client"

import { cn } from "@/lib/utils"

/** macOS System Settings style inset grouped list. */
export function SettingsGroup({ title, footer, children, className }: { title?: string; footer?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={className}>
      {title && <h2 className="mb-2 px-4 text-[0.8125rem] font-semibold text-muted-foreground">{title}</h2>}
      <div className="glass-panel divide-y divide-border overflow-hidden rounded-2xl">{children}</div>
      {footer && <p className="mt-2 px-4 text-xs leading-relaxed text-muted-foreground">{footer}</p>}
    </section>
  )
}

export function SettingsRow({
  label,
  hint,
  htmlFor,
  children,
  stack,
}: {
  label: string
  hint?: string
  htmlFor?: string
  children: React.ReactNode
  /** Put the control under the label (for wide inputs). */
  stack?: boolean
}) {
  return (
    <div className={cn("flex gap-3 px-4 py-3", stack ? "flex-col" : "flex-col sm:flex-row sm:items-center sm:justify-between")}>
      <div className="min-w-0">
        <label htmlFor={htmlFor} className="text-[0.9375rem] tracking-[-0.01em]">
          {label}
        </label>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      <div className={cn("shrink-0", !stack && "sm:w-64")}>{children}</div>
    </div>
  )
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  ariaLabel,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
  className?: string
  ariaLabel?: string
}) {
  const idx = Math.max(0, options.findIndex((o) => o.value === value))
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn("relative grid rounded-[10px] bg-fill p-[2px] text-[0.8125rem] font-medium", className)}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden
        className="absolute inset-y-[2px] left-[2px] rounded-[8px] bg-card shadow-[0_1px_3px_rgb(0_0_0/0.12),0_1px_1px_rgb(0_0_0/0.04)] transition-transform duration-300 ease-out dark:bg-white/15"
        style={{ width: `calc((100% - 4px) / ${options.length})`, transform: `translateX(${idx * 100}%)` }}
      />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "relative z-10 h-8 truncate rounded-[8px] px-3 transition-colors duration-300",
            o.value === value ? "text-foreground" : "text-muted-foreground hover:text-foreground"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
