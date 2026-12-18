# UCAS AI

Code for a bilingual Oxford and Cambridge admissions coach, plus three smaller projects from the same workspace.

Graduate-scheme notes, personal documents, and local keys are not in this repository.

## Projects

- **[oxbridge-coach](./oxbridge-coach)** — Next.js app with a roadmap to the 15 October UCAS deadline, a statement planner that critiques and does not rewrite, and an AI coach. With no API keys it runs in demo mode.
- **[xp-quest](./xp-quest)** — a small pixel-style habit log. Access keys stay in environment variables.
- **[hanzi-widget](./hanzi-widget)** — an Anki add-on and a Scriptable widget for reviewing Chinese characters.
- **[personal-site](./personal-site)** — a single-page personal site.

Each app that needs configuration has an `.env.example`. Copy it to `.env.local` and fill in keys locally. Those files are gitignored.

## Run Oxbridge Coach

```bash
cd oxbridge-coach
npm install
npm run dev
```

Open http://localhost:3000.
