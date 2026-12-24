import type { Industry, Process, Result } from "./types";
import type { Decisions, Tally } from "./outcome";

/** Every line that was checked, as an Excel file. */
export async function saveExcel(r: Result, d: Decisions, t: Tally, ind: Industry, proc: Process) {
  const { default: write } = await import("write-excel-file/browser");
  const head = (v: string) => ({ value: v, type: String, fontWeight: "bold" as const, backgroundColor: "#0B1F4B", textColor: "#FFFFFF" });
  const text = (v: string) => ({ value: v, type: String, wrap: true });
  const said = (c: (typeof r.checks)[number]) => (c.status === "agree" ? "Agrees" : d[c.id] === "hold" ? "Held" : d[c.id] === "pass" ? "Let through" : "Not decided");
  const rows = [
    ["What was checked", "Result", "What we found", "Amount", "The sum", "Proof", "Your decision"].map(head),
    ...r.checks.map((c) => [text(c.title), text({ problem: "Problem", ask: "Look at this", agree: "Agrees" }[c.status]), text(c.status === "agree" ? c.value : c.say), c.amount ? { value: c.amount, type: Number, format: "$#,##0.00" } : text(""), text(c.sum || ""), text(c.at.map((a) => `${r.pages[a.page].kind || r.pages[a.page].name}: ${r.pages[a.page].lines[a.line].text}`).join("\n")), text(said(c))]),
  ];
  const facts = [[head("Detail"), head("Value")], [text("Job"), text(`${proc.name}, ${ind.name}`)], [text("Reading"), text(r.live ? "Live" : "Saved answer for a sample")], ...r.entry.map(([k, v]) => [text(k), text(v)]), ...(t.payNow !== null && t.done ? [[text("Pay now"), { value: t.payNow, type: Number, format: "$#,##0.00" }], [text("Held back"), { value: t.heldMoney, type: Number, format: "$#,##0.00" }]] : [])];
  await write([
    { data: rows, sheet: "Every line", columns: [28, 14, 52, 14, 26, 60, 16].map((width) => ({ width })), stickyRowsCount: 1 },
    { data: facts, sheet: "Summary", columns: [{ width: 26 }, { width: 46 }] },
  ] as never).toFile(`offhand-${proc.id}.xlsx`);
}
