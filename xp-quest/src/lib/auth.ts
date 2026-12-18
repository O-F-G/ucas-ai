import { createHash, timingSafeEqual } from "node:crypto";

export const VIEW_COOKIE = "xpq_view";

function safeEqual(a: string | undefined | null, b: string | undefined): boolean {
  if (!a || !b) return false;
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function isViewKey(value: string | undefined | null): boolean {
  return safeEqual(value, process.env.VIEW_KEY);
}

export function isBotRequest(req: Request): boolean {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : null;
  return safeEqual(token, process.env.BOT_KEY);
}

export function unauthorized(): Response {
  return Response.json({ error: "unauthorized" }, { status: 401 });
}
