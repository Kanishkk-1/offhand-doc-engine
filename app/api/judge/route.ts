import { answer, connect, refuse } from "@/lib/server/ai";
import { tooMany } from "@/lib/server/guard";
import { findProcess } from "@/lib/catalogue";
import { JUDGE_SCHEMA, JUDGE_SYSTEM, judgePrompt } from "@/lib/server/prompts";
import type { Page } from "@/lib/types";
import { JUDGE_MODEL } from "@/lib/server/settings";
export const maxDuration = 300;

/** Compares the copied papers by the rules of the job. */
export async function POST(req: Request) {
  const ai = connect(req);
  if (!ai) return refuse(503, "setup", "Live reading isn't switched on for this site yet.");
  const b = await req.json().catch(() => ({}));
  const found = findProcess(String(b.industry), String(b.process));
  if (!found || !Array.isArray(b.pages) || !b.pages.length || b.pages.length > 60) return refuse(400, "papers", "There are no papers to check.");
  const s = (v: unknown, n: number) => String(v ?? "").slice(0, n);
  const pages: Page[] = b.pages.map((p: Page) => ({ id: s(p.id, 3).replace(/[^A-Z]/g, ""), name: s(p.name, 120), kind: s(p.kind, 80), from: s(p.from, 120), number: s(p.number, 60), date: s(p.date, 60), src: null, w: 0, h: 0, lines: (Array.isArray(p.lines) ? p.lines : []).slice(0, 400).map((l) => ({ text: s(l.text, 1200), box: null, hand: !!l.hand, unsure: s(l.unsure, 200) })) }));
  return tooMany(req, 2) ?? answer(ai, {
    model: JUDGE_MODEL, system: JUDGE_SYSTEM, schema: JUDGE_SCHEMA, effort: "medium", maxTokens: 48000,
    content: [{ type: "text", text: judgePrompt(found.ind, found.proc, pages, s(b.own, 1500), s(b.today, 40) || new Date().toDateString()) }],
  }, req.signal);
}
