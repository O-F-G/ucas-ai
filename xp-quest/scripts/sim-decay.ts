// Dev-only: simulates rust over idle periods. Usage: npx tsx scripts/sim-decay.ts
import { applyEvent, initialState, toView } from "../src/lib/game";

const DAY = 86_400_000;
const start = Date.parse("2026-10-01T12:00:00Z");
const s = initialState(start);

for (let d = 0; d < 30; d++) {
  const now = start + d * DAY;
  applyEvent(s, { skill: "chinese", action: "minutes", amount: 30 }, now);
  applyEvent(s, { skill: "strength", action: "session" }, now);
  applyEvent(s, { skill: "building", action: "session" }, now);
  applyEvent(s, { skill: "jobs", action: "application" }, now);
}
const last = start + 29 * DAY;
console.log("after 30 active days:", s.xp);

for (const idle of [3, 6, 8, 14, 20, 30, 60]) {
  const v = toView(s, last + idle * DAY);
  const pct = (id: "chinese" | "strength" | "building" | "jobs") => ((100 * v.xp[id]) / s.xp[id]).toFixed(1) + "%";
  console.log(`idle ${idle}d  chinese ${pct("chinese")}  strength ${pct("strength")}  jobs ${pct("jobs")}  building ${pct("building")}`);
}
