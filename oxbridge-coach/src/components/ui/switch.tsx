"use client"

import { cn } from "@/lib/utils"

/** iOS-style toggle. */
export function Switch({
  checked,
  onCheckedChange,
  id,
  className,
  ...props
}: { checked: boolean; onCheckedChange: (v: boolean) => void } & Omit<React.ComponentProps<"button">, "onChange">) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative inline-flex h-[1.5rem] w-[2.625rem] shrink-0 items-center rounded-full transition-colors duration-300 ease-out outline-none focus-visible:ring-4 focus-visible:ring-ring/30",
        checked ? "bg-[#34c759]" : "bg-fill",
        className
      )}
      {...props}
    >
      <span
        className={cn(
          "absolute left-[2px] size-5 rounded-full bg-white shadow-[0_2px_4px_rgb(0_0_0/0.18),0_0_1px_rgb(0_0_0/0.2)] transition-transform duration-300 ease-out",
          checked && "translate-x-[1.125rem]"
        )}
      />
    </button>
  )
}
