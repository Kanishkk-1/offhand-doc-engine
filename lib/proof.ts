import { dollars, evalSum, numbersIn } from "./sum.mjs";
import type { Check, Page, Proof, Status } from "./types";

export type RawCheck = { title: string; status: Status; about: string; say: string; value: string; sum: string; ask: string; at: { line: string; says: string }[] };

/** "B12" is line 12 of page B. */
export function findLine(pages: Page[], ref: string): { page: number; line: number } | null {
  const m = ref.trim().match(/^([A-Z]+)\s*-?\s*(\d+)$/);
  if (!m) return null;
  const page = pages.findIndex((p) => p.id === m[1]), line = Number(m[2]) - 1;
  return page >= 0 && pages[page].lines[line] ? { page, line } : null;
}

/** A line as the client can check it on the paper, cut to a readable length. */
const quote = (text: string) => { const t = text.replace(/\s*\|\s*/g, ", ").replace(/(, )?\(blank\)/g, "").trim(); return t.length > 90 ? `${t.slice(0, 87).trimEnd()}...` : t; };
const PLAIN = [0, 1, 2, 3, 4, 7, 12, 24, 30, 52, 60, 100, 365];
const same = (a: number, b: number) => Math.abs(a - b) < 1e-9;
/** True if a number in a sum is printed there, or is a printed percentage written another way: 10 % as 0.10, 0.90 or 1.10. */
const comesFrom = (n: number, printed: number[]) => printed.some((p) => same(n, p) || same(n, p / 100) || same(n, 1 - p / 100) || same(n, 1 + p / 100));

/**
 * Nothing is shown as a finding unless it can be traced to the papers.
 * The lines it points to must exist, every number in its sum must be printed on the papers, and ordinary code does the sum.
 * Anything that fails becomes a question for a person.
 */
export function prove(raw: RawCheck, pages: Page[], id: string): Check | null {
  if (!raw?.title || !raw.status) return null;
  const at: Proof[] = [], doubts: string[] = [];
  for (const a of raw.at || []) {
    const spot = findLine(pages, a.line);
    if (!spot) { doubts.push("One of the lines it points to isn't on the papers."); continue; }
    // If its quote has a number that isn't on the line, show the line itself instead.
    const text = pages[spot.page].lines[spot.line].text, have = numbersIn(text);
    at.push({ ...spot, says: numbersIn(a.says).every((n) => have.includes(n)) ? a.says : quote(text) });
  }
  let amount: number | null = null;
  const used = numbersIn(raw.sum || "").filter((n) => !PLAIN.includes(n));
  if (raw.sum) {
    amount = evalSum(raw.sum);
    if (amount === null) doubts.push("The sum couldn't be worked out.");
    const cited = () => at.flatMap((a) => numbersIn(pages[a.page].lines[a.line].text));
    for (const n of used) {
      if (comesFrom(n, cited())) continue;
      // It's on another line of the papers, so that line is added to the proof.
      const page = pages.findIndex((p) => p.lines.some((l) => comesFrom(n, numbersIn(l.text))));
      if (page < 0) { doubts.push(`${n.toLocaleString("en-US")} is in the sum, but it isn't on any of the papers.`); break; }
      const line = pages[page].lines.findIndex((l) => comesFrom(n, numbersIn(l.text)));
      at.push({ page, line, says: quote(pages[page].lines[line].text) });
    }
    if (amount !== null) amount = Math.abs(amount);
  }
  const say = (raw.say || "").replaceAll("{sum}", amount === null ? "an amount we couldn't work out" : dollars(amount));
  const printed = new Set(pages.flatMap((p) => p.lines.flatMap((l) => numbersIn(l.text))));
  for (const m of say.matchAll(/\$\s?([\d,]+(?:\.\d+)?)/g)) {
    const n = Number(m[1].replace(/,/g, ""));
    // A printed figure plus or minus the sum is fine too, such as a total with the extras added.
    const near = (x: number) => printed.has(Math.round(x * 100) / 100);
    if (!near(n) && n !== amount && !(amount && (near(n - amount) || near(n + amount)))) { doubts.push(`${m[0]} isn't printed on any of the papers.`); break; }
  }
  if (!at.length && raw.status === "problem") doubts.push("It doesn't point to a place on the papers.");
  // A line that was hard to read only matters if this finding uses the figure in doubt.
  const shaky = at.map((a) => {
    const l = pages[a.page].lines[a.line];
    return l.unsure && (!l.shaky || l.shaky.some((n) => used.includes(n) || numbersIn(a.says).includes(n))) ? l.unsure : "";
  }).find(Boolean);
  let status = raw.status;
  if (status === "problem" && (doubts.length || shaky)) status = "ask";
  if (status === "agree" && doubts.length) return null;
  return { id, title: raw.title, status, say, value: raw.value || "", amount: status === "problem" || (status === "ask" && !doubts.length) ? amount : null, sum: raw.sum || null, ask: (raw.ask || say).replaceAll("{sum}", amount === null ? "" : dollars(amount)), at, about: raw.about || "", ...(doubts.length ? { doubt: doubts[0] } : shaky ? { doubt: shaky } : {}) };
}
