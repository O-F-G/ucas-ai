"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ViewState, XpEvent } from "@/lib/game";
import {
  GEAR_ITEMS,
  SKILLS,
  SKILL_IDS,
  TIER_NAMES,
  auraFor,
  gearTier,
  levelFromXp,
  totalLevelOf,
} from "@/lib/rules";
import Feed from "./Feed";
import { SkillBars, Stats, TopBar } from "./Hud";
import PixelIcon from "./PixelIcon";
import Quests from "./Quests";
import { ICONS } from "./sprites";
import World, { type WorldTriggers } from "./World";

const POLL_MS = 10_000;

interface Toast {
  id: string;
  text: string;
  color: string;
  offset: number;
}

interface Banner {
  key: string;
  title: string;
  sub: string;
  chest: boolean;
}

/** New aura (from current total level) or new gear tier (from best-ever level), if this update earned one. */
function findUnlock(prev: ViewState, next: ViewState): Banner | null {
  const auraBefore = auraFor(totalLevelOf(prev.xp)).aura;
  const auraAfter = auraFor(totalLevelOf(next.xp)).aura;
  const bestAura = auraFor(totalLevelOf(prev.peakXp)).aura;
  if (auraAfter.tier > auraBefore.tier && auraAfter.tier > bestAura.tier) {
    return { key: `aura-${auraAfter.tier}`, title: "AURA UNLOCKED", sub: auraAfter.name, chest: false };
  }
  for (const id of SKILL_IDS) {
    const before = gearTier(levelFromXp(prev.peakXp[id]).level);
    const after = gearTier(levelFromXp(next.peakXp[id]).level);
    if (after > before) {
      return { key: `gear-${id}-${after}`, title: "NEW GEAR", sub: `${TIER_NAMES[after]} ${GEAR_ITEMS[id]}`, chest: true };
    }
  }
  return null;
}

export default function Game({ initial }: { initial: ViewState }) {
  const [view, setView] = useState(initial);
  const [triggers, setTriggers] = useState<WorldTriggers>({
    pigeon: 0,
    chest: 0,
    levelUp: 0,
    strength: 0,
    focus: 0,
    focusSkill: null,
  });
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [freshIds, setFreshIds] = useState<Set<string>>(new Set());
  const known = useRef(new Set(initial.events.map((e) => e.id)));

  const lastView = useRef(initial);

  const celebrate = useCallback((fresh: XpEvent[], unlock: Banner | null) => {
    setFreshIds(new Set(fresh.map((e) => e.id)));
    fresh = fresh.filter((e) => e.action !== "decay");
    if (!fresh.length) return;
    const pigeons = fresh.filter((e) => e.skill === "jobs" && e.action === "application").reduce((n, e) => n + e.amount, 0);
    const big = fresh.find((e) => e.big);
    const lvl = fresh.find((e) => e.levelUp);
    setTriggers((t) => ({
      pigeon: t.pigeon + pigeons,
      chest: t.chest + (big ? 1 : 0),
      levelUp: t.levelUp + (lvl ? 1 : 0),
      strength: t.strength + (fresh.some((e) => e.skill === "strength") ? 1 : 0),
      focus: t.focus + 1,
      focusSkill: fresh[fresh.length - 1].skill,
    }));

    const newToasts = fresh.slice(0, 4).map((e, i) => ({
      id: e.id,
      text: `+${e.xp} XP`,
      color: SKILLS[e.skill].color,
      offset: i,
    }));
    setToasts((ts) => [...ts, ...newToasts]);
    setTimeout(() => setToasts((ts) => ts.filter((t) => !newToasts.some((n) => n.id === t.id))), 1800);

    if (unlock || lvl || big) {
      const b: Banner = unlock
        ? unlock
        : lvl
          ? { key: lvl.id, title: "LEVEL UP!", sub: `${SKILLS[lvl.skill].title} Lv ${lvl.levelUp}`, chest: !!big }
          : { key: big!.id, title: "LOOT!", sub: big!.note ? `${big!.label}: ${big!.note}` : big!.label, chest: true };
      setBanner(b);
      setTimeout(() => setBanner((cur) => (cur?.key === b.key ? null : cur)), 3500);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    const poll = async () => {
      try {
        const res = await fetch("/api/state", { cache: "no-store" });
        if (res.status === 401) {
          window.location.reload();
          return;
        }
        if (!res.ok || !alive) return;
        const next: ViewState = await res.json();
        const fresh = next.events.filter((e) => !known.current.has(e.id)).reverse();
        next.events.forEach((e) => known.current.add(e.id));
        const unlock = findUnlock(lastView.current, next);
        lastView.current = next;
        setView(next);
        if (fresh.length) celebrate(fresh, unlock);
      } catch {
        // offline: try again next tick
      }
    };
    const id = setInterval(poll, POLL_MS);
    const onVisible = () => document.visibilityState === "visible" && poll();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [celebrate]);

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-3 py-4 sm:px-6 sm:py-6">
      <TopBar view={view} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <div className="panel relative overflow-hidden">
            <World view={view} triggers={triggers} />
            <div className="pointer-events-none absolute inset-0">
              {toasts.map((t) => (
                <span
                  key={t.id}
                  className="anim-float text-shadow-px absolute text-[10px] sm:text-sm"
                  style={{ left: `${48 + t.offset * 6}%`, top: `${58 - t.offset * 8}%`, color: t.color }}
                >
                  {t.text}
                </span>
              ))}
              {banner && (
                <div key={banner.key} className="anim-pop absolute inset-x-0 top-[12%] flex flex-col items-center gap-2 text-center">
                  {banner.chest && <PixelIcon sprite={ICONS.chest} size={40} className="anim-shake" />}
                  <div className="text-shadow-px text-base text-gold sm:text-2xl">{banner.title}</div>
                  <div className="text-shadow-px max-w-[90%] truncate text-[8px] sm:text-[11px]">{banner.sub}</div>
                </div>
              )}
              {!view.streak.alive && (
                <div className="anim-blink text-shadow-px absolute bottom-2 left-2 text-[7px] text-[#ff8a8a] sm:text-[9px]">
                  Streak lost. Slimes roam. Do one thing today.
                </div>
              )}
            </div>
          </div>
          <Stats view={view} />
          <div className="hidden lg:block">
            <Feed events={view.events} freshIds={freshIds} timeZone={view.timeZone} />
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <SkillBars view={view} />
          <Quests quests={view.quests} />
          <div className="lg:hidden">
            <Feed events={view.events} freshIds={freshIds} timeZone={view.timeZone} />
          </div>
        </div>
      </div>
    </main>
  );
}
