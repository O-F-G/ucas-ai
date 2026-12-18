import { isBotRequest, unauthorized } from "@/lib/auth";
import { addCustomQuest, completeQuestManually, removeCustomQuest, toView } from "@/lib/game";
import { isSkill } from "@/lib/rules";
import { loadState, mutate } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isBotRequest(request)) return unauthorized();
  return Response.json({ quests: toView(await loadState()).quests });
}

/**
 * { "op": "complete", "id": "..." }
 * { "op": "add", "label": "...", "period": "daily" | "weekly", "skill": "...", "rewardXp": 50 }
 * { "op": "remove", "id": "c-..." }
 */
export async function POST(request: Request) {
  if (!isBotRequest(request)) return unauthorized();
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body must be JSON" }, { status: 400 });
  }

  if (body.op === "complete") {
    const r = await mutate((s) => completeQuestManually(s, String(body.id ?? "")), (res) => res.ok);
    return r.ok ? Response.json({ events: r.events }) : Response.json({ error: r.error }, { status: 400 });
  }

  if (body.op === "add") {
    const label = typeof body.label === "string" ? body.label.trim().slice(0, 60) : "";
    const period = body.period === "weekly" ? "weekly" : body.period === "daily" ? "daily" : null;
    const rewardXp = Math.round(Number(body.rewardXp ?? 50));
    if (!label || !period || !isSkill(body.skill) || !(rewardXp > 0 && rewardXp <= 300)) {
      return Response.json({ error: "Need label, period (daily|weekly), skill and rewardXp (1-300)" }, { status: 400 });
    }
    const skill = body.skill;
    const quest = await mutate((s) => addCustomQuest(s, { label, period, skill, rewardXp }));
    return Response.json({ quest });
  }

  if (body.op === "remove") {
    const ok = await mutate((s) => removeCustomQuest(s, String(body.id ?? "")), (res) => res);
    return Response.json({ removed: ok }, { status: ok ? 200 : 404 });
  }

  return Response.json({ error: 'op must be "complete", "add" or "remove"' }, { status: 400 });
}
