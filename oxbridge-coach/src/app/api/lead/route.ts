import { appendFile, mkdir } from "node:fs/promises"
import path from "node:path"
import { clientIp, LIMITS, rateLimit, tooMany } from "@/lib/rate-limit"

const ROLES = new Set(["student", "parent", "school", "other"])

/**
 * Enquiry form. Delivered to LEADS_WEBHOOK_URL if set (Slack, Discord, Feishu/Lark or any JSON
 * webhook), and appended to LEADS_FILE (default data/leads.jsonl) when the filesystem is writable.
 */
export async function POST(request: Request) {
  if (!rateLimit(`lead:${clientIp(request)}`, LIMITS.lead.limit, LIMITS.lead.windowMs)) return tooMany()

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!body) return Response.json({ error: "bad_request" }, { status: 400 })
  // Honeypot: bots fill every field.
  if (typeof body.website === "string" && body.website.trim()) return Response.json({ ok: true })

  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "")
  const lead = {
    name: str(body.name, 100),
    email: str(body.email, 200),
    role: ROLES.has(body.role as string) ? (body.role as string) : "other",
    message: str(body.message, 2000),
    lang: body.lang === "zh" ? "zh" : "en",
    receivedAt: new Date().toISOString(),
  }
  if (!lead.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) {
    return Response.json({ error: "invalid" }, { status: 400 })
  }

  let delivered = false

  const webhook = process.env.LEADS_WEBHOOK_URL
  if (webhook) {
    const text = `New ${lead.role} enquiry from ${lead.name} <${lead.email}> (${lead.lang})\n${lead.message || "(no message)"}`
    const isFeishu = /feishu|larksuite/.test(webhook)
    try {
      const res = await fetch(webhook, {
        method: "POST",
        signal: AbortSignal.timeout(8000),
        headers: { "content-type": "application/json" },
        body: JSON.stringify(isFeishu ? { msg_type: "text", content: { text } } : { text, content: text, lead }),
      })
      delivered = res.ok
    } catch (err) {
      console.error("[lead] webhook failed", err)
    }
  }

  try {
    const file = process.env.LEADS_FILE || path.join(process.cwd(), "data", "leads.jsonl")
    await mkdir(path.dirname(file), { recursive: true })
    await appendFile(file, JSON.stringify(lead) + "\n", "utf8")
    delivered = true
  } catch (err) {
    if (!delivered) console.error("[lead] could not store enquiry", err)
  }

  if (!delivered) {
    console.log("[lead]", JSON.stringify(lead))
    return Response.json({ error: "not_delivered" }, { status: 502 })
  }
  return Response.json({ ok: true })
}
