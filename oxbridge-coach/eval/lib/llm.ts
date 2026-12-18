import { createHash } from "node:crypto"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

/**
 * Minimal Anthropic Messages API client for the eval. The app's own provider module imports
 * "server-only", so it cannot be loaded from a script; this mirrors its request shape instead.
 */

export function findAnthropicKey(appDir: string): string | undefined {
  if (process.env.ANTHROPIC_API_KEY) return process.env.ANTHROPIC_API_KEY
  const envFile = join(appDir, ".env.local")
  if (!existsSync(envFile)) return undefined
  const line = readFileSync(envFile, "utf8")
    .split(/\r?\n/)
    .find((l) => /^\s*ANTHROPIC_API_KEY\s*=/.test(l))
  const v = line?.split("=").slice(1).join("=").trim().replace(/^["']|["']$/g, "")
  return v || undefined
}

export function findModel(appDir: string): string {
  if (process.env.CLAUDE_MODEL) return process.env.CLAUDE_MODEL
  const envFile = join(appDir, ".env.local")
  if (existsSync(envFile)) {
    const line = readFileSync(envFile, "utf8")
      .split(/\r?\n/)
      .find((l) => /^\s*CLAUDE_MODEL\s*=/.test(l))
    const v = line?.split("=").slice(1).join("=").trim()
    if (v) return v
  }
  return "claude-sonnet-4-5"
}

export interface LlmClient {
  complete(system: string, user: string, maxTokens?: number): Promise<{ text: string; cached: boolean }>
}

export function makeClient(key: string, model: string, cacheDir: string): LlmClient {
  mkdirSync(cacheDir, { recursive: true })
  return {
    async complete(system, user, maxTokens = 2500) {
      const hash = createHash("sha256").update(`${model}\n${system}\n---\n${user}`).digest("hex").slice(0, 32)
      const file = join(cacheDir, `${hash}.json`)
      if (existsSync(file)) return { text: JSON.parse(readFileSync(file, "utf8")).text as string, cached: true }
      let lastErr: unknown
      for (let attempt = 0; attempt < 4; attempt++) {
        try {
          const res = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
            body: JSON.stringify({ model, max_tokens: maxTokens, system, messages: [{ role: "user", content: user }] }),
          })
          if (res.status === 429 || res.status >= 500) throw new Error(`HTTP ${res.status}`)
          if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}: ${await res.text()}`), { fatal: true })
          const body = (await res.json()) as { content: { type: string; text?: string }[] }
          const text = body.content.filter((c) => c.type === "text").map((c) => c.text).join("")
          writeFileSync(file, JSON.stringify({ model, text }, null, 2))
          return { text, cached: false }
        } catch (e) {
          lastErr = e
          if ((e as { fatal?: boolean }).fatal) break
          await new Promise((r) => setTimeout(r, 1500 * 2 ** attempt))
        }
      }
      throw lastErr
    },
  }
}

export function extractJson(text: string): Record<string, unknown> | null {
  const start = text.indexOf("{")
  const end = text.lastIndexOf("}")
  if (start < 0 || end <= start) return null
  try {
    return JSON.parse(text.slice(start, end + 1))
  } catch {
    return null
  }
}

export async function pool<T, R>(items: T[], concurrency: number, fn: (t: T, i: number) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length)
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, async () => {
      while (next < items.length) {
        const i = next++
        out[i] = await fn(items[i], i)
      }
    })
  )
  return out
}
