import type { XpEvent } from "@/lib/game";
import { SKILLS } from "@/lib/rules";

function time(ts: number, timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone }).format(ts);
}

function describe(e: XpEvent) {
  if (e.action === "quest") return e.label;
  if (e.action === "decay") return `${e.label} (${e.note})`;
  const qty = e.amount !== 1 || ["pages", "minutes", "characters", "commits", "km", "sets"].includes(e.action) ? `${e.amount} ` : "";
  const what = e.action === "pages" ? `read ${qty}pages` : e.action === "minutes" ? `${e.label} ${qty}min` : e.action === "km" ? `covered ${qty}km` : `${e.label}${qty ? ` x${e.amount}` : ""}`;
  return e.note ? `${what}: "${e.note}"` : what;
}

export default function Feed({ events, freshIds, timeZone }: { events: XpEvent[]; freshIds: Set<string>; timeZone: string }) {
  return (
    <section className="panel flex min-h-0 flex-col p-3 sm:p-4">
      <h2 className="text-shadow-px mb-3 text-[10px] text-[#aab4e8]">ADVENTURE LOG</h2>
      {events.length === 0 ? (
        <p className="text-[9px] leading-relaxed text-[#6b76b8]">
          Nothing yet. Your bot will post here when you read, study Chinese, apply or build.
        </p>
      ) : (
        <ol className="max-h-72 space-y-2 overflow-y-auto pr-1 lg:max-h-[22rem]">
          {events.map((e) => {
            const s = SKILLS[e.skill];
            return (
              <li
                key={e.id}
                className={`text-[8px] leading-[1.7] sm:text-[9px] ${freshIds.has(e.id) ? "anim-pop" : ""}`}
              >
                <span className="text-[#6b76b8]">[{time(e.ts, timeZone)}]</span>{" "}
                {e.xp < 0 ? (
                  <span className="text-[#8a8fb8]">{e.xp} XP</span>
                ) : (
                  <span className="text-leaf">+{e.xp} XP</span>
                )}{" "}
                <span style={{ color: s.color }}>{s.title}</span>
                <span className="text-[#f4ecd8]">: </span>
                <span className="font-sans text-[11px] text-[#f4ecd8]">{describe(e)}</span>
                {e.multiplier > 1 && <span className="text-[#ffb347]"> x{e.multiplier.toFixed(1)}</span>}
                {e.capped && <span className="text-[#6b76b8]"> (tired)</span>}
                {e.levelUp && <span className="text-gold"> LEVEL {e.levelUp}!</span>}
                {e.proof && (
                  <a href={e.proof} target="_blank" rel="noreferrer" className="ml-1 text-mana underline">
                    proof
                  </a>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
