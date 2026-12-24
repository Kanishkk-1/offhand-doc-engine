import { dollars, numbersIn } from "./sum.mjs";
import type { Check, Decision, Process, Result } from "./types";

export type Decisions = Record<string, Decision | undefined>;
export type Tally = ReturnType<typeof tally>;

/** Every total on the page comes from here, so they always agree with each other. */
export function tally(r: Result, d: Decisions, proc: Process) {
  const open = r.checks.filter((c) => c.status !== "agree"), agree = r.checks.filter((c) => c.status === "agree");
  const problems = open.filter((c) => c.status === "problem"), asks = open.filter((c) => c.status === "ask");
  const left = open.filter((c) => !d[c.id]), held = open.filter((c) => d[c.id] === "hold"), passed = open.filter((c) => d[c.id] === "pass");
  const add = (l: Check[]) => Math.round(l.reduce((n, c) => n + (c.amount || 0), 0) * 100) / 100;
  const total = proc.pay && r.pay.length ? Math.round(r.pay.reduce((n, p) => n + (numbersIn(r.pages[p.page].lines[p.line].text).at(-1) || 0), 0) * 100) / 100 : null;
  const standing = add([...held, ...left]);
  return { open, agree, problems, asks, left, held, passed, money: standing, all: add(open), heldMoney: add(held), total, payNow: total === null ? null : Math.round((total - standing) * 100) / 100, done: left.length === 0 };
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export function headline(t: Tally, proc: Process): { big: string | null; rest: string; sub: string } {
  const word = proc.money || "in question";
  if (!t.open.length && !t.agree.length) return { big: null, rest: "There was nothing to check", sub: "We couldn't match anything on these papers to this job. Check that they're the right ones, or add the ones that are missing." };
  if (!t.open.length) return { big: null, rest: "Everything it checked agrees", sub: `${count(t.agree.length, "thing", "things")} checked, and nothing to settle.` };
  if (t.done) {
    if (!t.held.length) return { big: null, rest: "You let it all through", sub: t.total !== null ? `Pay ${dollars(t.total)}.` : "Nothing is held, so there's no message to send." };
    return { big: t.heldMoney ? dollars(t.heldMoney) : null, rest: t.heldMoney ? word : `${count(t.held.length, "thing", "things")} to follow up`, sub: `${t.passed.length ? `You held ${t.held.length} and let ${t.passed.length} through.` : "That's everything decided."}${t.payNow !== null ? ` Pay ${dollars(t.payNow)} now.` : ""}` };
  }
  const parts = [t.problems.length && count(t.problems.length, "thing to settle", "things to settle"), t.asks.length && count(t.asks.length, "to look at yourself", "to look at yourself"), t.agree.length && count(t.agree.length, "that agrees", "that agree")].filter(Boolean) as string[];
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0];
  if (t.money) return { big: dollars(t.money), rest: word, sub: `${list}.${t.payNow !== null ? ` That leaves ${dollars(t.payNow)} to pay now.` : ""}` };
  return { big: null, rest: t.problems.length ? count(t.problems.length, "thing to settle", "things to settle") : count(t.asks.length, "thing to look at yourself", "things to look at yourself"), sub: parts.length > 1 ? `${parts.slice(t.problems.length ? 1 : 1).join(" and ")}.`.replace(/^(\d+) that agrees?\.$/, (_, n) => `The other ${n} ${n === "1" ? "agrees" : "agree"}.`) : "" };
}

/** The jobs that have something held. Each one gets its own message. */
export const jobsHeld = (t: Tally) => [...new Set(t.held.map((c) => c.about))];
export const noteFor = (r: Result, about: string) => r.notes.find((n) => (n.about || "") === about) ?? r.notes[0] ?? { to: "", subject: "A few things to check", open: "We checked your papers and found a few things to settle:", close: "Please let us know how you'd like to fix these." };

/** The message to send for one job, written from what's been held. */
export function letter(r: Result, t: Tally, about = jobsHeld(t)[0]): string {
  const held = t.held.filter((c) => c.about === about), note = noteFor(r, about ?? "");
  if (!held.length) return "";
  const pay = t.done && r.pay.length === 1 && t.payNow !== null && t.payNow > 0 ? `\n\nWe can pay ${dollars(t.payNow)} now, and the rest once this is settled.` : "";
  return `Subject: ${note.subject}\n\nHello${!note.to || /^the /.test(note.to) ? "" : ` ${note.to}`},\n\n${note.open}\n\n${held.map((c, i) => `${i + 1}. ${c.ask}`).join("\n")}${pay}\n\n${note.close}\n\nThank you,\n[your name]`;
}
