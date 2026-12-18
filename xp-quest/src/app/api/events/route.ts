import { isBotRequest, unauthorized } from "@/lib/auth";
import { applyEvent, toView } from "@/lib/game";
import { ACTIONS, SKILLS, isSkill } from "@/lib/rules";
import { mutate, undoLast, usingRedis } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Catalogue of skills and actions so the bot can discover valid inputs. */
export async function GET(request: Request) {
  if (!isBotRequest(request)) return unauthorized();
  return Response.json({
    storage: usingRedis() ? "redis" : "memory",
    skills: Object.values(SKILLS).map((s) => ({
      id: s.id,
      name: s.name,
      dailyCap: s.dailyCap,
      actions: ACTIONS[s.id].map((a) => ({
        id: a.id,
        label: a.label,
        xpPerUnit: a.xp,
        unit: a.unit,
        maxAmount: a.maxAmount,
        big: !!a.big,
        proofBonus: a.proofBonus ?? 0,
      })),
    })),
  });
}

function str(v: unknown, max: number): string | undefined {
  return typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined;
}

export async function POST(request: Request) {
  if (!isBotRequest(request)) return unauthorized();
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body must be JSON" }, { status: 400 });
  }
  if (!isSkill(body.skill)) {
    return Response.json({ error: `skill must be one of ${Object.keys(SKILLS).join(", ")}` }, { status: 400 });
  }
  const skill = body.skill;
  const amount = body.amount === undefined ? undefined : Number(body.amount);
  const proof = str(body.proof, 500);
  if (proof && !/^https?:\/\//i.test(proof)) {
    return Response.json({ error: "proof must be an http(s) URL" }, { status: 400 });
  }

  const result = await mutate((state) => {
    const r = applyEvent(state, { skill, action: String(body.action ?? ""), amount, note: str(body.note, 160), proof });
    return { r, view: r.ok ? toView(state) : null };
  }, (res) => res.r.ok);
  if (!result.r.ok) return Response.json({ error: result.r.error }, { status: 400 });

  const v = result.view!;
  return Response.json({
    events: result.r.events,
    totalXp: v.totalXp,
    todayXp: v.todayXp,
    streak: v.streak.current,
    xp: v.xp,
  });
}

/** Undo the most recent change (one step). */
export async function DELETE(request: Request) {
  if (!isBotRequest(request)) return unauthorized();
  const ok = await undoLast();
  return Response.json({ undone: ok }, { status: ok ? 200 : 409 });
}
