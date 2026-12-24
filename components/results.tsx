"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { saveExcel } from "@/lib/export";
import { headline, jobsHeld, letter, noteFor, type Decisions, type Tally } from "@/lib/outcome";
import { dollars } from "@/lib/sum.mjs";
import type { Check, Decision, Industry, Process, Result } from "@/lib/types";
import { Pen, place, Strip } from "./bits";

export const seconds = (ms: number) => { const n = Math.max(1, Math.round(ms / 1000)); return `${n} second${n === 1 ? "" : "s"}`; };

/** Counts up to the real figure. */
function Money({ value }: { value: string }) {
  const el = useRef<HTMLElement>(null), from = useRef(0);
  useEffect(() => {
    const to = Number(value.replace(/[$,]/g, "")), start = from.current, t0 = performance.now();
    from.current = to;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !el.current) return;
    let id = 0;
    const step = (t: number) => { const k = Math.min(1, (t - t0) / 900), e = 1 - (1 - k) ** 3; if (el.current) el.current.textContent = k === 1 ? value : dollars(start + (to - start) * e); if (k < 1) id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [value]);
  return <b ref={el}>{value}</b>;
}

function Viewer({ r, page, setPage, focus, open }: { r: Result; page: number; setPage: (n: number) => void; focus: Check | null; open: (n: number) => void }) {
  const p = r.pages[page];
  const marks = r.checks.filter((c) => c.status !== "agree").flatMap((c) => c.at.filter((a) => a.page === page).map((a) => ({ c, box: p.lines[a.line].box, line: a.line })));
  const here = focus?.at.filter((a) => a.page === page) ?? [];
  return (
    <div className="viewer">
      <div className="tabs" role="tablist" aria-label="Papers">{r.pages.map((x, i) => <button key={x.id} type="button" role="tab" aria-selected={i === page} onClick={() => setPage(i)}>{x.name}</button>)}</div>
      <p className="who">{[p.from, p.kind !== p.name ? p.kind : "", p.number, p.date].filter(Boolean).join(", ")}</p>
      <button type="button" className="sheet" onClick={() => open(page)} aria-label="Look at this paper up close">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {p.src ? <img src={p.src} width={p.w} height={p.h} alt={`${p.name}, from ${p.from || "you"}`} /> : <span className="words">{p.lines.map((l, i) => <span key={i} className={here.some((a) => a.line === i) ? "now" : marks.some((m) => m.line === i) ? "was" : ""}>{l.text}{"\n"}</span>)}</span>}
        {marks.map((m, i) => m.box && <i key={i} className="lit problem" style={place(m.box, 0.003)} />)}
        {here.map((a) => p.lines[a.line].box && <Pen key={`${focus!.id}${a.line}`} box={p.lines[a.line].box!} />)}
      </button>
    </div>
  );
}

function Finding({ c, i, r, proc, decided, decide, look, on }: { c: Check; i: number; r: Result; proc: Process; decided?: Decision; decide: (d?: Decision) => void; look: (page: number) => void; on: boolean }) {
  const [hold, pass] = c.status === "ask" ? ["Something's wrong", "It's fine"] : proc.verbs;
  return (
    <article className={`card ${c.status}${decided ? " done" : ""}${on ? " on" : ""}`} style={{ "--i": i } as React.CSSProperties} onMouseEnter={() => look(c.at[0]?.page ?? 0)} id={`c-${c.id}`}>
      <h3><span>{c.title}{c.about && <small>{c.about}</small>}</span>{c.amount ? <b>{dollars(c.amount)}</b> : null}</h3>
      <p>{c.say}</p>
      {c.doubt && <p className="doubt">{c.doubt} Please look at it yourself.</p>}
      {!decided && c.at.length > 0 && <div className="strips">{c.at.map((a, k) => { const p = r.pages[a.page]; return <button key={k} type="button" onClick={() => look(a.page)}><span className="lb"><span>{p.name}</span><b>{a.says}</b></span><Strip page={p} line={p.lines[a.line]} seed={i * 7 + k + 1} /></button>; })}</div>}
      {c.sum && /[+*/-]/.test(c.sum) && c.amount !== null && !decided && <p className="sum">{c.sum.replace(/\*/g, " × ").replace(/([+/])/g, " $1 ").replace(/(?<=[\d)])-/g, " − ")} = {dollars(c.amount)}</p>}
      <div className="do">{decided ? <><span className={`stamp-sm ${decided}`}>{decided === "hold" ? "Held by you" : "Let through by you"}</span><button type="button" className="txt" onClick={() => decide(undefined)}>Change</button></> : <><button type="button" className="btn dark" onClick={() => decide("hold")}>{hold}</button><button type="button" className="btn line" onClick={() => decide("pass")}>{pass}</button></>}</div>
    </article>
  );
}

export function Results({ r, ind, proc, d, setD, t, openPaper }: { r: Result; ind: Industry; proc: Process; d: Decisions; setD: (f: (d: Decisions) => Decisions) => void; t: Tally; openPaper: (i: number) => void }) {
  const first = t.open[0] ?? null;
  const [focus, setFocus] = useState<Check | null>(first);
  const [page, setPage] = useState(first?.at[0]?.page ?? 0);
  const [note, setNote] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const [job, setJob] = useState("");
  const jobs = jobsHeld(t), about = jobs.includes(job) ? job : jobs[0];
  const h = headline(t, proc), text = useMemo(() => letter(r, t, about), [r, t, about]);
  const decide = (c: Check, v?: Decision) => {
    setD((x) => ({ ...x, [c.id]: v })); setNote(null);
    const next = v && t.open.find((x) => x.id !== c.id && !d[x.id]);
    if (next) { setFocus(next); setPage(next.at[0]?.page ?? 0); }
  };
  const tell = (m: string) => { setSaid(m); setTimeout(() => setSaid(""), 3500); };
  const copy = async (v: string, m: string) => { try { await navigator.clipboard.writeText(v); tell(m); } catch { tell("Copying was blocked. Select the text and copy it yourself."); } };
  const body = note ?? text;
  return (
    <>
      <div className="res">
        <Viewer r={r} page={page} setPage={setPage} focus={focus} open={openPaper} />
        <div>
          <div className="verdict" id="verdict" tabIndex={-1}>
            <h2>{h.big && <><Money value={h.big} />{" "}</>}{h.rest}</h2>
            {h.sub && <p>{h.sub}</p>}
            <small>{r.live ? `Read live in ${seconds(r.ms)}.${r.doubled ? ` ${r.doubled} lines with numbers were read twice.` : ""}` : "This is our saved answer for the sample. It isn't a live reading."}{proc.regulated ? " It's a first read. A qualified person still reviews and decides." : ""}</small>
          </div>
          {r.missing.length > 0 && <div className="missing"><h3>We didn&apos;t get everything this job needs</h3><p>{r.missing.join(", ")}. We checked what we could without {r.missing.length === 1 ? "it" : "them"}.</p></div>}
          {t.open.map((c, i) => <Finding key={c.id} c={c} i={i} r={r} proc={proc} decided={d[c.id]} decide={(v) => decide(c, v)} on={focus?.id === c.id} look={(p) => { setFocus(c); setPage(p); }} />)}
          {t.agree.length > 0 && <div className="agree"><h3>These agree</h3><ul>{t.agree.map((c) => <li key={c.id}><button type="button" onClick={() => { setFocus(c); setPage(c.at[0]?.page ?? 0); }}><b>{c.title}</b><span>{c.value}</span></button></li>)}</ul></div>}
          {r.hand.length > 0 && <div className="hand"><h3>Written on the papers by hand</h3>{r.hand.map((x) => <q key={x}>{x}</q>)}</div>}
        </div>
      </div>
      <div className="after">
        <h2>{!t.open.length ? "Nothing to chase" : t.done ? (t.held.length ? "Done. This is ready to send" : "Done. Nothing to chase") : "Decide, and this writes itself"}</h2>
        <p className="lead">{t.left.length ? `${t.left.length} left to decide above. ` : ""}Nothing has been sent, paid or changed. That stays with you.</p>
        <div className="two">
          <div>
            <h3>{jobs.length > 1 ? `${jobs.length} messages, one for each job` : "The message"}</h3>
            {jobs.length > 1 && <div className="who-to">{jobs.map((j) => <button key={j} type="button" aria-pressed={j === about} onClick={() => { setJob(j); setNote(null); }}>{j}</button>)}</div>}
            {body ? <><textarea value={body} onChange={(e) => setNote(e.target.value)} aria-label="The message" rows={16} /><div className="btns"><button type="button" className="btn dark" onClick={() => copy(body, "Copied")}>Copy the message</button><a className="btn line" href={`mailto:?subject=${encodeURIComponent(noteFor(r, about ?? "").subject)}&body=${encodeURIComponent(body.replace(/^Subject:.*\n+/, ""))}`}>Open in email</a></div></> : <p className="none">{t.open.length && !t.done ? "Hold something above, and the message to send appears here." : "Nothing is held, so there's nothing to write."}</p>}
          </div>
          <div>
            <h3>{proc.pay ? "The entry for your accounting software" : "The summary for your file"}</h3>
            <dl className="kv">{r.entry.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}{t.payNow !== null && <><div><dt>Pay now</dt><dd>{t.done ? dollars(t.payNow) : "After you decide"}</dd></div><div><dt>Held back</dt><dd>{dollars(t.heldMoney)}</dd></div></>}{t.payNow === null && t.open.length > 0 && <div><dt>Held</dt><dd>{t.held.length} of {t.open.length}</dd></div>}</dl>
            <div className="btns"><button type="button" className="btn line" onClick={() => saveExcel(r, d, t, ind, proc).then(() => tell("Saved"), () => tell("The file couldn't be made. Please try again."))}>Save as Excel</button><button type="button" className="btn line" onClick={() => print()}>Save as PDF</button></div>
          </div>
        </div>
        <p className="said" role="status">{said}</p>
      </div>
      <Report r={r} d={d} t={t} ind={ind} proc={proc} note={note ?? jobs.map((j) => letter(r, t, j)).join("\n\n\n")} />
    </>
  );
}

/** What prints, or saves as PDF. It's hidden on screen. */
function Report({ r, d, t, ind, proc, note }: { r: Result; d: Decisions; t: Tally; ind: Industry; proc: Process; note: string }) {
  const h = headline(t, proc);
  return (
    <div className="report" aria-hidden="true">
      <p className="rl">Offhand report: {proc.name}, {ind.name}</p>
      <h1>{h.big ? `${h.big} ` : ""}{h.rest}</h1>
      <p>{h.sub} {r.live ? "" : "Saved answer for a sample, not a live reading."}</p>
      {t.open.map((c, i) => <div key={c.id} className="ri"><h2>{c.title}{c.amount ? `, ${dollars(c.amount)}` : ""}</h2><p>{c.say}</p>{c.at.map((a, k) => <div key={k}><small>{r.pages[a.page].name}: {a.says}</small><Strip page={r.pages[a.page]} line={r.pages[a.page].lines[a.line]} seed={i * 7 + k + 1} /></div>)}<p><b>Decision: {d[c.id] === "hold" ? "held" : d[c.id] === "pass" ? "let through" : "not decided"}</b></p></div>)}
      {t.agree.length > 0 && <><h2>These agree</h2><ul>{t.agree.map((c) => <li key={c.id}>{c.title}: {c.value}</li>)}</ul></>}
      {note && <><h2>The message</h2><pre>{note}</pre></>}
    </div>
  );
}
