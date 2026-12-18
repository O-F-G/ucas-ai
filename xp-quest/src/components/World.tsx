"use client";

import { useEffect, useRef } from "react";
import type { ViewState } from "@/lib/game";
import {
  AURAS,
  SKILL_IDS,
  auraFor,
  gearTier,
  levelFromXp,
  looksFor,
  physiqueFor,
  totalLevelOf,
  type SkillId,
} from "@/lib/rules";
import {
  BOOK_COLORS,
  BUNNY,
  BUTTERFLY_A,
  BUTTERFLY_B,
  CHEST_BODY,
  CHEST_LID,
  DRAGON_A,
  DRAGON_B,
  DUMMY,
  FLOWER_COLORS,
  GLYPHS,
  GROUND,
  H,
  LANTERN,
  LEGEND_GLOW,
  PIGEON_A,
  PIGEON_B,
  PIGEON_PERCH,
  SLIME,
  TIER_COLORS,
  W,
  drawSprite,
  hash,
} from "./sprites";

export interface WorldTriggers {
  pigeon: number;
  chest: number;
  levelUp: number;
  strength: number;
  /** Increments when a new event arrives; the hero goes and does `focusSkill`. */
  focus: number;
  focusSkill: SkillId | null;
}

type Mood = "day" | "dusk" | "night";

interface Scene {
  mood: Mood;
  totalLevel: number;
  auraTier: number;
  pet: boolean;
  physique: number;
  looks: number;
  bestStreak: number;
  houseMaterial: number;
  goldLanterns: boolean;
  active: Record<SkillId, boolean>;
  houseBlocks: number;
  books: number;
  lanterns: number;
  perched: number;
  shipped: boolean;
  dummy: boolean;
  tiers: Record<SkillId, number>;
}

const HOUSE_X = 12;
const BLOCK = 6;
const WALL_COLS = 8;
const WALL_ROWS = 6;
const WALL_BLOCKS = WALL_COLS * WALL_ROWS;
const ROOF_LAYERS = [
  [-1, 8],
  [1, 6],
  [3, 4],
] as const;
const ROOF_BLOCKS = ROOF_LAYERS.reduce((n, [a, b]) => n + (b - a + 1), 0);
const MAX_BLOCKS = WALL_BLOCKS + ROOF_BLOCKS;
const SHELF_X = 70;
const SHELF_CAP = 24;
const CHEST_X = 150;
const LOFT_X = 206;

function sceneFrom(view: ViewState): Scene {
  const lv = (xp: number) => levelFromXp(xp).level;
  const building = lv(view.xp.building);
  const chinese = lv(view.xp.chinese);
  const totalLevel = totalLevelOf(view.xp);
  return {
    mood: view.streak.activeToday ? "day" : view.streak.alive ? "dusk" : "night",
    totalLevel,
    auraTier: auraFor(totalLevel).aura.tier,
    pet: view.streak.best >= 7,
    physique: physiqueFor(lv(view.xp.strength)),
    looks: looksFor(totalLevel),
    bestStreak: view.streak.best,
    houseMaterial: Math.min(HOUSE_MATERIALS.length - 1, Math.floor(building / 5)),
    goldLanterns: chinese >= 18,
    active: Object.fromEntries(SKILL_IDS.map((id) => [id, view.xp[id] > 0])) as Record<SkillId, boolean>,
    houseBlocks: Math.min(MAX_BLOCKS, building * 3 + view.stats.shipped * 5 + Math.floor(view.stats.buildSessions / 2)),
    books: view.stats.booksFinished,
    lanterns: view.xp.chinese > 0 ? Math.min(8, 1 + Math.floor(chinese / 3)) : 0,
    perched: Math.min(4, view.stats.applications),
    shipped: view.stats.shipped > 0,
    dummy: view.xp.strength > 0,
    tiers: Object.fromEntries(SKILL_IDS.map((id) => [id, gearTier(lv(view.peakXp[id]))])) as Record<SkillId, number>,
  };
}

const tri = (x: number) => {
  const f = x - Math.floor(x);
  return f < 0.5 ? f * 2 : 2 - f * 2;
};

function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function disc(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, c: string) {
  ctx.fillStyle = c;
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.floor(Math.sqrt(r * r - dy * dy));
    ctx.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
  }
}

const SKY: Record<Mood, string[]> = {
  day: ["#3f8fef", "#5ea8ff", "#86c1ff", "#b5dcff"],
  dusk: ["#23265e", "#4d3677", "#b0556e", "#f48c5a"],
  night: ["#050818", "#0a1030", "#111945", "#1a2356"],
};
const HILLS: Record<Mood, [string, string]> = {
  day: ["#6fae62", "#468f43"],
  dusk: ["#4b3a6a", "#35305a"],
  night: ["#17224a", "#101a3a"],
};

function drawSky(ctx: CanvasRenderingContext2D, mood: Mood, t: number) {
  const bands = SKY[mood];
  const bh = Math.ceil(GROUND / bands.length);
  bands.forEach((c, i) => {
    rect(ctx, 0, i * bh, W, bh, c);
    const next = bands[i + 1];
    if (next) {
      ctx.fillStyle = next;
      for (let x = 0; x < W; x += 2) ctx.fillRect(x + ((i & 1) ^ 0), (i + 1) * bh - 1, 1, 1);
      for (let x = 1; x < W; x += 4) ctx.fillRect(x, (i + 1) * bh - 2, 1, 1);
    }
  });

  if (mood !== "day") {
    const count = mood === "night" ? 60 : 20;
    for (let i = 0; i < count; i++) {
      const x = Math.floor(hash(i) * W);
      const y = Math.floor(hash(i + 99) * (mood === "night" ? 70 : 35));
      const twinkle = hash(i + Math.floor(t / 700)) > 0.85;
      rect(ctx, x, y, 1, 1, twinkle ? "#6b76b8" : "#f4ecd8");
    }
  }

  if (mood === "day") {
    disc(ctx, 196, 22, 9, "#fff3a0");
    disc(ctx, 196, 22, 7, "#ffe066");
    for (let i = 0; i < 3; i++) {
      const cx = ((i * 97 + t * 0.004 * (1 + i * 0.3)) % (W + 50)) - 30;
      const cy = 14 + i * 11;
      rect(ctx, cx, cy, 22, 4, "#ffffff");
      rect(ctx, cx + 4, cy - 3, 12, 3, "#ffffff");
      rect(ctx, cx + 2, cy + 4, 18, 1, "#dbeaff");
    }
  } else if (mood === "dusk") {
    disc(ctx, 204, 68, 10, "#ffb35c");
    disc(ctx, 204, 68, 8, "#ff8a3d");
  } else {
    disc(ctx, 196, 20, 7, "#f4ecd8");
    disc(ctx, 199, 18, 6, SKY.night[0]);
  }
}

function drawHills(ctx: CanvasRenderingContext2D, mood: Mood) {
  const [far, near] = HILLS[mood];
  for (let x = 0; x < W; x += 2) {
    const h1 = 22 + 9 * Math.sin(x * 0.028) + 5 * Math.sin(x * 0.071 + 1);
    const top1 = Math.round((GROUND - 8 - h1) / 2) * 2;
    rect(ctx, x, top1, 2, GROUND - top1, far);
  }
  for (let x = 0; x < W; x += 2) {
    const h2 = 10 + 5 * Math.sin(x * 0.05 + 2) + 3 * Math.sin(x * 0.13);
    const top2 = Math.round((GROUND - h2) / 2) * 2;
    rect(ctx, x, top2, 2, GROUND - top2, near);
  }
}

function drawGround(ctx: CanvasRenderingContext2D) {
  rect(ctx, 0, GROUND, W, H - GROUND, "#8a5a33");
  rect(ctx, 0, GROUND, W, 3, "#5bc236");
  rect(ctx, 0, GROUND, W, 1, "#8ae05c");
  for (let x = 0; x < W; x += 3) if (hash(x) > 0.6) rect(ctx, x, GROUND + 3, 1, 1, "#5bc236");
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(hash(i + 500) * W);
    const y = GROUND + 5 + Math.floor(hash(i + 900) * (H - GROUND - 5));
    rect(ctx, x, y, 2, 1, hash(i + 1300) > 0.7 ? "#7d7d8a" : "#6b4226");
  }
}

/** Wall material upgrades every 5 Building levels: wood, stone, marble, gold, crystal. */
const HOUSE_MATERIALS = [
  { base: "#a0663a", light: "#c28350", dark: "#6b4226" },
  { base: "#7d7d8a", light: "#a3a3b0", dark: "#55555f" },
  { base: "#e6e1d6", light: "#ffffff", dark: "#b3ab9c" },
  { base: "#e0b030", light: "#ffe27a", dark: "#a07818" },
  { base: "#6fd8f0", light: "#c8f6ff", dark: "#3a8fb8" },
];

function drawHouse(ctx: CanvasRenderingContext2D, blocks: number, shipped: boolean, material: number, t: number) {
  const m = HOUSE_MATERIALS[material];
  const walls = Math.min(blocks, WALL_BLOCKS);
  for (let i = 0; i < walls; i++) {
    const col = i % WALL_COLS;
    const row = Math.floor(i / WALL_COLS);
    const bx = HOUSE_X + col * BLOCK;
    const by = GROUND - (row + 1) * BLOCK;
    rect(ctx, bx, by, BLOCK, BLOCK, "#4a2a14");
    if (col === 1 && row <= 2) {
      rect(ctx, bx, by, BLOCK, BLOCK, "#5e3519");
      rect(ctx, bx + 1, by, 4, BLOCK, "#6e3f1f");
      if (row === 1) rect(ctx, bx + 4, by + 1, 1, 1, "#ffd54a");
      continue;
    }
    if ((col === 5 || col === 6) && row === 3) {
      rect(ctx, bx, by, BLOCK, BLOCK, "#4a2a14");
      rect(ctx, bx + 1, by + 1, 4, 4, "#9fd8ff");
      continue;
    }
    rect(ctx, bx, by, BLOCK, BLOCK, m.base);
    rect(ctx, bx, by, BLOCK, 1, m.light);
    rect(ctx, bx, by + BLOCK - 1, BLOCK, 1, m.dark);
    rect(ctx, bx + BLOCK - 1, by, 1, BLOCK, m.dark);
    if (material === 4 && hash(i + Math.floor(t / 400)) > 0.97) rect(ctx, bx + 2, by + 2, 1, 1, "#ffffff");
  }

  let roofPlaced = Math.max(0, blocks - WALL_BLOCKS);
  ROOF_LAYERS.forEach(([from, to], layer) => {
    for (let col = from; col <= to && roofPlaced > 0; col++, roofPlaced--) {
      const bx = HOUSE_X + col * BLOCK;
      const by = GROUND - (WALL_ROWS + layer + 1) * BLOCK;
      rect(ctx, bx, by, BLOCK, BLOCK, "#8e2f2f");
      rect(ctx, bx, by, BLOCK, 1, "#c14a3f");
      rect(ctx, bx, by + BLOCK - 1, BLOCK, 1, "#5e1f1f");
    }
  });

  if (blocks < MAX_BLOCKS && Math.floor(t / 500) % 2 === 0) {
    let bx: number;
    let by: number;
    if (blocks < WALL_BLOCKS) {
      bx = HOUSE_X + (blocks % WALL_COLS) * BLOCK;
      by = GROUND - (Math.floor(blocks / WALL_COLS) + 1) * BLOCK;
    } else {
      let idx = blocks - WALL_BLOCKS;
      let layer = 0;
      while (idx > ROOF_LAYERS[layer][1] - ROOF_LAYERS[layer][0]) {
        idx -= ROOF_LAYERS[layer][1] - ROOF_LAYERS[layer][0] + 1;
        layer++;
      }
      bx = HOUSE_X + (ROOF_LAYERS[layer][0] + idx) * BLOCK;
      by = GROUND - (WALL_ROWS + layer + 1) * BLOCK;
    }
    ctx.strokeStyle = "#ffd54a";
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, BLOCK - 1, BLOCK - 1);
  }

  if (shipped && blocks >= MAX_BLOCKS) {
    const cx = HOUSE_X + 6 * BLOCK + 1;
    const cy = GROUND - (WALL_ROWS + 3) * BLOCK;
    rect(ctx, cx, cy, 4, 7, "#6b6b78");
    rect(ctx, cx, cy, 4, 1, "#8d8d9a");
    for (let i = 0; i < 3; i++) {
      const p = ((t / 1800 + i / 3) % 1 + 1) % 1;
      rect(ctx, cx + 1 + Math.round(Math.sin(p * 6) * 2), cy - 3 - p * 18, 2 + (i & 1), 2, "#d8dbe6");
    }
  }
}

function drawShelf(ctx: CanvasRenderingContext2D, books: number) {
  const top = GROUND - 38;
  rect(ctx, SHELF_X, top, 30, 38, "#4a2a14");
  rect(ctx, SHELF_X + 1, top + 1, 28, 36, "#2e1a0c");
  for (let s = 0; s < 3; s++) rect(ctx, SHELF_X + 1, top + 12 + s * 12, 28, 1, "#6b4226");
  const shown = Math.min(books, SHELF_CAP);
  for (let i = 0; i < shown; i++) {
    const shelf = 2 - Math.floor(i / 8);
    const pos = i % 8;
    const h = 7 + Math.floor(hash(i + 7) * 3);
    const color = BOOK_COLORS[Math.floor(hash(i + 3) * BOOK_COLORS.length)];
    const bx = SHELF_X + 2 + pos * 3 + (pos > 3 ? 1 : 0);
    const by = top + 12 + shelf * 12 - h;
    rect(ctx, bx, by, 3, h, color);
    rect(ctx, bx, by + 2, 3, 1, "#f4ecd8");
  }
  const extra = Math.min(20, Math.max(0, books - SHELF_CAP));
  for (let i = 0; i < extra; i++) {
    rect(ctx, SHELF_X + 4 + (i % 2), top - 2 - i * 2, 12, 2, BOOK_COLORS[i % BOOK_COLORS.length]);
  }
}

function lanternPoints(count: number): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    const u = (i + 1) / (count + 1);
    pts.push([104 + u * 96, 38 + u * 4 + Math.sin(Math.PI * u) * 7]);
  }
  return pts;
}

function drawLanterns(ctx: CanvasRenderingContext2D, count: number, gold: boolean, t: number) {
  if (count === 0) return;
  for (let x = 104; x <= 200; x += 1) {
    const u = (x - 104) / 96;
    rect(ctx, x, 38 + u * 4 + Math.sin(Math.PI * u) * 7, 1, 1, "#3a2a1a");
  }
  rect(ctx, 102, 36, 2, GROUND - 36, "#6b4226");
  lanternPoints(count).forEach(([x, y], i) => {
    const sway = Math.round(Math.sin(t / 700 + i) * 0.8);
    drawSprite(ctx, LANTERN, x - 1 + sway, y + 1, false, gold ? { R: "#ffd54a", Y: "#fff8d0" } : undefined);
  });
}

function drawLoft(ctx: CanvasRenderingContext2D, perched: number, t: number) {
  rect(ctx, LOFT_X + 8, 70, 3, GROUND - 70, "#6b4226");
  rect(ctx, LOFT_X, 58, 20, 13, "#a0663a");
  rect(ctx, LOFT_X, 58, 20, 1, "#c28350");
  rect(ctx, LOFT_X, 70, 20, 1, "#6b4226");
  rect(ctx, LOFT_X + 3, 62, 5, 5, "#1b0f07");
  rect(ctx, LOFT_X + 12, 62, 5, 5, "#1b0f07");
  rect(ctx, LOFT_X - 2, 56, 24, 2, "#8e2f2f");
  for (let i = 0; i < perched; i++) {
    const bob = Math.floor(t / 600 + i) % 3 === 0 ? -1 : 0;
    drawSprite(ctx, PIGEON_PERCH, LOFT_X + i * 5, 52 + bob, i % 2 === 1);
  }
}

function drawDummy(ctx: CanvasRenderingContext2D, hitAt: number | null, t: number) {
  const s = hitAt === null ? Infinity : (t - hitAt) / 1000;
  const wobble = s < 1.2 ? Math.round(Math.sin(s * 25) * (1.2 - s) * 2) : 0;
  drawSprite(ctx, DUMMY, 184 + wobble, GROUND - DUMMY.rows.length);
}

type Activity = "wander" | "read" | "build" | "chinese" | "train" | "jog" | "send" | "sleep";

interface Brain {
  x: number;
  target: number;
  facingRight: boolean;
  moving: boolean;
  activity: Activity;
  duration: number;
  until: number;
  arrived: boolean;
  arrivedAt: number;
  lastPunch: number;
  sent: boolean;
  bunnyX: number;
  bunnyRight: boolean;
}

const SPOTS: Record<Exclude<Activity, "wander" | "jog">, { x: number; right: boolean }> = {
  read: { x: 86, right: false },
  build: { x: HOUSE_X + WALL_COLS * BLOCK + 1, right: false },
  chinese: { x: 132, right: true },
  train: { x: 170, right: true },
  send: { x: 192, right: true },
  sleep: { x: HOUSE_X + WALL_COLS * BLOCK + 3, right: false },
};

const SKILL_ACTIVITY: Record<SkillId, Activity> = {
  reading: "read",
  chinese: "chinese",
  jobs: "send",
  building: "build",
  cardio: "jog",
  strength: "train",
};

function newBrain(): Brain {
  return {
    x: 120,
    target: 120,
    facingRight: true,
    moving: false,
    activity: "wander",
    duration: 2000,
    until: 0,
    arrived: false,
    arrivedAt: 0,
    lastPunch: 0,
    sent: false,
    bunnyX: 108,
    bunnyRight: true,
  };
}

function pickActivity(scene: Scene, forced?: Activity): Activity {
  if (scene.mood === "night") return "sleep";
  if (forced) return forced;
  const options: [Activity, number][] = [["wander", 1.5]];
  for (const id of SKILL_IDS) if (scene.active[id]) options.push([SKILL_ACTIVITY[id], 1 + scene.tiers[id]]);
  let roll = Math.random() * options.reduce((n, [, w]) => n + w, 0);
  for (const [act, w] of options) {
    roll -= w;
    if (roll <= 0) return act;
  }
  return "wander";
}

function startActivity(b: Brain, scene: Scene, t: number, forced?: Activity) {
  const act = pickActivity(scene, forced);
  b.activity = act;
  b.arrived = false;
  b.sent = false;
  if (act === "wander") {
    b.target = 100 + Math.random() * 46;
    b.duration = 2500 + Math.random() * 2500;
  } else if (act === "jog") {
    b.target = b.x < 128 ? 196 : 60;
    b.until = t + 9000 + Math.min(4, scene.tiers.cardio) * 1500;
  } else {
    b.target = SPOTS[act].x;
    b.duration = act === "sleep" ? Infinity : 7000 + Math.random() * 4000;
  }
}

function updateBrain(b: Brain, scene: Scene, t: number, dt: number, anim: { pigeons: number[]; dummyAt: number | null }) {
  if ((scene.mood === "night") !== (b.activity === "sleep")) startActivity(b, scene, t);
  const cardio = Math.min(4, scene.tiers.cardio);
  const speed = b.activity === "jog" ? 0.05 + cardio * 0.008 : 0.02 + cardio * 0.004;
  const dx = b.target - b.x;
  if (Math.abs(dx) > 0.6) {
    b.x += Math.sign(dx) * Math.min(Math.abs(dx), speed * dt);
    b.facingRight = dx > 0;
    b.moving = true;
  } else {
    b.x = b.target;
    b.moving = false;
    if (b.activity === "jog") {
      if (t < b.until) b.target = b.target > 128 ? 60 : 196;
      else startActivity(b, scene, t);
    } else if (!b.arrived) {
      b.arrived = true;
      b.arrivedAt = t;
      b.until = t + b.duration;
      if (b.activity !== "wander") b.facingRight = SPOTS[b.activity].right;
    } else if (t > b.until) {
      startActivity(b, scene, t);
    }
  }

  if (b.arrived && b.activity === "train") {
    const punch = Math.floor(t / 600);
    if (punch !== b.lastPunch && punch % 2 === 0) anim.dummyAt = t;
    b.lastPunch = punch;
  }
  if (b.arrived && b.activity === "send" && !b.sent && t - b.arrivedAt > 1500) {
    anim.pigeons.push(t);
    b.sent = true;
  }

  if (scene.pet) {
    const bt = b.x + (b.facingRight ? -10 : 14);
    const bdx = bt - b.bunnyX;
    if (Math.abs(bdx) > 3) {
      b.bunnyX += Math.sign(bdx) * Math.min(Math.abs(bdx), (speed + 0.005) * dt);
      b.bunnyRight = bdx > 0;
    }
  }
}

const SKIN = "#f7dcc9";
const SKIN_SHADE = "#e6b9a2";
const LIPS = "#d49a86";
const HAIR = "#111117";
const HAIR_HI = "#3a3a52";
const TOP = "#1d1e25";
const TOP_HI = "#343644";
const TOP_LINE = "#0e0f13";
const BLAZER = "#25262f";
const SHIRT = "#f2f2f6";
const BELT = "#0a0a0d";
const TROUSERS = "#131419";
const SHOE = "#ededf2";
const SOLE = "#8e8e9c";
const HERO_W = 14;
const HERO_H = 17;

/**
 * Drawn facing right in a 14x17 box, then mirrored. Physique widens shoulders and arms;
 * looks adds hair styling and a smile; gear (peak-based) adds glasses, scarf, tailoring, sneakers, wristbands, pickaxe.
 */
function drawHero(ctx: CanvasRenderingContext2D, scene: Scene, b: Brain, t: number): { x: number; y: number } {
  const { reading, chinese, jobs, building, cardio, strength } = scene.tiers;
  const s = scene.physique;
  const looks = scene.looks;
  const x0 = Math.round(b.x);
  const y0 = GROUND - HERO_H;
  const doing = b.arrived ? b.activity : b.activity === "jog" ? "jog" : "walk";
  const stepMs = b.activity === "jog" ? 90 : 180 - Math.min(4, cardio) * 25;
  const walkFrame = b.moving ? Math.floor(t / stepMs) % 2 : 0;
  const flip = !b.facingRight;
  const dir = flip ? -1 : 1;
  const P = (c: number, r: number, w: number, h: number, col: string) =>
    rect(ctx, flip ? x0 + HERO_W - c - w : x0 + c, y0 + r, w, h, col);

  const blazer = jobs >= 2;
  const body = blazer ? BLAZER : TOP;
  const armW = s >= 2 ? 2 : 1;
  const shL = 4 - s;
  const shR = 9 + s;
  const band = TIER_COLORS[strength];
  const punching = doing === "train" && Math.floor(t / 300) % 2 === 0;

  const arm = (c0: number, front: boolean) => {
    P(c0, 7, armW, 2, body);
    P(c0, 9, armW, 2, blazer ? body : SKIN);
    if (band) P(c0, 10, armW, 1, band);
    P(c0, 11, armW, 1, SKIN);
    if (s >= 3) P(front ? c0 + armW : c0 - 1, 8, 1, 1, body);
  };

  arm(shL - armW, false);

  if (walkFrame) {
    P(5, 11, 4, 1, BELT);
    P(3, 12, 3, 3, TROUSERS);
    P(8, 12, 3, 3, TROUSERS);
    P(2, 15, 4, 1, SHOE);
    P(2, 16, 4, 1, SOLE);
    P(8, 15, 4, 1, SHOE);
    P(8, 16, 4, 1, SOLE);
    if (cardio > 0) {
      P(3, 15, 1, 1, TIER_COLORS[cardio]!);
      P(9, 15, 1, 1, TIER_COLORS[cardio]!);
    }
  } else {
    P(4, 11, 6, 1, BELT);
    P(4, 12, 2, 3, TROUSERS);
    P(8, 12, 2, 3, TROUSERS);
    P(4, 15, 3, 1, SHOE);
    P(4, 16, 3, 1, SOLE);
    P(8, 15, 3, 1, SHOE);
    P(8, 16, 3, 1, SOLE);
    if (cardio > 0) {
      P(5, 15, 1, 1, TIER_COLORS[cardio]!);
      P(9, 15, 1, 1, TIER_COLORS[cardio]!);
    }
  }
  P(8, 11, 1, 1, TIER_COLORS[jobs] ?? SOLE);

  for (let r = 7; r <= 10; r++) {
    const taper = r <= 8 ? 0 : r === 9 ? Math.ceil(s / 2) : s;
    P(shL + taper, r, shR - shL - taper * 2 + 1, 1, body);
  }
  if (s >= 1) {
    P(shL, 7, 2, 1, TOP_HI);
    P(shR - 1, 7, 2, 1, TOP_HI);
  }
  if (s >= 2 && !blazer) P(7, 8, 2, 1, TOP_HI);
  if (s >= 3 && !blazer) P(6, 9, 1, 1, TOP_LINE);
  if (jobs >= 1) {
    const tie = TIER_COLORS[jobs]!;
    P(8, 7, 2, 1, SHIRT);
    P(8, 8, 1, 2, tie);
    if (jobs >= 5 && Math.floor(t / 900) % 3 === 0) P(8, 8, 1, 1, "#ffffff");
  }
  if (blazer) P(7, 7, 1, 2, TOP_HI);
  if (jobs >= 3 && s >= 1) P(shR, 8, 1, 1, SHIRT);

  if (punching) {
    const skin = blazer ? body : SKIN;
    P(shR + 1, 8, 5, armW, skin);
    P(shR + 1, 8, 2, armW, body);
    if (band) P(shR + 5, 8, 1, armW, band);
    P(shR + 6, 7, 2, armW + 1, SKIN);
  } else {
    arm(shR + 1, true);
  }

  P(6, 6, 3, 1, SKIN_SHADE);
  P(5, 1, 5, 5, SKIN);
  P(10, 3, 1, 1, SKIN);
  P(5, 5, 1, 1, SKIN_SHADE);
  if (looks >= 2) P(6, 5, 1, 1, SKIN_SHADE);
  P(4, 0, 6, 1, HAIR);
  P(4, 1, 2, 3, HAIR);
  P(6, 1, 4, 1, HAIR);
  P(5, 4, 1, 1, HAIR);
  P(6, 3, 1, 1, SKIN_SHADE);
  P(8, 2, 2, 1, HAIR);
  P(8, 3, 1, 1, doing === "sleep" ? SKIN_SHADE : "#1b1b2a");
  P(8, 5, looks >= 1 ? 2 : 1, 1, LIPS);
  if (looks >= 1) P(6, 0, 2, 1, HAIR_HI);
  if (looks >= 2) {
    P(6, -1, 4, 1, HAIR);
    P(10, 0, 1, 1, HAIR);
  }
  if (looks >= 3) P(7, -1, 2, 1, HAIR_HI);

  if (reading > 0) {
    const frame = TIER_COLORS[reading]!;
    P(6, 3, 2, 1, frame);
    P(9, 3, 1, 1, frame);
    if (reading >= 5 && Math.floor(t / 1200) % 4 === 0) P(9, 2, 1, 1, "#ffffff");
  }

  if (chinese > 0) {
    const flutter = b.moving ? Math.floor(t / 150) % 2 : 0;
    P(5, 6, 5, 1, "#c0392b");
    P(4, 7, 1, 3, "#a02d22");
    P(4 - flutter, 10, 1, 1, TIER_COLORS[chinese]!);
  }

  const handCol = shR + armW;
  const hx = flip ? x0 + HERO_W - handCol - 1 : x0 + handCol;
  const hy = y0 + 11;
  const head = TIER_COLORS[building] ?? "#9a7b55";
  if (doing === "build") {
    const down = Math.floor(t / 220) % 2 === 1;
    if (down) {
      rect(ctx, Math.min(hx, hx + dir * 3), hy - 1, 4, 1, "#6b4226");
      rect(ctx, hx + dir * 4, hy - 3, 1, 4, head);
      if (Math.floor(t / 110) % 2) {
        rect(ctx, hx + dir * 6, hy - 3 + Math.floor(hash(Math.floor(t / 220)) * 4), 1, 1, "#ffd54a");
        rect(ctx, hx + dir * 5, hy - 5, 1, 1, "#fff2a8");
      }
    } else {
      rect(ctx, hx, hy - 9, 1, 9, "#6b4226");
      rect(ctx, hx - 1, hy - 10, 3, 1, head);
      rect(ctx, hx - dir * 2, hy - 9, 1, 1, head);
      rect(ctx, hx + dir * 2, hy - 9, 1, 1, head);
    }
  } else if (building > 0 && doing !== "sleep" && !punching) {
    const tx = hx + dir;
    rect(ctx, tx, hy - 3, 1, 5, "#6b4226");
    rect(ctx, tx - 1, hy - 4, 3, 1, head);
    rect(ctx, tx - dir * 2, hy - 3, 1, 1, head);
    rect(ctx, tx + dir * 2, hy - 3, 1, 1, head);
  }

  if (doing === "read") {
    P(shR - 1, 9, 3, 2, "#f4ecd8");
    P(shR - 1, 11, 3, 1, "#2e86de");
    if (Math.floor(t / 2000) % 2 && Math.floor(t / 150) % 2) P(shR, 8, 1, 1, "#ffffff");
  }
  if (doing === "chinese") {
    P(shR - 2, 9, 5, 2, "#f4ecd8");
    P(shR - 2, 9, 1, 2, "#c0392b");
    P(shR + 2, 9, 1, 2, "#c0392b");
    const glyph = GLYPHS[Math.floor(t / 1500) % GLYPHS.length];
    const bx = x0 + (flip ? -10 : 12);
    rect(ctx, bx, y0 - 13, 12, 11, "#f4ecd8");
    rect(ctx, bx + (flip ? 9 : 1), y0 - 2, 2, 2, "#f4ecd8");
    ctx.fillStyle = "#c0392b";
    ctx.font = "9px sans-serif";
    ctx.textBaseline = "top";
    ctx.fillText(glyph, bx + 1.5, y0 - 12);
  }
  if (doing === "send") {
    P(5, -7, 5, 4, "#f4ecd8");
    P(7, -6, 1, 1, "#c0392b");
  }
  if (doing === "jog" && b.moving) {
    for (let i = 0; i < 3; i++) {
      const age = ((t / 300 + i / 3) % 1 + 1) % 1;
      rect(ctx, x0 + 7 - dir * (6 + age * 8), GROUND - 2 - age * 3, 1, 1, "#d8c8a8");
    }
  }
  if (doing === "sleep") {
    for (let i = 0; i < 3; i++) {
      const age = ((t / 2400 + i / 3) % 1 + 1) % 1;
      const zx = x0 + 6 + age * 8 + Math.sin(age * 6) * 2;
      const zy = y0 - 3 - age * 14;
      rect(ctx, zx, zy, 3, 1, "#f4ecd8");
      rect(ctx, zx + 1, zy + 1, 1, 1, "#f4ecd8");
      rect(ctx, zx, zy + 2, 3, 1, "#f4ecd8");
    }
  }

  const best = Math.max(reading, chinese, jobs, building, cardio, strength);
  if (best >= 5) {
    for (let i = 0; i < best - 4; i++) {
      if (Math.floor(t / 250 + i) % 4 !== 0) continue;
      const seed = Math.floor(t / 1000) + i * 13;
      rect(ctx, x0 + Math.floor(hash(seed) * HERO_W), y0 + Math.floor(hash(seed + 1) * HERO_H), 1, 1, TIER_COLORS[best] ?? LEGEND_GLOW);
    }
  }
  return { x: x0 + 7, y: y0 + 8 };
}

function auraColor(tier: number, t: number, i: number): string {
  if (tier === 7 || tier === 8) return `hsl(${(t / 8 + i * 25) % 360} 100% ${tier === 8 ? 80 : 72}%)`;
  return AURAS[tier].color;
}

/** Celestial and Ascended auras grow pixel wings; drawn behind the hero. */
function drawWings(ctx: CanvasRenderingContext2D, tier: number, cx: number, cy: number, t: number) {
  if (tier < 8) return;
  const flap = Math.round(Math.sin(t / 260) * 1.5);
  const span = tier === 9 ? 11 : 8;
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < span; i++) {
      const h = Math.max(1, 6 - Math.floor(i / 2));
      const wx = cx + side * (3 + i);
      const wy = cy - 6 + Math.floor(i / 3) - (i > span / 2 ? flap : 0);
      ctx.globalAlpha = 0.85 - i * 0.04;
      ctx.fillStyle = i % 3 === 0 ? "#ffffff" : auraColor(tier, t, i);
      ctx.fillRect(Math.round(wx), Math.round(wy), 1, h);
    }
  }
  ctx.globalAlpha = 1;
}

function drawAura(ctx: CanvasRenderingContext2D, tier: number, cx: number, cy: number, t: number) {
  if (tier <= 0) return;
  const color = (i: number) => auraColor(tier, t, i);
  const size = Math.min(tier, 6);
  const pulse = Math.sin(t / 450);
  const rx = 7 + size + pulse;
  const ry = 10 + size + pulse;
  const n = 36 + size * 8;
  ctx.globalAlpha = Math.min(0.9, 0.35 + tier * 0.1);
  for (let i = 0; i < n; i++) {
    if ((i + Math.floor(t / 110)) % 3 === 0) continue;
    const a = (i / n) * Math.PI * 2;
    ctx.fillStyle = color(i);
    ctx.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), 1, 1);
  }
  for (let p = 0; p < tier * 3; p++) {
    if (tier === 9 && p === 0) continue;
    const life = ((t / (1400 + hash(p) * 900) + hash(p + 7)) % 1 + 1) % 1;
    ctx.globalAlpha = 1 - life;
    ctx.fillStyle = color(p * 3);
    const size = tier >= 4 && p % 3 === 0 ? 2 : 1;
    ctx.fillRect(Math.round(cx + (hash(p + 3) - 0.5) * 18 + Math.sin(t / 300 + p) * 1.5), Math.round(cy + 8 - life * 30), size, size);
  }
  if (tier >= 4) {
    ctx.globalAlpha = 0.35 + 0.15 * pulse;
    ctx.fillStyle = color(0);
    ctx.fillRect(Math.round(cx - 9), GROUND, 19, 1);
    ctx.fillRect(Math.round(cx - 6), GROUND + 1, 13, 1);
  }
  if (tier === 9) {
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = "#fff3c4";
    ctx.fillRect(Math.round(cx - 3), Math.round(cy - 13), 7, 1);
    ctx.fillRect(Math.round(cx - 4), Math.round(cy - 12), 1, 1);
    ctx.fillRect(Math.round(cx + 4), Math.round(cy - 12), 1, 1);
    ctx.globalAlpha = 0.12 + 0.05 * pulse;
    ctx.fillRect(Math.round(cx - 4), 0, 9, Math.round(cy - 13));
  }
  ctx.globalAlpha = 1;
}

function drawCompanions(ctx: CanvasRenderingContext2D, bestStreak: number, b: Brain, t: number) {
  const hx = b.x + 6;
  if (bestStreak >= 30) {
    const a = t / 700;
    const fx = hx + Math.cos(a) * 11;
    const fy = GROUND - 22 + Math.sin(a * 1.3) * 5;
    ctx.fillStyle = "rgba(255, 150, 230, 0.35)";
    ctx.fillRect(Math.round(fx) - 1, Math.round(fy) - 1, 3, 3);
    rect(ctx, fx, fy, 1, 1, "#ffe0f6");
  }
  if (bestStreak >= 100) {
    const dx = hx + (b.facingRight ? -22 : 14);
    const dy = GROUND - 34 + Math.sin(t / 400) * 3;
    drawSprite(ctx, Math.floor(t / 220) % 2 ? DRAGON_A : DRAGON_B, dx, dy, !b.facingRight);
  }
}

function drawFlowers(ctx: CanvasRenderingContext2D, count: number) {
  for (let i = 0; i < count; i++) {
    const x = 2 + Math.floor(hash(i * 3 + 11) * 234);
    const c = FLOWER_COLORS[Math.floor(hash(i + 17) * FLOWER_COLORS.length)];
    const tall = i % 3 === 0;
    rect(ctx, x, GROUND - (tall ? 3 : 2), 1, tall ? 3 : 2, "#3f8a3f");
    rect(ctx, x, GROUND - (tall ? 4 : 3), 1, 1, c);
    if (tall) {
      rect(ctx, x - 1, GROUND - 4, 1, 1, c);
      rect(ctx, x + 1, GROUND - 4, 1, 1, c);
      rect(ctx, x, GROUND - 5, 1, 1, c);
      rect(ctx, x, GROUND - 4, 1, 1, "#ffd54a");
    }
  }
}

function drawTree(ctx: CanvasRenderingContext2D, totalLevel: number) {
  const stage = totalLevel < 12 ? 0 : totalLevel < 24 ? 1 : totalLevel < 45 ? 2 : totalLevel < 100 ? 3 : 4;
  const bx = 230;
  const trunk = [4, 12, 20, 28, 34][stage];
  const r = [2, 5, 8, 11, 13][stage];
  rect(ctx, bx, GROUND - trunk, stage > 1 ? 3 : 2, trunk, "#6b4226");
  const cy = GROUND - trunk - r + 3;
  disc(ctx, bx + 1, cy, r, stage === 4 ? "#2f8a6a" : "#2f7d32");
  if (r > 3) disc(ctx, bx, cy - 1, r - 3, stage === 4 ? "#4fc79a" : "#3f9a3f");
  if (stage >= 3) {
    for (let i = 0; i < (stage === 4 ? 9 : 6); i++) {
      const fx = bx + 1 + Math.round((hash(i + 60) - 0.5) * (r + 5));
      const fy = cy + Math.round((hash(i + 70) - 0.5) * (r + 3));
      rect(ctx, fx, fy, 2, 2, stage === 4 ? "#ffd54a" : "#e0322c");
    }
  }
}

function drawBunny(ctx: CanvasRenderingContext2D, b: Brain, t: number) {
  const hopping = Math.abs(b.bunnyX - (b.x + (b.facingRight ? -10 : 14))) > 3;
  const hop = hopping ? Math.round(-Math.abs(Math.sin(t / 110)) * 3) : 0;
  drawSprite(ctx, BUNNY, b.bunnyX, GROUND - BUNNY.rows.length + hop, b.bunnyRight);
}

function drawButterflies(ctx: CanvasRenderingContext2D, t: number) {
  for (let i = 0; i < 3; i++) {
    const dir = i % 2 ? 1 : -1;
    const x = (((hash(i + 200) * W + dir * t * 0.012) % W) + W) % W;
    const y = 68 + i * 9 + Math.sin(t / 650 + i * 2) * 8;
    const frame = Math.floor(t / 140 + i) % 2 ? BUTTERFLY_A : BUTTERFLY_B;
    drawSprite(ctx, frame, x, y, false, { X: FLOWER_COLORS[(i * 2) % FLOWER_COLORS.length] });
  }
}

function drawFireflies(ctx: CanvasRenderingContext2D, t: number) {
  for (let i = 0; i < 10; i++) {
    if (Math.sin(t / 420 + i * 1.7) < 0.1) continue;
    const x = Math.round(hash(i + 300) * W + Math.sin(t / 1500 + i) * 8);
    const y = Math.round(58 + hash(i + 305) * 46 + Math.cos(t / 1100 + i) * 5);
    ctx.fillStyle = "rgba(216, 255, 106, 0.25)";
    ctx.fillRect(x - 1, y - 1, 3, 3);
    rect(ctx, x, y, 1, 1, "#e8ff8a");
  }
}

function drawBirds(ctx: CanvasRenderingContext2D, t: number) {
  const cycle = t % 22000;
  if (cycle > 7000) return;
  const s = cycle / 7000;
  const flap = Math.floor(t / 200) % 2;
  [[0, 0], [6, 3], [12, -2]].forEach(([ox, oy]) => {
    const x = W + 10 - s * (W + 40) + ox;
    const y = 20 + oy + Math.sin(s * 6) * 2;
    rect(ctx, x, y + flap, 1, 1, "#2a2a3a");
    rect(ctx, x + 1, y + 1, 1, 1, "#2a2a3a");
    rect(ctx, x + 2, y + flap, 1, 1, "#2a2a3a");
  });
}

function drawShootingStar(ctx: CanvasRenderingContext2D, t: number) {
  const cycle = Math.floor(t / 13000);
  const s = (t % 13000) / 900;
  if (s > 1) return;
  const sx = 30 + hash(cycle) * 120 + s * 50;
  const sy = 6 + hash(cycle + 1) * 20 + s * 18;
  for (let i = 0; i < 7; i++) {
    ctx.globalAlpha = 1 - i / 7;
    rect(ctx, sx - i * 2, sy - i * 0.7, 1, 1, "#ffffff");
  }
  ctx.globalAlpha = 1;
}

function drawChest(ctx: CanvasRenderingContext2D, openAt: number | null, t: number) {
  const y = GROUND - 7;
  const s = openAt === null ? Infinity : (t - openAt) / 1000;
  const open = s < 4;
  const shake = open && s < 0.6 ? Math.round(Math.sin(s * 40)) : 0;
  drawSprite(ctx, CHEST_BODY, CHEST_X + shake, y + 3);
  if (open && s >= 0.6) {
    rect(ctx, CHEST_X + 1, y + 1, 10, 2, "#fff2a8");
    drawSprite(ctx, CHEST_LID, CHEST_X, y - 3);
    for (let i = 0; i < 10; i++) {
      const u = s - 0.6;
      const vx = (hash(i + 40) - 0.5) * 40;
      const vy = 40 + hash(i + 80) * 30;
      const cx = CHEST_X + 6 + vx * u;
      const cy = y - vy * u + 45 * u * u;
      if (cy < GROUND) rect(ctx, cx, cy, 2, 2, i % 3 === 0 ? "#fff2a8" : "#ffd54a");
    }
  } else {
    drawSprite(ctx, CHEST_LID, CHEST_X + shake, y);
  }
}

function drawSlime(ctx: CanvasRenderingContext2D, t: number) {
  const x = Math.round(166 + tri(t / 7000) * 26);
  const p = (t % 900) / 900;
  const hop = Math.round(-Math.abs(Math.sin(p * Math.PI)) * 9);
  rect(ctx, x + 1, GROUND - 1, 8, 1, "rgba(0,0,0,0.35)");
  drawSprite(ctx, SLIME, x, GROUND - SLIME.rows.length + hop);
}

function drawPigeons(ctx: CanvasRenderingContext2D, starts: number[], t: number) {
  for (const start of starts) {
    const s = (t - start) / 1000;
    if (s < 0 || s > 5) continue;
    const x = LOFT_X + 6 - s * 55;
    const y = 58 - s * 9 - Math.sin(s * 4) * 3;
    const frame = Math.floor(t / 140) % 2 ? PIGEON_A : PIGEON_B;
    drawSprite(ctx, frame, x, y, true);
    rect(ctx, x + 2, y + 5, 3, 2, "#f4ecd8");
  }
}

function drawLevelUp(ctx: CanvasRenderingContext2D, at: number | null, hero: { x: number; y: number }, t: number) {
  if (at === null) return;
  const s = (t - at) / 1000;
  if (s < 0 || s > 2.5) return;
  const r = 4 + s * 14;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + s * 2;
    if (Math.floor(t / 90 + i) % 3 === 0) continue;
    rect(ctx, hero.x + Math.cos(a) * r, hero.y + Math.sin(a) * r * 0.8, 1, 1, i % 2 ? "#ffd54a" : "#ffffff");
  }
}

function drawLights(ctx: CanvasRenderingContext2D, scene: Scene, t: number) {
  const flicker = Math.sin(t / 180) > 0.9 ? 0.18 : 0.28;
  ctx.fillStyle = `rgba(255, 200, 110, ${flicker})`;
  if (scene.houseBlocks > 3 * WALL_COLS + 6) {
    const wx = HOUSE_X + 5 * BLOCK;
    const wy = GROUND - 4 * BLOCK;
    rect(ctx, wx + 1, wy + 1, 4, 4, "#ffd98a");
    rect(ctx, wx + BLOCK + 1, wy + 1, 4, 4, "#ffd98a");
    ctx.fillStyle = `rgba(255, 200, 110, ${flicker})`;
    ctx.fillRect(wx - 3, wy - 3, BLOCK * 2 + 6, BLOCK + 6);
  }
  lanternPoints(scene.lanterns).forEach(([x, y]) => {
    ctx.fillStyle = `rgba(255, 120, 80, ${flicker})`;
    ctx.fillRect(Math.round(x) - 4, Math.round(y) - 2, 9, 11);
  });
}

export default function World({ view, triggers }: { view: ViewState; triggers: WorldTriggers }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<Scene>(sceneFrom(view));
  const anim = useRef({
    pigeons: [] as number[],
    chestAt: null as number | null,
    levelUpAt: null as number | null,
    dummyAt: null as number | null,
    forced: null as Activity | null,
    brain: newBrain(),
  });
  const seen = useRef<WorldTriggers>({ ...triggers });

  useEffect(() => {
    sceneRef.current = sceneFrom(view);
  }, [view]);

  useEffect(() => {
    const now = performance.now();
    const a = anim.current;
    const prev = seen.current;
    const newPigeons = Math.min(5, triggers.pigeon - prev.pigeon);
    for (let i = 0; i < newPigeons; i++) a.pigeons.push(now + i * 450);
    a.pigeons = a.pigeons.filter((s) => now - s < 6000);
    if (triggers.chest > prev.chest) a.chestAt = now;
    if (triggers.levelUp > prev.levelUp) a.levelUpAt = now;
    if (triggers.strength > prev.strength) a.dummyAt = now;
    if (triggers.focus > prev.focus && triggers.focusSkill) a.forced = SKILL_ACTIVITY[triggers.focusSkill];
    seen.current = { ...triggers };
  }, [triggers]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const fg = document.createElement("canvas");
    fg.width = W;
    fg.height = H;
    const fctx = fg.getContext("2d")!;
    let raf = 0;
    let lastT = performance.now();

    const frame = (t: number) => {
      const scene = sceneRef.current;
      const a = anim.current;
      const dt = Math.min(100, t - lastT);
      lastT = t;
      if (a.forced) {
        startActivity(a.brain, scene, t, a.forced);
        a.forced = null;
      }
      updateBrain(a.brain, scene, t, dt, a);

      ctx.clearRect(0, 0, W, H);
      drawSky(ctx, scene.mood, t);
      if (scene.mood === "night") drawShootingStar(ctx, t);
      if (scene.mood !== "night") drawBirds(ctx, t);
      drawHills(ctx, scene.mood);

      fctx.globalCompositeOperation = "source-over";
      fctx.clearRect(0, 0, W, H);
      drawGround(fctx);
      drawTree(fctx, scene.totalLevel);
      drawFlowers(fctx, Math.min(60, Math.max(0, Math.floor((scene.totalLevel - 6) / 2))));
      drawHouse(fctx, scene.houseBlocks, scene.shipped, scene.houseMaterial, t);
      drawShelf(fctx, scene.books);
      drawLoft(fctx, scene.perched, t);
      drawLanterns(fctx, scene.lanterns, scene.goldLanterns, t);
      drawChest(fctx, a.chestAt, t);
      if (scene.dummy) drawDummy(fctx, a.dummyAt, t);
      if (scene.mood === "night") drawSlime(fctx, t);
      if (scene.pet) drawBunny(fctx, a.brain, t);
      drawWings(fctx, scene.auraTier, Math.round(a.brain.x) + 7, GROUND - 9, t);
      const hero = drawHero(fctx, scene, a.brain, t);
      if (scene.mood !== "day") {
        fctx.globalCompositeOperation = "source-atop";
        fctx.fillStyle = scene.mood === "night" ? "rgba(8, 12, 40, 0.5)" : "rgba(60, 20, 70, 0.22)";
        fctx.fillRect(0, 0, W, H);
        fctx.globalCompositeOperation = "source-over";
      }
      ctx.drawImage(fg, 0, 0);

      if (scene.mood !== "day") drawLights(ctx, scene, t);
      if (scene.mood === "day") drawButterflies(ctx, t);
      else drawFireflies(ctx, t);
      drawAura(ctx, scene.auraTier, hero.x, hero.y + 1, t);
      drawCompanions(ctx, scene.bestStreak, a.brain, t);
      drawPigeons(ctx, a.pigeons, t);
      drawLevelUp(ctx, a.levelUpAt, hero, t);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      className="pixelated block h-auto w-full"
      aria-label="Pixel world showing your progress"
      role="img"
    />
  );
}
