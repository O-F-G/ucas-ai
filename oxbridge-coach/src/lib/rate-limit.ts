import "server-only"

/**
 * In-memory limits for a single server instance. Good enough for one container; for several
 * instances behind a load balancer, move this to Redis.
 */

interface Bucket {
  count: number
  resetAt: number
}

const buckets = new Map<string, Bucket>()

export function clientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for")
  return (fwd?.split(",")[0] || request.headers.get("x-real-ip") || "local").trim()
}

/** Returns true if the request is allowed. */
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now()
  const b = buckets.get(key)
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    if (buckets.size > 10_000) {
      for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k)
    }
    return true
  }
  if (b.count >= limit) return false
  b.count++
  return true
}

const num = (v: string | undefined, fallback: number) => (v && Number.isFinite(Number(v)) ? Number(v) : fallback)

export const LIMITS = {
  chat: { limit: num(process.env.RATE_LIMIT_CHAT, 40), windowMs: 10 * 60_000 },
  feedback: { limit: num(process.env.RATE_LIMIT_FEEDBACK, 12), windowMs: 10 * 60_000 },
  lead: { limit: 5, windowMs: 10 * 60_000 },
}

let day = ""
let aiCallsToday = 0

/**
 * Global daily cap on paid AI calls, to protect your API bill. When it's reached, requests
 * fall back to demo mode (built-in rules) instead of failing. 0 = no cap.
 */
export function takeAiBudget(): boolean {
  const cap = num(process.env.AI_DAILY_LIMIT, 2000)
  if (cap <= 0) return true
  const today = new Date().toISOString().slice(0, 10)
  if (today !== day) {
    day = today
    aiCallsToday = 0
  }
  if (aiCallsToday >= cap) return false
  aiCallsToday++
  return true
}

export function tooMany() {
  return Response.json({ error: "rate_limited" }, { status: 429 })
}
