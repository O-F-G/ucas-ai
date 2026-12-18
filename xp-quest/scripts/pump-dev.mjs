// Dev-only: floods the local in-memory store with boss drops to preview high levels.
// Usage: node scripts/pump-dev.mjs [targetXpPerSkill] [baseUrl]
const target = Number(process.argv[2] ?? 7000);
const base = process.argv[3] ?? "http://localhost:3210";
const headers = { Authorization: "Bearer dev-bot", "Content-Type": "application/json" };

const drops = [
  { skill: "reading", action: "book_finished", amount: 3, note: "Preview book" },
  { skill: "chinese", action: "hsk_mock", amount: 2 },
  { skill: "jobs", action: "offer", amount: 1 },
  { skill: "building", action: "shipped", amount: 3, proof: "https://example.com" },
  { skill: "cardio", action: "race", amount: 1 },
  { skill: "strength", action: "pr", amount: 3 },
];

for (const drop of drops) {
  let xp = 0;
  while (xp < target) {
    const res = await fetch(`${base}/api/events`, { method: "POST", headers, body: JSON.stringify(drop) });
    const body = await res.json();
    if (!res.ok) throw new Error(JSON.stringify(body));
    xp = body.xp[drop.skill];
  }
  console.log(drop.skill, xp);
}
