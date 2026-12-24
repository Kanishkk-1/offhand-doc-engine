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

/**
 * Nothing is shown as a finding unless it can be traced to the papers.
 * The line it points to must exist, the numbers it quotes must be printed there, and the sum must be built from those numbers.
 * Anything that fails becomes a question for a person.
 */
export function prove(raw: RawCheck, pages: Page[], id: string): Check | null {
  if (!raw?.title || !raw.status) return null;
  const at: Proof[] = [], doubts: string[] = [];
  for (const a of raw.at || []) {
    const spot = findLine(pages, a.line);
    if (!spot) { doubts.push("One of the lines it points to isn't on the papers."); continue; }
    const have = numbersIn(pages[spot.page].lines[spot.line].text);
    if (numbersIn(a.says).some((n) => !have.includes(n))) doubts.push(`"${a.says}" doesn't match what's printed on that line.`);
    at.push({ ...spot, says: a.says });
  }
  let amount: number | null = null;
  if (raw.sum) {
    amount = evalSum(raw.sum);
    const cited = at.flatMap((a) => numbersIn(pages[a.page].lines[a.line].text));
    if (amount === null) doubts.push("The sum couldn't be worked out.");
    else if (numbersIn(raw.sum).some((n) => !cited.includes(n) && ![0, 1, 2, 3, 4, 7, 12, 24, 30, 52, 60, 100, 365].includes(n))) doubts.push("A number in the sum isn't on the lines it points to.");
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
  const shaky = at.map((a) => pages[a.page].lines[a.line].unsure).find(Boolean);
  let status = raw.status;
  if (status === "problem" && (doubts.length || shaky)) status = "ask";
  if (status === "agree" && doubts.length) return null;
  return { id, title: raw.title, status, say, value: raw.value || "", amount: status === "problem" || (status === "ask" && !doubts.length) ? amount : null, sum: raw.sum || null, ask: (raw.ask || say).replaceAll("{sum}", amount === null ? "" : dollars(amount)), at, about: raw.about || "", ...(doubts.length ? { doubt: doubts[0] } : shaky ? { doubt: shaky } : {}) };
}
