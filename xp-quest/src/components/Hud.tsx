import type { ViewState } from "@/lib/game";
import { DECAY_GRACE, SKILLS, SKILL_IDS, auraFor, levelFromXp, totalLevelOf, type SkillId } from "@/lib/rules";

function rustStatus(id: SkillId, idle: number | null): { text: string; color: string } | null {
  const grace = DECAY_GRACE[id];
  if (grace === null) return { text: "never rusts", color: "#6b76b8" };
  if (idle === null) return null;
  if (idle > grace) return { text: "rusting", color: "#ff8a8a" };
  const left = grace - idle + 1;
  return left <= 2 ? { text: `rust in ${left}d`, color: "#ffb347" } : null;
}
import PixelIcon from "./PixelIcon";
import { ICONS } from "./sprites";

export function TopBar({ view }: { view: ViewState }) {
  const totalLevel = totalLevelOf(view.xp);
  const { aura, next } = auraFor(totalLevel);
  const { streak } = view;
  return (
    <header className="panel flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="flex items-center gap-3">
        <PixelIcon sprite={ICONS.star} size={22} />
        <div>
          <h1 className="text-shadow-px text-[12px] text-gold sm:text-sm">XP QUEST</h1>
          <p className="mt-1 text-[8px] text-[#aab4e8] sm:text-[9px]">Total Lv {totalLevel} · {view.totalXp.toLocaleString()} XP</p>
          <p className="mt-1 text-[8px] sm:text-[9px]">
            <span className="text-[#aab4e8]">Aura </span>
            <span className="text-shadow-px" style={{ color: aura.color }}>{aura.name}</span>
            {next && <span className="text-[#6b76b8]"> · {next.name} at Lv {next.min}</span>}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-4 text-[9px] sm:text-[10px]">
        <div className="slot flex items-center gap-2 px-2 py-1.5" title="Daily streak">
          <PixelIcon sprite={ICONS.flame} size={16} className={streak.alive ? "" : "opacity-30 grayscale"} />
          <span className={streak.alive ? "text-[#ffb347]" : "text-[#6b76b8]"}>{streak.current}d</span>
          <span className="text-[#aab4e8]">x{streak.multiplier.toFixed(1)}</span>
        </div>
        <div className="slot px-2 py-1.5" title="XP earned today">
          <span className="text-leaf">+{view.todayXp}</span>
          <span className="text-[#aab4e8]"> today</span>
        </div>
      </div>
    </header>
  );
}

export function SkillBars({ view }: { view: ViewState }) {
  return (
    <section className="panel p-3 sm:p-4">
      <h2 className="text-shadow-px mb-3 text-[10px] text-[#aab4e8]">SKILLS</h2>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
        {SKILL_IDS.map((id) => {
          const s = SKILLS[id];
          const lv = levelFromXp(view.xp[id]);
          const rust = rustStatus(id, view.idleDays[id]);
          return (
            <li key={id} className="flex items-center gap-3">
              <div className="slot grid size-10 shrink-0 place-items-center">
                <PixelIcon sprite={ICONS[id]} size={24} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2 text-[9px] sm:text-[10px]">
                  <span className="text-shadow-px truncate" style={{ color: s.color }}>
                    {s.name}
                  </span>
                  <span className="text-shadow-px shrink-0">Lv {lv.level}</span>
                </div>
                <div className="bar-track mt-1.5 h-3 w-full">
                  <div className="bar-fill h-full" style={{ width: `${Math.max(2, lv.progress * 100)}%`, background: s.color }} />
                </div>
                <div className="mt-1 flex justify-between text-[7px] text-[#aab4e8] sm:text-[8px]">
                  <span>
                    {s.title}
                    {rust && <span style={{ color: rust.color }}> · {rust.text}</span>}
                  </span>
                  <span>
                    {lv.into}/{lv.needed}
                  </span>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Stats({ view }: { view: ViewState }) {
  const s = view.stats;
  const items: [string, number][] = [
    ["Books", s.booksFinished],
    ["Pages", s.pagesRead],
    ["中文 min", s.chineseMinutes],
    ["Applied", s.applications],
    ["Interviews", s.interviews],
    ["Shipped", s.shipped],
    ["Cardio min", s.cardioMinutes],
    ["Km", s.km],
    ["Lifts", s.strengthSessions],
    ["PRs", s.prs],
  ];
  return (
    <section className="panel grid grid-cols-5 gap-2 p-3">
      {items.map(([label, n]) => (
        <div key={label} className="slot px-1 py-2 text-center">
          <div className="text-shadow-px text-[11px] text-gold">{n.toLocaleString()}</div>
          <div className="mt-1 font-sans text-[9px] text-[#aab4e8]">{label}</div>
        </div>
      ))}
    </section>
  );
}
