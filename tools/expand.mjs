import { paperHtml, cellText } from "./paper.mjs";

const clone = (x) => JSON.parse(JSON.stringify(x));
const deepSwap = (x, pairs) =>
  typeof x === "string" ? pairs.reduce((s, [a, b]) => s.split(a).join(b), x) : Array.isArray(x) ? x.map((v) => deepSwap(v, pairs)) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, deepSwap(v, pairs)])) : x;

/** The lines of a paper, in the order they are drawn. */
export const linesOf = (doc) => [...paperHtml(doc).html.matchAll(/data-l="([^"]*)"/g)].map((m) => m[1].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&"));

const rowsOf = (doc) => doc.body.flatMap((b) => {
  const list = b.rows || b.meta || b.fields || b.totals || b.checks || b.sign || b.mail || b.sides;
  if (list) return list.map((r) => ({ r, list }));
  if (b.text) return b.text.map((_, i) => ({ text: b.text, i }));
  if (b.stamp) return [{ r: b.stamp, body: doc.body, b }];
  if (b.hand) return [{ one: b, body: doc.body, b }];
  if (b.draw) return [{ r: b.draw.calls || [] }, { draw: b.draw }];
  if (b.word) return [{ word: b }];
  return [];
});

/**
 * One change to a paper:
 *   ["a", "row text", "old", "new"]   change a cell (or part of one) in the first row that contains the text
 *   ["a", "row text", null]           take that row out
 *   ["a", "row text", "+", [cells]]   add a row after it
 */
export function applyEdit(docs, [key, match, from, to]) {
  const doc = docs[key];
  if (!doc) throw new Error(`no paper "${key}"`);
  const has = (r) => r.some((c) => cellText(c).includes(match) || String(c).includes(match));
  for (const x of rowsOf(doc)) {
    if (x.r && has(x.r)) {
      if (from === null) { if (x.body) x.body.splice(x.body.indexOf(x.b), 1); else x.list.splice(x.list.indexOf(x.r), 1); return; }
      if (from === "+") { x.list.splice(x.list.indexOf(x.r) + 1, 0, to); return; }
      let k = x.r.findIndex((c) => String(c) === from);
      if (k < 0 && from !== "") k = x.r.findIndex((c) => String(c).includes(from));
      if (k < 0) continue;
      x.r[k] = String(x.r[k]) === from ? to : String(x.r[k]).replace(from, to);
      return;
    }
    if (x.text && x.text[x.i].includes(match)) {
      if (from === null) x.text.splice(x.i, 1);
      else if (from === "+") x.text.splice(x.i + 1, 0, to);
      else if (x.text[x.i].includes(from)) x.text[x.i] = x.text[x.i].replace(from, to);
      else continue;
      return;
    }
    if (x.one && x.one.hand.includes(match)) {
      if (from === null) x.body.splice(x.body.indexOf(x.b), 1);
      else x.one.hand = x.one.hand.replace(from, to);
      return;
    }
    if (x.word && x.word.word.includes(match) && typeof from === "string") { x.word.word = x.word.word.replace(from, to); return; }
    if (x.draw) for (const f of ["w", "h"]) if (String(x.draw[f]).includes(match)) { x.draw[f] = String(x.draw[f]).replace(from, to); return; }
  }
  throw new Error(`nothing in paper "${key}" matches ${JSON.stringify([match, from])}`);
}

export function expand(p) {
  return ["clean", "typical", "messy"].map((name) => {
    const s = p.sets[name] || {};
    const ids = Array.isArray(s) ? s : s.problems || [];
    let w = clone({ docs: p.docs, problems: ids.map((id) => { if (!p.problems[id]) throw new Error(`${name}: no problem "${id}"`); return { id, ...p.problems[id] }; }), agrees: p.agrees, note: p.note, entry: p.entry || [], notes: p.notes || [], pay: p.pay || null });
    for (const e of s.set || []) applyEdit(w.docs, e);
    for (const q of w.problems) for (const e of q.set || []) applyEdit(w.docs, e);
    if (s.swap) w = deepSwap(w, Object.entries(s.swap));
    for (const [k, look] of Object.entries(s.looks || {})) { const [l, on] = look.split(":"); w.docs[k].look = l; if (on) w.docs[k].on = on; }
    const titles = new Set(w.problems.map((q) => q.title));
    // A line with a problem can't also be listed as agreeing.
    const L = Object.fromEntries(Object.entries(w.docs).map(([k, d]) => [k, linesOf(d)]));
    const at = (ref) => { const [k, ...r] = ref.split("|"); const i = (L[k] || []).findIndex((t) => t.includes(r.join("|"))); return i < 0 ? null : `${k}:${i}`; };
    const hit = new Set(w.problems.flatMap((q) => q.at.map((a) => at(a[0]))));
    if (w.problems.length) w.agrees = w.agrees.filter(([t, , refs]) => !titles.has(t) && at(refs[0]) && !hit.has(at(refs[0])));
    return { name, ...w };
  });
}
