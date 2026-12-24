// node tools/check.mjs [industry]   Checks the written content: every reference, every sum, every number shown.
import fs from "node:fs";
import { expand, linesOf } from "./expand.mjs";
import { evalSum, numbersIn, dollars } from "../lib/sum.mjs";
const only = process.argv[2];
let bad = 0, warn = 0, n = 0;
const files = fs.readdirSync(new URL("../content/", import.meta.url)).filter((f) => f.endsWith(".mjs") && (!only || f === only + ".mjs"));
for (const f of files) {
  const ind = (await import(new URL("../content/" + f, import.meta.url))).default;
  const err = (m) => { bad++; console.log(`  ERROR ${m}`); };
  const say = (m) => { warn++; console.log(`  warn  ${m}`); };
  console.log(`${ind.id}: ${ind.processes.length} processes`);
  if (ind.processes.length !== 8) err(`needs 8 processes`);
  if (new Set(ind.processes.map((p) => p.id)).size !== ind.processes.length) err("two processes share an id");
  for (const p of ind.processes) {
    n++;
    const at = `${p.id}`;
    for (const k of ["id", "level", "name", "in", "against", "get", "question", "intro", "promise", "hurts", "helps", "by", "verbs", "rules", "docs", "agrees", "problems", "note", "sets"]) if (p[k] === undefined) err(`${at}: missing ${k}`);
    if (p.hurts?.length !== 3 || p.helps?.length !== 3) err(`${at}: hurts and helps need 3 lines each`);
    if ((p.rules || []).length < 4) err(`${at}: needs at least 4 rules`);
    for (const [q, v] of Object.entries(p.problems || {})) for (const k of ["title", "say", "at", "ask"]) if (!v[k]) err(`${at}/${q}: missing ${k}`);
    const used = new Set();
    let sets;
    try { sets = expand(p); } catch (e) { err(`${at}: ${e.message}`); continue; }
    if (sets[0].problems.length) err(`${at}: the clean set must have no problems`);
    if (sets[1].problems.length < 2) err(`${at}: the typical set needs at least 2 problems`);
    if (sets[2].problems.length < 1) err(`${at}: the messy set needs at least 1 problem`);
    if (!Object.values(sets[2].docs).some((d) => ["photo", "fax", "scan"].includes(d.look))) err(`${at}: nothing messy in the messy set`);
    for (const s of sets) {
      const w = `${at}/${s.name}`;
      let L;
      try { L = Object.fromEntries(Object.entries(s.docs).map(([k, d]) => [k, linesOf(d)])); } catch (e) { err(`${w}: ${e.message}`); continue; }
      const find = (ref) => { const [k, ...r] = ref.split("|"); return L[k]?.find((t) => t.includes(r.join("|"))); };
      const shown = (ref, says, what) => {
        const line = find(ref);
        if (line === undefined) return err(`${w}/${what}: no line in the paper matches "${ref}"`);
        const have = numbersIn(line);
        for (const x of numbersIn(says)) if (!have.includes(x)) err(`${w}/${what}: "${says}" shows ${x}, but the line reads "${line}"`);
      };
      for (const q of s.problems) {
        used.add(q.id);
        for (const [ref, says] of q.at) shown(ref, says, q.id);
        if (q.sum) {
          const v = evalSum(q.sum);
          if (v === null || v <= 0) err(`${w}/${q.id}: bad sum "${q.sum}"`);
          else if (!q.say.includes(dollars(v)) && !q.say.includes(dollars(v).replace(/\.00$/, ""))) err(`${w}/${q.id}: the sum is ${dollars(v)}, but the sentence says "${q.say}"`);
          const cited = q.at.flatMap(([r]) => numbersIn(find(r) || ""));
          for (const x of numbersIn(q.sum)) if (!cited.includes(x) && x > 12 && x !== 100 && x !== 60) err(`${w}/${q.id}: ${x} in the sum isn't on any line it points to`);
        }
        if (q.say.length > 230) say(`${w}/${q.id}: long sentence (${q.say.length})`);
      }
      for (const [t, v, refs] of s.agrees) refs.forEach((r, i) => shown(r, i ? "" : v, `agrees "${t}"`));
      if (p.pay && find(s.pay) === undefined) err(`${w}: pay line "${s.pay}" not found`);
      // Sums printed on the papers themselves
      for (const [k, d] of Object.entries(s.docs)) {
        let run = 0, seen = false;
        for (const b of d.body) {
          if (b.cols) {
            const c = b.cols.map((x) => x.replace(/>$/, "").toLowerCase());
            for (const r of b.rows) if (r.length !== c.length) err(`${w}/${k}: row "${r[0]}" has ${r.length} cells for ${c.length} columns`);
            const qi = c.findIndex((x) => /^(qty|quantity|hours|billed|units|cases|loads)$/.test(x)), pi = c.findIndex((x) => /^(unit price|price|rate|unit cost|each)$/.test(x)), ai = c.findIndex((x) => /^(amount|total|extended|ext\. price|line total)$/.test(x));
            if (ai >= 0) for (const r of b.rows) {
              const a = numbersIn(r[ai])[0];
              if (a !== undefined) { run += String(r[ai]).includes("-") || /^\(/.test(r[ai]) ? -a : a; seen = true; }
              if (qi >= 0 && pi >= 0 && a !== undefined && !b.free) { const e = Math.round(numbersIn(r[qi])[0] * numbersIn(r[pi])[0] * 100) / 100; if (Number.isFinite(e) && Math.abs(e - a) > 0.011) err(`${w}/${k}: ${r[qi]} × ${r[pi]} is ${e}, but the paper shows ${r[ai]} (put free:true on the table if that's the planted mistake)`); }
            }
          }
          if (b.totals && seen && !b.free) for (const [label, v] of b.totals) {
            const a = numbersIn(v)[0];
            if (a === undefined) continue;
            if (/total|due|balance/i.test(label) && !/before/i.test(label)) { if (Math.abs(a - run) > 0.011) err(`${w}/${k}: "${label} ${v}" should be ${run.toFixed(2)} (put free:true on the totals if that's intended)`); }
            else run += String(v).includes("-") ? -a : a;
          }
        }
      }
    }
    for (const q of Object.keys(p.problems)) if (!used.has(q)) err(`${at}: problem "${q}" isn't used in any set`);
  }
}
console.log(`\n${n} processes, ${bad} errors, ${warn} warnings`);
process.exit(bad ? 1 : 0);
