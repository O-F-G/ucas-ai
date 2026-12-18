export type Sprite = { rows: string[]; palette: Record<string, string> };

export const W = 240;
export const H = 135;
export const GROUND = 108;

/** Tier colours for gear: 0 none, then leather, copper, silver, gold, hellstone, mythril, hallowed, luminite. */
export const TIER_COLORS = [null, "#8b5a2b", "#d9772b", "#c8d0d8", "#ffd54a", "#ff5a1f", "#3fd0b0", "#fff3c4", "#7ff3ff"] as const;
export const LEGEND_GLOW = "#7ff3ff";

export const PIGEON_A: Sprite = {
  rows: ["W...W..", ".W.W...", "..GGGGb", ".GGGG..", "..y...."],
  palette: { W: "#dfe6ee", G: "#9aa3ad", b: "#ff9f3a", y: "#fff7d6" },
};

export const PIGEON_B: Sprite = {
  rows: [".......", "..GGGGb", "WWGGG..", "W.y....", "......."],
  palette: PIGEON_A.palette,
};

export const PIGEON_PERCH: Sprite = {
  rows: ["..GGb", ".GGG.", "GGGG.", ".y.y."],
  palette: { G: "#9aa3ad", b: "#ff9f3a", y: "#ff9f3a" },
};

export const SLIME: Sprite = {
  rows: [
    "...GGGG...",
    "..GgGGGG..",
    ".GgGGGGGG.",
    ".GGkGGkGG.",
    "GGGGGGGGGG",
    "GGGGGGGGGG",
    ".GGGGGGGG.",
  ],
  palette: { G: "#4fcf5a", g: "#b8ffbf", k: "#10301a" },
};

export const CHEST: Sprite = {
  rows: [
    ".DDDDDDDDDD.",
    "DwwwwwwwwwwD",
    "DDDDDggDDDDD",
    "DwwwwgywwwwD",
    "DwwwwwwwwwwD",
    "DwwwwwwwwwwD",
    "DDDDDDDDDDDD",
  ],
  palette: { D: "#4a2a14", w: "#a0663a", g: "#ffd54a", y: "#fff2a8" },
};

export const CHEST_BODY: Sprite = { rows: CHEST.rows.slice(3), palette: CHEST.palette };
export const CHEST_LID: Sprite = { rows: CHEST.rows.slice(0, 3), palette: CHEST.palette };

export const LANTERN: Sprite = {
  rows: [".g.", "RRR", "RYR", "RRR", ".g."],
  palette: { g: "#ffd54a", R: "#e0322c", Y: "#ffb347" },
};

export const DUMMY: Sprite = {
  rows: [
    "..SSSS..",
    ".SSSSSS.",
    ".SkSSkS.",
    "..SSSS..",
    "...PP...",
    "SSSSSSSS",
    "SSRRRRSS",
    ".SRWWRS.",
    ".SRRRRS.",
    ".SSSSSS.",
    "...PP...",
    "...PP...",
    "...PP...",
    "..PPPP..",
  ],
  palette: { S: "#d9b56a", k: "#5a3a1a", P: "#6b4226", R: "#c0392b", W: "#f4ecd8" },
};

export const BUNNY: Sprite = {
  rows: ["W.W....", "W.W....", "WWWW...", "WkWWWW.", ".WWWWWW", ".W...W."],
  palette: { W: "#f4ecd8", k: "#1b1b2a" },
};

export const DRAGON_A: Sprite = {
  rows: ["..WW.....", ".WWWW..RR", "RRRRRRRkR", ".RRRRRRR.", "..R..R...", "........."],
  palette: { R: "#d8322c", W: "#ff9a7a", k: "#1b1b2a" },
};
export const DRAGON_B: Sprite = {
  rows: [".........", "......RR.", "RRRRRRRkR", ".RRRRRRR.", ".WWWWR...", "..WW....."],
  palette: DRAGON_A.palette,
};

export const BUTTERFLY_A: Sprite = { rows: ["X.X", ".b.", "X.X"], palette: { X: "#ffffff", b: "#2a2a3a" } };
export const BUTTERFLY_B: Sprite = { rows: ["...", "XbX", "..."], palette: BUTTERFLY_A.palette };

export const FLOWER_COLORS = ["#ff5a5a", "#ffd54a", "#ff7ab6", "#b07cff", "#4ab3ff", "#ffffff"];
export const GLYPHS = ["中", "你", "好", "学", "书", "龙"];

export const ICONS: Record<"reading" | "chinese" | "jobs" | "building" | "cardio" | "strength" | "flame" | "star" | "chest", Sprite> = {
  reading: {
    rows: ["........", ".BBB.bbb", "BwwwBwwwb", "BwwwBwwwb", "BwwwBwwwb", "BwwwBwwwb", ".BBBBbbb.", "........"],
    palette: { B: "#2e86de", b: "#1b5fa8", w: "#f4ecd8" },
  },
  chinese: {
    rows: ["...g....", "..RRR...", ".RRYRR..", ".RYYYR..", ".RRYRR..", "..RRR...", "...g....", "...g...."],
    palette: { g: "#ffd54a", R: "#e0322c", Y: "#ffb347" },
  },
  jobs: {
    rows: ["........", "WWWWWWWW", "WrWWWWrW", "WWrWWrWW", "WWWrrWWW", "WWWWWWWW", "WWWWWWWW", "........"],
    palette: { W: "#f4ecd8", r: "#c0392b" },
  },
  building: {
    rows: ["..SSSS..", ".S....S.", "S..w...S", "...w....", "...w....", "...w....", "...w....", "........"],
    palette: { S: "#c8d0d8", w: "#8b5a2b" },
  },
  cardio: {
    rows: [".PP.PP..", "PPPPPPP.", "PWPPPPP.", "PPPPPPP.", ".PPPPP..", "..PPP...", "...P....", "........"],
    palette: { P: "#ff7ab6", W: "#ffd6ea" },
  },
  strength: {
    rows: ["........", "VV....VV", "VV....VV", "VVGGGGVV", "VV....VV", "VV....VV", "........", "........"],
    palette: { V: "#b07cff", G: "#c8d0d8" },
  },
  flame: {
    rows: ["...r....", "..rr....", "..ror...", ".roor.r.", ".rooyrr.", "rooyyor.", "royyyor.", ".rryyr.."],
    palette: { r: "#e0322c", o: "#ff8a3d", y: "#ffd54a" },
  },
  star: {
    rows: ["...y....", "...y....", "yyyyyyy.", ".yyyyy..", "..yyy...", ".yy.yy..", "y.....y.", "........"],
    palette: { y: "#ffd54a" },
  },
  chest: {
    rows: [".DDDDDD.", "DwwwwwwD", "DDDggDDD", "DwwgywwD", "DwwwwwwD", "DDDDDDDD", "........", "........"],
    palette: { D: "#4a2a14", w: "#a0663a", g: "#ffd54a", y: "#fff2a8" },
  },
};

export const BOOK_COLORS = ["#c0392b", "#2e86de", "#27ae60", "#8e44ad", "#e67e22", "#16a085", "#d4ac0d", "#7f8c8d"];

export function drawSprite(ctx: CanvasRenderingContext2D, s: Sprite, x: number, y: number, flip = false, override?: Record<string, string>) {
  for (let r = 0; r < s.rows.length; r++) {
    const row = s.rows[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === ".") continue;
      const color = override?.[ch] ?? s.palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x + (flip ? row.length - 1 - c : c)), Math.round(y + r), 1, 1);
    }
  }
}

/** Deterministic pseudo-random in [0,1) for stable star fields and dirt speckles. */
export function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
