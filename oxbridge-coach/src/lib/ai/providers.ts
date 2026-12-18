import "server-only"
import type { ProviderId } from "../types"

export type RealProvider = Exclude<ProviderId, "demo">

export interface ModelMessage {
  role: "user" | "assistant"
  content: string
}

export interface CallOptions {
  provider: RealProvider
  system: string
  messages: ModelMessage[]
  json?: boolean
  maxTokens?: number
}

interface ProviderConfig {
  apiKey?: string
  baseUrl: string
  model: string
}

function config(provider: RealProvider): ProviderConfig {
  const env = process.env
  switch (provider) {
    case "claude":
      return {
        apiKey: env.ANTHROPIC_API_KEY,
        baseUrl: env.ANTHROPIC_BASE_URL || "https://api.anthropic.com",
        model: env.CLAUDE_MODEL || "claude-sonnet-4-5",
      }
    case "qwen":
      return {
        apiKey: env.DASHSCOPE_API_KEY,
        // Mainland China endpoint by default; use https://dashscope-intl.aliyuncs.com/compatible-mode/v1 outside China.
        baseUrl: env.QWEN_BASE_URL || "https://dashscope.aliyuncs.com/compatible-mode/v1",
        model: env.QWEN_MODEL || "qwen-plus",
      }
    case "deepseek":
      return {
        apiKey: env.DEEPSEEK_API_KEY,
        baseUrl: env.DEEPSEEK_BASE_URL || "https://api.deepseek.com",
        model: env.DEEPSEEK_MODEL || "deepseek-chat",
      }
  }
}

export const REAL_PROVIDERS: RealProvider[] = ["claude", "qwen", "deepseek"]

export function isConfigured(provider: RealProvider): boolean {
  return Boolean(config(provider).apiKey)
}

export function providerStatus(): Record<RealProvider, boolean> {
  return { claude: isConfigured("claude"), qwen: isConfigured("qwen"), deepseek: isConfigured("deepseek") }
}

/** Resolve "auto" / unconfigured choices to a usable provider, or "demo" if no key is set. */
export function resolveProvider(requested: ProviderId | "auto" | undefined): ProviderId {
  if (requested === "demo") return "demo"
  if (requested && requested !== "auto" && isConfigured(requested)) return requested
  const preferred = process.env.AI_PROVIDER as RealProvider | undefined
  if (preferred && REAL_PROVIDERS.includes(preferred) && isConfigured(preferred)) return preferred
  return REAL_PROVIDERS.find(isConfigured) ?? "demo"
}

export class ProviderError extends Error {
  constructor(
    public provider: RealProvider,
    message: string
  ) {
    super(`${provider}: ${message}`)
  }
}

export async function callModel({ provider, system, messages, json, maxTokens = 1500 }: CallOptions): Promise<string> {
  const cfg = config(provider)
  if (!cfg.apiKey) throw new ProviderError(provider, "no API key configured")
  const signal = AbortSignal.timeout(Number(process.env.AI_TIMEOUT_MS || 60000))

  if (provider === "claude") {
    const res = await fetch(`${cfg.baseUrl.replace(/\/$/, "")}/v1/messages`, {
      method: "POST",
      signal,
      headers: {
        "content-type": "application/json",
        "x-api-key": cfg.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({ model: cfg.model, max_tokens: maxTokens, system, messages }),
    })
    if (!res.ok) throw new ProviderError(provider, `HTTP ${res.status} ${(await res.text()).slice(0, 300)}`)
    const data = (await res.json()) as { content?: { type: string; text?: string }[] }
    return (data.content ?? [])
      .filter((c) => c.type === "text")
      .map((c) => c.text ?? "")
      .join("")
  }

  // Qwen (DashScope compatible mode) and DeepSeek both speak the OpenAI chat completions format.
  const res = await fetch(`${cfg.baseUrl.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    signal,
    headers: { "content-type": "application/json", authorization: `Bearer ${cfg.apiKey}` },
    body: JSON.stringify({
      model: cfg.model,
      max_tokens: maxTokens,
      messages: [{ role: "system", content: system }, ...messages],
      ...(json ? { response_format: { type: "json_object" } } : {}),
    }),
  })
  if (!res.ok) throw new ProviderError(provider, `HTTP ${res.status} ${(await res.text()).slice(0, 300)}`)
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] }
  return data.choices?.[0]?.message?.content ?? ""
}

/** Pull the first JSON object out of a model reply (handles ```json fences and stray prose). */
export function extractJson<T>(text: string): T | null {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/)
  const candidate = fenced ? fenced[1] : text
  const start = candidate.indexOf("{")
  const end = candidate.lastIndexOf("}")
  if (start === -1 || end <= start) return null
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as T
  } catch {
    return null
  }
}
