"use client"

import { useEffect, useState } from "react"
import { stores, useStore } from "./storage"
import type { ProviderId } from "./types"

export interface AiStatus {
  providers: Record<Exclude<ProviderId, "demo">, boolean>
  jev: boolean
  auto: ProviderId
}

let cached: Promise<AiStatus | null> | null = null

function load() {
  cached ??= fetch("/api/status")
    .then((r) => (r.ok ? (r.json() as Promise<AiStatus>) : null))
    .catch(() => null)
  return cached
}

/** Server-side key status plus the provider that will actually answer, given the user's setting. */
export function useAiStatus() {
  const [status, setStatus] = useState<AiStatus | null>(null)
  const [settings] = useStore(stores.settings)

  useEffect(() => {
    let alive = true
    load().then((s) => alive && setStatus(s))
    return () => {
      alive = false
    }
  }, [])

  let effective: ProviderId = "demo"
  if (status) {
    const p = settings.provider
    if (p === "auto") effective = status.auto
    else if (p !== "demo" && status.providers[p]) effective = p
  }

  return { status, effective, isDemo: effective === "demo" }
}

export const PROVIDER_LABELS: Record<ProviderId | "auto", { en: string; zh: string }> = {
  auto: { en: "Automatic", zh: "自动" },
  claude: { en: "Claude (Anthropic)", zh: "Claude (Anthropic)" },
  qwen: { en: "Qwen (Alibaba Cloud)", zh: "通义千问 (阿里云)" },
  deepseek: { en: "DeepSeek", zh: "DeepSeek 深度求索" },
  demo: { en: "Demo mode (no AI)", zh: "演示模式（无 AI）" },
}
