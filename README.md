# The Offhand engine

Nine trades, 72 jobs, and an engine that really reads the papers. A client opens a trade, picks a job, chooses sample papers or their own, and sees what's wrong, the proof, what it's worth to fix, and how to reach you.

Built with Next.js. There's no database, and clients' papers are never saved on your side.

## Put it online
1. In Vercel, choose Add New, Project, and import this repository. Vercel builds it by itself, and again after every change. (Or drop the folder onto https://vercel.com/drop.)
2. Switch on live reading (below). Until then, samples show their saved answers, clearly labelled, and clients can't check their own papers.
3. Connect the contact form (below). Until then, it tells visitors that messages won't be sent.

Vercel's free plan is for personal, non-commercial use, so move to a paid plan before clients use this.

## Switch on live reading
Pick one:
- **Your own Anthropic key.** In the Vercel project's Settings, Environment Variables, add `ANTHROPIC_API_KEY`, mark it Sensitive, then redeploy.
- **Vercel AI Gateway.** In your Vercel dashboard, open AI Gateway and add a payment card or credit. The site signs in by itself, so there's no key to store.

If both are there, your own key is used.

Set a monthly budget with whichever you use. The site slows down heavy visitors, but the budget is the hard limit.

## The models, and what a run costs
The models are fixed in `lib/server/settings.ts`: Claude Haiku 5.5 reads, Claude Sonnet 5.6 judges. A three-page run should cost about 5 cents. That's an estimate from the size of the sample papers: the scoring tool below prints the real cost.

To try something else, set `READ_MODEL` or `JUDGE_MODEL` in Environment Variables and redeploy. With `JUDGE_MODEL` set to `claude-haiku-5-5`, everything runs on the lightest model for about 1 cent a run. Score it before clients see it.

Anthropic may keep what it reads for up to 30 days, depending on the model and your account. The upload box tells clients so.

## Connect the contact form
Add one of these in Environment Variables, then redeploy:
| Way | Variables |
| --- | --- |
| Slack, Zapier, Make or your own system | `LEAD_WEBHOOK_URL` |
| Email, through a free Resend account | `RESEND_API_KEY`, `LEAD_EMAIL` (where messages go), `LEAD_FROM` (a sender on your own domain) |

Each message includes the job they ran, what it found and their savings numbers.

## Healthcare
Healthcare runs on our samples only, and the server refuses any other picture. Before you accept patient records you need a signed health-data agreement (BAA) with the AI provider and a setup that meets it. Then remove `ownFiles: false` from `content/healthcare.mjs` and run `npm run papers`.

## Check how accurate it is
Every sample has an answer key. This runs the live engine against them and prints what it found, missed or added, and what each run cost. It uses real AI credit.
```bash
node tools/score.mjs https://your-site.vercel.app machine-shops
```
Add a job and a set to narrow it: `... machine-shops customer-order messy`. One visitor is limited to 240 calls an hour, so raise `CALLS_PER_HOUR` while you score every job.

## Change things
| To change | Look in |
| --- | --- |
| Jobs, sample papers, planted mistakes, wording | `content/`, with `content/GUIDE.md` |
| What the AI is told | `lib/server/prompts.ts` |
| What counts as proof | `lib/proof.ts` |
| Limits on use | `lib/server/settings.ts` |
| Screens | `components/` and `app/` |
| Colours, type and motion | `app/globals.css` |

After changing `content/`, run `npm run papers`. It checks every sum and reference, then photographs the papers. It needs Playwright and its Chromium browser.

## Run it on your computer
```bash
npm install
npm run dev
```
