import { itemsSoFar } from "./partial";
import { prove, findLine, type RawCheck } from "./proof";
import { numbersIn } from "./sum.mjs";
import { pageId, type Input } from "./intake";
import type { Box, Check, Industry, Line, Page, Process, Result } from "./types";

export class EngineError extends Error {
  code: string;
  constructor(code: string, message: string) { super(message); this.code = code; }
}

/** Everything the page can watch while the engine works. Each call means the step really happened. */
export type Watch = {
  reading: (page: number) => void;
  lines: (page: number, lines: Line[]) => void;
  read: (page: number, p: Page) => void;
  doubled: (page: number, numbers: number, differ: number) => void;
  judging: () => void;
  checks: (checks: Check[]) => void;
};

type Usage = [string, number, number][];
/** Sends one request and follows the answer as it's written. */
async function ask(url: string, body: unknown, signal: AbortSignal, usage: Usage, onText?: (all: string) => void): Promise<string> {
  let res: Response;
  try { res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal }); }
  catch (e) { if (signal.aborted) throw e; throw new EngineError("network", "We lost the connection. Check your internet and try again."); }
  if (!res.ok || !res.body) { const e = await res.json().catch(() => null); throw new EngineError(e?.code || "failed", e?.message || "Something went wrong on our side. Please try again."); }
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = "", all = "", done = false;
  for (;;) {
    const { value, done: end } = await reader.read();
    if (end) break;
    buf += value;
    const parts = buf.split("\n");
    buf = parts.pop()!;
    for (const p of parts) {
      if (!p) continue;
      const e = JSON.parse(p);
      if (e.t === "text") { all += e.d; onText?.(all); }
      else if (e.t === "again") all = "";
      else if (e.t === "done") { done = true; usage.push([e.model, ...(e.tokens as [number, number])]); }
      else if (e.t === "error") throw new EngineError(e.code, e.message);
    }
  }
  if (!done) throw new EngineError("cut", "The connection dropped before we finished. Please try again.");
  return all;
}

const again = async <T,>(f: () => Promise<T>, signal: AbortSignal): Promise<T> => {
  try { return await f(); }
  catch (e) { if (signal.aborted || !(e instanceof EngineError) || !["network", "cut", "failed", "busy", "schema_enforcement_failed"].includes(e.code)) throw e; await new Promise((r) => setTimeout(r, 1500)); return f(); }
};

const base64 = async (b: Blob) => {
  const u = new Uint8Array(await b.arrayBuffer());
  let s = "";
  for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
  return btoa(s);
};

type RawLine = { text: string; box: number[]; hand: boolean; unsure: string };
const toLine = (l: RawLine, w: number, h: number): Line => {
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  let box: Box | null = null;
  if (l.box?.length === 4) {
    const [x1, y1, x2, y2] = [clamp(l.box[0] / w), clamp(l.box[1] / h), clamp(l.box[2] / w), clamp(l.box[3] / h)];
    if (x2 > x1 && y2 > y1) box = [x1, y1, x2 - x1, y2 - y1];
  }
  return { text: l.text, box, hand: l.hand, ...(l.unsure ? { unsure: `It's hard to read: ${l.unsure}.` } : {}) };
};
/** The figures in a line, ready to compare: ".010", "010" and "0.010" all count as the same. */
const figures = (text: string) => (text.match(/\.?\d[\d,]*(?:\.\d+)?/g) || []).map((n) => n.replace(/,/g, "").replace(/^0*\.?0*/, "").replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "")).sort();
const sameNumbers = (a: string, b: string) => figures(a).join(" ") === figures(b).join(" ");

async function readPage(ind: Industry, proc: Process, input: Input, i: number, watch: Watch, signal: AbortSignal, usage: Usage): Promise<Page> {
  const blank: Page = { id: pageId(i), name: input.name, src: input.src, w: input.w, h: input.h, kind: input.name, from: "", number: "", date: "", lines: [] };
  watch.reading(i);
  // Spreadsheets, Word files and emails already hold their words, so they're copied exactly.
  if (input.rows) { const p = { ...blank, lines: input.rows.map((text) => ({ text, box: null })) }; watch.lines(i, p.lines); watch.read(i, p); return p; }
  const blob = input.blob ?? (await (await fetch(input.src!, { signal })).blob());
  const pic = { industry: ind.id, process: proc.id, image: await base64(blob), type: input.type, w: input.w, h: input.h };
  let shown = 0;
  const json = await again(() => ask("/api/read", pic, signal, usage, (all) => {
    const items = itemsSoFar<RawLine>(all, "lines");
    if (items.length !== shown) { shown = items.length; watch.lines(i, items.map((l) => toLine(l, input.w, input.h))); }
  }), signal);
  const raw = JSON.parse(json) as { kind: string; from: string; number: string; date: string; turn: number; lines: RawLine[] };
  const page: Page = { ...blank, kind: raw.kind || input.name, from: raw.from, number: raw.number, date: raw.date, lines: raw.lines.map((l) => toLine(l, input.w, input.h)) };
  watch.read(i, page);

  // The second reading. If the two don't agree on a number, that line is marked and a person is asked to look.
  const rows = page.lines.map((l, k) => ({ l, k })).filter(({ l }) => /\d/.test(l.text));
  if (rows.length) {
    const readAgain = async (which: typeof rows) => {
      const two = JSON.parse(await again(() => ask("/api/double", { ...pic, rows: which.map(({ l, k }) => `${k + 1}. ${l.text.replace(/\.?\d(?:[\d.,]*\d)?/g, "#")}`) }, signal, usage), signal)) as { rows: { row: number; numbers: string[] }[] };
      return (k: number) => two.rows.find((x) => x.row === k + 1)?.numbers.join(" ") || "";
    };
    try {
      const second = await readAgain(rows), differ = rows.filter(({ l, k }) => second(k) && !sameNumbers(l.text, second(k)));
      if (differ.length) {
        // A third reading settles it. If it sides with the first, the first stands. If not, a person is asked to look.
        const third = await readAgain(differ);
        for (const { l, k } of differ) {
          if (sameNumbers(l.text, third(k))) continue;
          const one = numbersIn(l.text), other = numbersIn(second(k));
          l.shaky = one.filter((x) => !other.includes(x));
          l.unsure = `We read this line more than once and got different numbers: ${one.filter((x) => !other.includes(x)).join(", ") || "one missing"} and ${other.filter((x) => !one.includes(x)).join(", ") || "one missing"}.`;
        }
      }
      watch.doubled(i, rows.length, rows.filter(({ l }) => l.unsure).length);
    } catch (e) { if (signal.aborted) throw e; /* the first reading still stands, and the page says how many were read twice */ }
  }
  return page;
}

export async function runEngine(ind: Industry, proc: Process, inputs: Input[], own: string, watch: Watch, signal: AbortSignal): Promise<Result> {
  const start = performance.now();
  let doubled = 0;
  const usage: Usage = [];
  const w2: Watch = { ...watch, doubled: (p, k, d) => { doubled += k; watch.doubled(p, k, d); } };
  const pages: Page[] = new Array(inputs.length);
  const queue = inputs.map((_, i) => i);
  const work = async () => { for (let i = queue.shift(); i !== undefined; i = queue.shift()) pages[i] = await readPage(ind, proc, inputs[i], i, w2, signal, usage); };
  await Promise.all(Array.from({ length: Math.min(6, inputs.length) }, work));
  if (!pages.some((p) => p.lines.length)) throw new EngineError("empty", "We couldn't find any writing on these papers.");

  watch.judging();
  const toChecks = (all: string) => itemsSoFar<RawCheck>(all, "checks").map((r, k) => prove(r, pages, `c${k}`)).filter((c): c is Check => c !== null);
  let shown = 0;
  // Our samples are set in December 2026, so they aren't compared with the real date.
  const today = inputs.some((i) => i.file) ? "" : new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  const json = await again(() => ask("/api/judge", { industry: ind.id, process: proc.id, own, today, pages: pages.map((p) => ({ ...p, src: null, lines: p.lines.map(({ text, hand, unsure }) => ({ text, hand, unsure })) })) }, signal, usage, (all) => {
    const c = toChecks(all);
    if (c.length !== shown) { shown = c.length; watch.checks(c); }
  }), signal);
  const raw = JSON.parse(json) as { papers: { id: string; is: string }[]; missing: string[]; handwritten: string[]; notes: Result["notes"]; entry: { label: string; value: string }[]; pay: string[] };
  for (const p of raw.papers) { const page = pages.find((x) => x.id === p.id); if (page && p.is) page.kind = p.is; }
  const order = { problem: 0, ask: 1, agree: 2 };
  return {
    pages, checks: toChecks(json).sort((a, b) => order[a.status] - order[b.status]), notes: raw.notes, entry: raw.entry.map((e) => [e.label, e.value]),
    pay: raw.pay.map((r) => findLine(pages, r)).filter((x) => x !== null), missing: raw.missing, hand: raw.handwritten, live: true, ms: performance.now() - start, doubled, usage,
  };
}
