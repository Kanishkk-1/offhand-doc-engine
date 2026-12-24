// npm test: checks the proof check and the number comparison with the cases the live scoring turned up. No AI is called.
import path from "path";
import { registerHooks } from "module";
const root = path.resolve(import.meta.dirname, "..");
registerHooks({ resolve(s, c, n) { if (s.startsWith("@/")) s = "file://" + path.join(root, s.slice(2)); if (/^(\.|file:)/.test(s) && !/\.(mjs|js|ts|tsx|json)$/.test(s)) s += ".ts"; return n(s, c); } });
const { prove } = await import(root + "/lib/proof.ts");
const { evalSum } = await import(root + "/lib/sum.mjs");
const page = (id, lines) => ({ id, name: id, src: null, w: 1, h: 1, kind: "", from: "", number: "", date: "", lines: lines.map((l) => (typeof l === "string" ? { text: l, box: null } : { box: null, ...l })) });
const pages = [
  page("A", ["2. Ductwork | 58,000 | 34,800 | 17,400 | 0 | 52,200 | 90 % | 5,800", "Retainage, 10 % | -$13,760.00", { text: "Detention | Hours waiting at delivery | 2 | 75.00 | 150.00", unsure: "We read this line more than once and got different numbers: 3 and 8.", shaky: [3] }, { text: "CE-22 | 120 | 1.92 | 230.40", unsure: "We read this line more than once and got different numbers: 1.92 and 1.82.", shaky: [1.92] }]),
  page("B", ["2 | Ductwork | 58,000 | 80 % done", "Open claims, Castlebay", "CE-22 | 96 shipped", "CE-22 | 120 | 1.84"]),
];
let bad = 0;
const is = (what, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log(ok ? "ok  " : "FAIL", what, ok ? "" : `got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`); };
const raw = (o) => ({ title: "T", status: "problem", about: "", say: "That's {sum}.", value: "", sum: "", ask: "a", at: [], ...o });

is("percentages in a sum", evalSum("(52200-58000*80%)*90%"), 5220);
is("x as times", evalSum("40 x (44.00-41.20)"), 112);
is("rubbish is refused", evalSum("40 apples"), null);
is("letters can't sneak in", evalSum("process.exit(1)"), null);

let c = prove(raw({ sum: "(52200-58000*80%)*90%", at: [{ line: "A1", says: "90 % billed" }, { line: "B1", says: "80 % done" }] }), pages, "1");
is("retainage sum is kept", [c.status, c.amount, c.say], ["problem", 5220, "That's $5,220.00."]);

c = prove(raw({ sum: "", say: "It isn't on your list.", at: [{ line: "B2", says: "no BW-11460 on it" }] }), pages, "2");
is("a loose quote shows the line itself", [c.status, c.at[0].says], ["problem", "Open claims, Castlebay"]);

c = prove(raw({ sum: "(120*1.84)-(96*1.84)", at: [{ line: "B4", says: "120 at 1.84" }] }), pages, "3");
is("a figure on another line joins the proof", [c.status, c.amount, c.at.length, c.at[1].says], ["problem", 44.16, 2, "CE-22, 96 shipped"]);

c = prove(raw({ sum: "2*75.00", at: [{ line: "A3", says: "2 at 75.00" }] }), pages, "4");
is("a doubt about another figure doesn't matter", [c.status, c.amount], ["problem", 150]);
c = prove(raw({ sum: "120*1.92-96*1.84", at: [{ line: "A4", says: "120 at 1.92" }, { line: "B4", says: "1.84" }] }), pages, "5");
is("a doubt about a figure it uses becomes a question", [c.status, !!c.doubt], ["ask", true]);

c = prove(raw({ sum: "9999*5", at: [{ line: "A1", says: "9999" }] }), pages, "6");
is("an invented figure is still caught", [c.status, c.amount], ["ask", null]);
c = prove(raw({ say: "They owe you $8,888.00.", at: [{ line: "A1", says: "Ductwork" }] }), pages, "7");
is("an invented amount in the sentence is caught", c.status, "ask");
c = prove(raw({ say: "Wrong.", at: [{ line: "Z9", says: "x" }] }), pages, "8");
is("a line that doesn't exist is caught", c.status, "ask");
console.log(bad ? `${bad} failed` : "all passed");
process.exit(bad ? 1 : 0);
