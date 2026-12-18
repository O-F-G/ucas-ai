import type { QuestView } from "@/lib/game";
import { SKILLS } from "@/lib/rules";

function QuestList({ title, quests }: { title: string; quests: QuestView[] }) {
  if (quests.length === 0) return null;
  return (
    <div>
      <h3 className="mb-2 text-[8px] text-[#6b76b8] sm:text-[9px]">{title}</h3>
      <ul className="space-y-2">
        {quests.map((q) => {
          const pct = q.target ? Math.min(1, q.progress / q.target) : q.done ? 1 : 0;
          return (
            <li key={q.id} className={`flex items-center gap-2 ${q.done ? "opacity-60" : ""}`}>
              <span
                className="slot grid size-4 shrink-0 place-items-center text-[8px]"
                style={{ color: SKILLS[q.skill].color }}
              >
                {q.done ? "✓" : ""}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-2 text-[8px] sm:text-[9px]">
                  <span className={`truncate ${q.done ? "line-through" : ""}`}>{q.label}</span>
                  <span className="shrink-0 text-gold">+{q.rewardXp}</span>
                </div>
                {q.target ? (
                  <div className="bar-track mt-1 h-1.5">
                    <div className="bar-fill h-full" style={{ width: `${pct * 100}%`, background: SKILLS[q.skill].color }} />
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function Quests({ quests }: { quests: QuestView[] }) {
  return (
    <section className="panel space-y-4 p-3 sm:p-4">
      <h2 className="text-shadow-px text-[10px] text-[#aab4e8]">QUESTS</h2>
      <QuestList title="TODAY" quests={quests.filter((q) => q.period === "daily")} />
      <QuestList title="THIS WEEK" quests={quests.filter((q) => q.period === "weekly")} />
    </section>
  );
}
