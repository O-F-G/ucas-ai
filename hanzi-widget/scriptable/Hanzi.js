// Hanzi lock screen widget for Scriptable (iOS).
// Shows one character from your Anki pool, weighted towards cards you're
// learning or struggling with. Data comes from the "Hanzi Lock Screen" Anki add-on.

const DATA_URL = "PASTE_WIDGET_URL_FROM_ANKI_HERE";
const SLOT_MINUTES = 60; // how long each character stays before rotating

const fm = FileManager.local();
const cachePath = fm.joinPath(fm.documentsDirectory(), "hanzi-widget-cache.json");

async function loadData() {
  try {
    const req = new Request(DATA_URL);
    req.timeoutInterval = 10;
    const data = await req.loadJSON();
    if (data && Array.isArray(data.items) && data.items.length) {
      fm.writeString(cachePath, JSON.stringify(data));
      return data;
    }
  } catch (e) {
    console.log(`Fetch failed, using cache: ${e}`);
  }
  return fm.fileExists(cachePath) ? JSON.parse(fm.readString(cachePath)) : null;
}

function seededRandom(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Same slot -> same character, so every widget on screen agrees until the next rotation.
function pick(items, slot) {
  const rand = seededRandom(slot);
  const total = items.reduce((sum, it) => sum + (it.w || 1), 0);
  let r = rand() * total;
  for (const it of items) {
    r -= it.w || 1;
    if (r <= 0) return it;
  }
  return items[items.length - 1];
}

function hanziSize(h, sizes) {
  const n = [...h].length;
  return n <= 1 ? sizes[0] : n === 2 ? sizes[1] : sizes[2];
}

const STATUS_LABEL = {
  struggling: "Struggling",
  learning: "Learning",
  due: "Due today",
  young: "Reviewing",
  mature: "Mature",
  new: "New",
};

function rectangular(w, item) {
  const row = w.addStack();
  row.centerAlignContent();
  const h = row.addText(item.h);
  h.font = Font.semiboldSystemFont(hanziSize(item.h, [40, 30, 22]));
  h.minimumScaleFactor = 0.5;
  h.lineLimit = 1;
  row.addSpacer(8);
  const col = row.addStack();
  col.layoutVertically();
  if (item.p) {
    const p = col.addText(item.p);
    p.font = Font.semiboldSystemFont(14);
    p.lineLimit = 1;
    p.minimumScaleFactor = 0.7;
  }
  if (item.m) {
    const m = col.addText(item.m);
    m.font = Font.systemFont(12);
    m.textOpacity = 0.75;
    m.lineLimit = 2;
    m.minimumScaleFactor = 0.8;
  }
  row.addSpacer();
}

function circular(w, item) {
  w.addAccessoryWidgetBackground = true;
  const h = w.addText(item.h);
  h.font = Font.semiboldSystemFont(hanziSize(item.h, [30, 20, 14]));
  h.centerAlignText();
  h.minimumScaleFactor = 0.5;
  h.lineLimit = 1;
  if (item.p && [...item.h].length <= 2) {
    const p = w.addText(item.p);
    p.font = Font.mediumSystemFont(9);
    p.centerAlignText();
    p.lineLimit = 1;
    p.minimumScaleFactor = 0.6;
  }
}

function inline(w, item) {
  const parts = [item.h, item.p, item.m && `· ${item.m}`].filter(Boolean);
  w.addText(parts.join(" "));
}

function homeScreen(w, item) {
  const bg = new LinearGradient();
  bg.colors = [
    Color.dynamic(new Color("#f5f5f7"), new Color("#1c1c1e")),
    Color.dynamic(new Color("#e8eefb"), new Color("#0f1a2e")),
  ];
  bg.locations = [0, 1];
  w.backgroundGradient = bg;
  w.setPadding(16, 16, 16, 16);
  const text = Color.dynamic(new Color("#1d1d1f"), new Color("#f5f5f7"));
  const grey = Color.dynamic(new Color("#6e6e73"), new Color("#98989d"));

  const label = w.addText(STATUS_LABEL[item.s] || "Chinese");
  label.font = Font.mediumSystemFont(11);
  label.textColor = item.s === "struggling" ? new Color("#0071e3") : grey;
  w.addSpacer();
  const h = w.addText(item.h);
  h.font = Font.semiboldSystemFont(hanziSize(item.h, [56, 44, 30]));
  h.textColor = text;
  h.minimumScaleFactor = 0.5;
  h.lineLimit = 1;
  if (item.p) {
    const p = w.addText(item.p);
    p.font = Font.semiboldSystemFont(15);
    p.textColor = text;
    p.lineLimit = 1;
  }
  if (item.m) {
    const m = w.addText(item.m);
    m.font = Font.systemFont(12);
    m.textColor = grey;
    m.lineLimit = 2;
  }
}

function message(w, text) {
  const t = w.addText(text);
  t.font = Font.systemFont(12);
}

const data = await loadData();
const slot = Math.floor(Date.now() / (SLOT_MINUTES * 60000));
const item = data && data.items.length ? pick(data.items, slot) : null;
const family = config.widgetFamily;

const widget = new ListWidget();
if (!item) {
  message(widget, DATA_URL.startsWith("http") ? "Open Anki on your PC and sync" : "Paste your widget URL into the script");
} else {
  widget.url = `https://www.mdbg.net/chinese/dictionary?wdqb=${encodeURIComponent(item.h)}`;
  if (family === "accessoryRectangular") rectangular(widget, item);
  else if (family === "accessoryCircular") circular(widget, item);
  else if (family === "accessoryInline") inline(widget, item);
  else homeScreen(widget, item);
}
widget.refreshAfterDate = new Date((slot + 1) * SLOT_MINUTES * 60000);

if (config.runsInWidget) {
  Script.setWidget(widget);
} else {
  await widget.presentAccessoryRectangular();
}
Script.complete();
