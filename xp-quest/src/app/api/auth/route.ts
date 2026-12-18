import type { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { VIEW_COOKIE, isViewKey } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const key = request.nextUrl.searchParams.get("key");
  const home = new URL("/", request.url);
  if (!isViewKey(key)) return Response.redirect(home, 303);
  const cookieStore = await cookies();
  cookieStore.set(VIEW_COOKIE, key!, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return new Response(null, { status: 303, headers: { Location: home.pathname } });
}
