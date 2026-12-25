// node tools/make-papers.mjs [industry] [process]   Photographs every paper and writes lib/data.
import fs from "node:fs";
import crypto from "node:crypto";
import path from "node:path";
import { createRequire } from "node:module";
import sharp from "sharp";
import { paperHtml, shell } from "./paper.mjs";
import { expand } from "./expand.mjs";
import { evalSum } from "../lib/sum.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = path.resolve(import.meta.dirname, "..");
const [onlyInd, onlyProc] = process.argv.slice(2);
const out = path.join(root, "public/papers"), data = path.join(root, "lib/data");
fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(data, { recursive: true });
const browser = await chromium.launch();
const jobs = [], done = new Map(), industries = [];
for (const f of fs.readdirSync(path.join(root, "content")).filter((f) => f.endsWith(".mjs"))) {
  if (onlyInd && f !== `${onlyInd}.mjs`) continue;
  const ind = (await import(path.join(root, "content", f))).default;
  industries.push(ind);
  for (const p of ind.processes) {
    if (onlyProc && p.id !== onlyProc) continue;
    p.done = expand(p);
    for (const s of p.done) for (const d of Object.values(s.docs)) {
      const key = crypto.createHash("sha1").update(JSON.stringify([d, SVER(d)])).digest("hex").slice(0, 12);
      d.file = key;
      if (!done.has(key)) { done.set(key, null); jobs.push([key, d]); }
    }
  }
}
// Raise a number here when the drawing code changes, so saved pictures are made again.
function SVER(d) { return d.body.some((b) => b.hazards) ? 7 : 6; }
console.log(`${jobs.length} papers`);
const cacheDir = path.join(root, ".papers"); fs.mkdirSync(cacheDir, { recursive: true });
const next = () => jobs.shift();
await Promise.all(Array.from({ length: 4 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1150, height: 1200 }, deviceScaleFactor: 1.3 });
  const tmp = path.join(cacheDir, `shell-${Math.random().toString(36).slice(2)}.html`);
  fs.writeFileSync(tmp, shell(root));
  await page.goto("file://" + tmp); fs.unlinkSync(tmp);
  for (let j = next(); j; j = next()) {
    const [key, doc] = j, img = path.join(out, key + ".webp"), meta = path.join(cacheDir, key + ".json");
    if (fs.existsSync(img) && fs.existsSync(meta)) { done.set(key, JSON.parse(fs.readFileSync(meta))); continue; }
    const { html } = paperHtml(doc);
    const info = await page.evaluate(async (h) => {
      document.body.innerHTML = h;
      await Promise.all([...document.fonts].map((f) => f.status === "unloaded" ? null : f.loaded)); await document.fonts.ready;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); await document.fonts.ready;
      const el = document.querySelector(".root"), R = el.getBoundingClientRect();
      return { w: R.width, h: R.height, lines: [...el.querySelectorAll("[data-l]")].map((e) => { const r = e.getBoundingClientRect(); return [e.dataset.l, +((r.left - R.left) / R.width).toFixed(4), +((r.top - R.top) / R.height).toFixed(4), +(r.width / R.width).toFixed(4), +(r.height / R.height).toFixed(4)]; }) };
    }, html);
    const buf = await page.locator(".root").screenshot({ type: "png" });
    await sharp(buf).webp({ quality: doc.look === "photo" ? 58 : 64 }).toFile(img);
    const m = await sharp(img).metadata();
    const rec = { w: m.width, h: m.height, lines: info.lines };
    fs.writeFileSync(meta, JSON.stringify(rec)); done.set(key, rec);
  }
  await page.close();
}));
await browser.close();
const hashes = fs.existsSync(path.join(data, "hashes.json")) && onlyInd ? JSON.parse(fs.readFileSync(path.join(data, "hashes.json"))) : {};
for (const ind of industries) for (const p of ind.processes) {
  if (!p.done) continue;
  const papers = {};
  const sets = Object.fromEntries(p.done.map((s) => {
    const line = (ref) => { const [k, ...r] = ref.split("|"); const f = s.docs[k].file; return [k, done.get(f).lines.findIndex((l) => l[0].includes(r.join("|")))]; };
    for (const d of Object.values(s.docs)) papers[d.file] = done.get(d.file);
    return [s.name, {
      docs: Object.entries(s.docs).map(([k, d]) => ({ key: k, as: d.as, role: d.role, file: d.file, look: d.look || "clean", who: d.from, title: d.title })),
      problems: s.problems.map((q) => ({ id: q.id, title: q.title, say: q.say, why: q.why || null, amount: q.sum ? evalSum(q.sum) : null, sum: q.sum || null, ask: q.ask, look: !!q.look, at: q.at.map(([ref, says]) => ({ at: line(ref), says })) })),
      agrees: s.agrees.map(([t, v, refs]) => ({ title: t, value: v, at: refs.map(line) })),
      note: s.note, entry: s.entry, notes: s.notes, pay: s.pay ? line(s.pay) : null,
    }];
  }));
  fs.writeFileSync(path.join(data, `${ind.id}.${p.id}.json`), JSON.stringify({ papers, sets }));
  for (const k of Object.keys(papers)) hashes[crypto.createHash("sha256").update(fs.readFileSync(path.join(out, k + ".webp"))).digest("hex")] = `${ind.id}/${p.id}`;
}
fs.writeFileSync(path.join(data, "hashes.json"), JSON.stringify(hashes));
if (!onlyInd) {
  const keep = new Set([...done.keys()].map((k) => k + ".webp"));
  for (const f of fs.readdirSync(out)) if (!keep.has(f)) fs.unlinkSync(path.join(out, f));
  const list = industries.map(({ processes, ...i }) => ({ ...i, processes: processes.map(({ docs, problems, agrees, sets, note, done: _, entry, notes, ...p }) => ({ ...p, papers: Object.values(docs).map((d) => ({ key: Object.keys(docs).find((k) => docs[k] === d), as: d.as, role: d.role })) })) }));
  const order = ["machine-shops", "distribution", "freight", "chemicals-food", "construction", "insurance", "medical-devices", "pharma", "healthcare"];
  list.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  fs.writeFileSync(path.join(data, "catalogue.json"), JSON.stringify(list));
}
console.log("done");
