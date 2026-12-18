# Oxbridge Coach · 牛剑申请教练

A bilingual (English / 中文) web app that helps Chinese students apply to Oxford and Cambridge.

- **`/`**: public landing page (features, pricing, FAQ, enquiry form), plus `/privacy` and `/terms`.
- **`/app`**: the product: profile, roadmap to the 15 October UCAS deadline, personal statement planner with critique-only AI feedback, and an AI coach.

No accounts and no database: student data lives in the browser (localStorage). AI keys stay on the server.

## Run locally

```bash
npm install
cp .env.example .env.local   # optional: add an AI key
npm run dev                  # http://localhost:3000
```

With no keys the app runs in **demo mode**: feedback and coaching come from built-in rules, so everything works.

## Launch checklist

1. **Brand and legal**: set `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_COMPANY_NAME` and `NEXT_PUBLIC_JURISDICTION` in `.env.local`. Pricing copy lives in `src/config/site.ts`.
2. **AI**: add at least one of `DASHSCOPE_API_KEY` (Qwen), `DEEPSEEK_API_KEY` or `ANTHROPIC_API_KEY`. For users in mainland China, prefer Qwen or DeepSeek.
3. **Enquiries**: optionally set `LEADS_WEBHOOK_URL` (Slack, Discord, Feishu/Lark or any JSON webhook). Enquiries are always appended to `data/leads.jsonl` when the disk is writable.
4. **Costs**: `AI_DAILY_LIMIT` caps paid AI calls per day (default 2000); beyond it, replies fall back to demo mode. Per-IP limits are `RATE_LIMIT_CHAT` and `RATE_LIMIT_FEEDBACK`.
5. **Legal review**: `/privacy` and `/terms` describe how the app actually handles data, but have them checked by a lawyer before launch.
6. **Facts**: admissions tests, dates and typical offers are in `src/lib/subjects.ts` and `src/lib/timeline.ts`. Check them each cycle.

## Deploy

**Docker (any server, including Alibaba Cloud / Tencent Cloud in China)**

```bash
docker build -t oxbridge-coach \
  --build-arg NEXT_PUBLIC_SITE_URL=https://your-domain.com \
  --build-arg NEXT_PUBLIC_CONTACT_EMAIL=hello@your-domain.com .
docker run -d -p 3000:3000 --env-file .env.local -v oxbridge-data:/app/data oxbridge-coach
```

Put it behind a reverse proxy (nginx, Caddy) for HTTPS. Serving users in mainland China from a mainland server requires an ICP filing (ICP 备案) for your domain; Hong Kong or Singapore regions avoid that but are slower from the mainland.

**Vercel**: works as-is (`npm run build`). Note that Vercel is unreliable from mainland China, and its filesystem is read-only, so set `LEADS_WEBHOOK_URL` for enquiries.

## Project map

| Path | What it is |
| --- | --- |
| `src/config/site.ts` | Brand, contact, company, pricing |
| `src/app/(marketing)` | Landing, privacy, terms |
| `src/app/app` | The product |
| `src/app/api` | `chat`, `feedback`, `lead`, `status` |
| `src/lib/guide.ts` | Personal statement rules and annotated examples |
| `src/lib/heuristics.ts` | Built-in statement scoring (demo mode and Jev fallback) |
| `src/lib/ai/` | Provider layer, prompts, no-rewrite guard, Jev scoring |
| `src/lib/i18n.ts` | English / Chinese strings |

## Checks

```bash
npx tsc --noEmit && npx eslint src && npm run build
npx tsx scripts/calibrate.ts "../_Personal Statement guide.txt" "../_PS Final x.txt"
```
