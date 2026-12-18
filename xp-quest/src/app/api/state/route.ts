import type { NextRequest } from "next/server";
import { VIEW_COOKIE, isBotRequest, isViewKey, unauthorized } from "@/lib/auth";
import { toView } from "@/lib/game";
import { loadState } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isViewKey(request.cookies.get(VIEW_COOKIE)?.value) && !isBotRequest(request)) return unauthorized();
  const view = toView(await loadState());
  return Response.json(view, { headers: { "Cache-Control": "no-store" } });
}
