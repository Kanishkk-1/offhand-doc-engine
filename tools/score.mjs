// node tools/score.mjs <site address> [industry] [process] [set]
// Runs the live engine on the sample papers and marks it against the answer keys. Every run costs real AI credit.
import fs from "node:fs";
import path from "node:path";
import { registerHooks } from "node:module";
const root = path.resolve(import.meta.dirname, "..");
registerHooks({ resolve(s, c, next) {
  if (s.startsWith("@/")) s = "file://" + path.join(root, s.slice(2));
  if (/^(\.|file:)/.test(s) && !/\.(mjs|js|ts|tsx|json)$/.test(s)) s += ".ts";
  return next(s, s.endsWith(".json") ? { ...c, importAttributes: { type: "json" } } : c);
} });
const [site = "http://localhost:3000", onlyInd, onlyProc, onlySet] = process.argv.slice(2);
const real = globalThis.fetch;
globalThis.fetch = (u, o) => real(String(u).startsWith("/") ? site + u : u, o);
const { runEngine } = await import("../lib/run.ts");
const { inputsOf, savedResult } = await import("../lib/intake.ts");
const cat = JSON.parse(fs.readFileSync(path.join(root, "lib/data/catalogue.json")));
const jobs = cat.filter((i) => !onlyInd || i.id === onlyInd).flatMap((ind) => ind.processes.filter((p) => !onlyProc || p.id === onlyProc).flatMap((proc) => (onlySet ? [onlySet] : ["typical", "messy", "clean"]).map((set) => ({ ind, proc, set }))));
// JOBS="freight/carrier-bill/messy,pharma/stability/clean" runs just those.
if (process.env.JOBS) { const pick = process.env.JOBS.split(","); jobs.splice(0, jobs.length, ...pick.map((x) => { const [i, p, set] = x.split("/"), ind = cat.find((c) => c.id === i); return { ind, proc: ind.processes.find((q) => q.id === p), set }; })); }
const quiet = { reading() {}, lines() {}, read() {}, doubled() {}, judging() {}, checks() {} };
const overlap = (a, b) => { if (!a || !b) return 0; const w = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]), h = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]); return w > 0 && h > 0 ? (w * h) / Math.min(a[2] * a[3], b[2] * b[3]) : 0; };
const PRICE = { haiku: [0.1, 0.5], sonnet: [2, 10], opus: [4, 20], fable: [8, 40] }; // dollars per million tokens, in and out
const cost = (u) => u.reduce((n, [m, i, o]) => { const p = PRICE[Object.keys(PRICE).find((k) => m.includes(k))], x = m.includes("haiku") && i > 100000 ? 5 : 1; return n + (p ? ((i * p[0] + o * p[1]) * x) / 1e6 : 0); }, 0);
let spent = 0, planted = 0, found = 0, extra = 0, failed = 0, secs = 0; const out = [];
await Promise.all(Array.from({ length: Number(process.env.WORKERS || 4) }, async () => {
  for (let j = jobs.shift(); j; j = jobs.shift()) {
    const { ind, proc, set } = j, name = `${ind.id}/${proc.id}/${set}`;
    const data = JSON.parse(fs.readFileSync(path.join(root, "lib/data", `${ind.id}.${proc.id}.json`)));
    const inputs = inputsOf(data, set).map((i) => ({ ...i, blob: new Blob([fs.readFileSync(path.join(root, "public", i.src))]) }));
    const key = savedResult(data, set);
    try {
      const r = await runEngine(ind, proc, inputs, "", quiet, new AbortController().signal);
      const live = r.checks.filter((c) => c.status !== "agree"), used = new Set();
      const box = (res, a) => res.pages[a.page].lines[a.line].box;
      const want = key.checks.filter((c) => c.status !== "agree"), miss = [];
      for (const w of want) {
        // Several findings can share a line, so pick the one that agrees best on the amount, the words and the lines it cites.
        const words = (t) => new Set(t.toLowerCase().match(/[a-z0-9-]{3,}/g) || []);
        const rank = (c) => {
          const lines = w.at.filter((b) => c.at.some((a) => a.page === b.page && overlap(box(r, a), box(key, b)) > 0.5)).length;
          if (!lines) return -1;
          const mine = words(`${c.title} ${c.say}`), same = [...words(w.title)].filter((x) => mine.has(x)).length;
          return lines + same + (w.amount && c.amount && Math.abs(c.amount - w.amount) < 0.02 ? 5 : 0) - (used.has(c.id) ? 3 : 0);
        };
        const hit = live.map((c) => [rank(c), c]).filter(([n]) => n >= 0).sort((a, b) => b[0] - a[0])[0]?.[1];
        if (hit) { used.add(hit.id); found++; if (w.amount && hit.amount !== w.amount) miss.push(`amount for "${w.title}": ${hit.amount} instead of ${w.amount}`); } else miss.push(`MISSED "${w.title}"`);
      }
      const more = live.filter((c) => !used.has(c.id));
      planted += want.length; extra += more.length; secs += r.ms / 1000; spent += cost(r.usage);
      out.push({ name, planted: want.length, live: live.map((c) => [c.status, c.title, c.say, c.amount, c.doubt, c.sum]), miss, more: more.map((c) => `${c.status}: ${c.title}. ${c.say}`) });
      console.log(`${name}: ${want.length - miss.filter((m) => m.startsWith("MISSED")).length} of ${want.length} found, ${more.length} extra, ${Math.round(r.ms / 1000)} s, $${cost(r.usage).toFixed(3)}${miss.length ? `\n   ${miss.join("\n   ")}` : ""}${more.length ? `\n   extra ${more.map((c) => `[${c.status}] ${c.title}: ${c.say}`).join("\n   extra ")}` : ""}`);
    } catch (e) { failed++; console.log(`${name}: FAILED ${e.code || ""} ${e.message}`); }
  }
}));
console.log(`\n${found} of ${planted} planted problems found, ${extra} extra, ${failed} runs failed, ${(secs / Math.max(1, out.length)).toFixed(0)} seconds and $${(spent / Math.max(1, out.length)).toFixed(3)} a run, $${spent.toFixed(2)} in all`);
fs.writeFileSync(process.env.SCORE_OUT || path.join(root, ".score.json"), JSON.stringify(out, null, 1));
