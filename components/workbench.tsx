"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ACCEPT, docsOf, inputsOf, LIMITS, openFile, savedResult, type Input } from "@/lib/intake";
import { tally, headline, type Decisions } from "@/lib/outcome";
import { EngineError, runEngine } from "@/lib/run";
import type { Check, Industry, Page, Process, Result, SampleData, SetName } from "@/lib/types";
import { Board, type Progress } from "./board";
import { Contact } from "./contact";
import { Results } from "./results";
import { Worth } from "./worth";

const SETS: { id: SetName; name: string; text: string }[] = [
  { id: "typical", name: "A typical job", text: "The mistakes a busy person misses" },
  { id: "messy", name: "A messy one", text: "Phone photos, creases and pen" },
  { id: "clean", name: "Nothing wrong", text: "It should leave this one alone" },
  { id: "pile", name: "The whole pile", text: "Two jobs mixed together" },
];
type Phase = "desk" | "running" | "done";

export function Workbench({ ind, proc, data }: { ind: Industry; proc: Process; data: SampleData }) {
  const [set, setSet] = useState<SetName | "own">("typical");
  const [own, setOwn] = useState<Input[]>([]);
  const [rule, setRule] = useState("");
  const [phase, setPhase] = useState<Phase>("desk");
  const [progress, setProgress] = useState<Record<number, Progress>>({});
  const [checks, setChecks] = useState<Check[]>([]);
  const [pages, setPages] = useState<Page[] | null>(null);
  const [judging, setJudging] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [d, setD] = useState<Decisions>({});
  const [error, setError] = useState<{ message: string; saved?: boolean } | null>(null);
  const [notice, setNotice] = useState("");
  const [live, setLive] = useState<boolean | null>(null);
  const [zoom, setZoom] = useState<number | null>(null);
  const [saving, setSaving] = useState("");
  const [over, setOver] = useState(false);
  const [opening, setOpening] = useState(false);
  const stop = useRef<AbortController | null>(null), desk = useRef<HTMLDivElement>(null), dialog = useRef<HTMLDialogElement>(null);

  const inputs = useMemo(() => (set === "own" ? own : inputsOf(data, set)), [set, own, data]);
  const t = useMemo(() => (result ? tally(result, d, proc) : null), [result, d, proc]);
  const canOwn = ind.ownFiles !== false;

  useEffect(() => { fetch("/api/status").then((r) => r.json()).then((s) => setLive(s.live)).catch(() => setLive(false)); return () => stop.current?.abort(); }, []);
  useEffect(() => { const el = dialog.current; if (zoom !== null && el && !el.open) el.showModal(); }, [zoom]);

  function clear() { stop.current?.abort(); setPhase("desk"); setProgress({}); setChecks([]); setPages(null); setJudging(false); setResult(null); setD({}); setError(null); setNotice(""); }
  function choose(s: SetName | "own") { clear(); setSet(s); }

  async function add(list: FileList | File[]) {
    setError(null); setOpening(true);
    const files = [...list], got: Input[] = [], bad: string[] = [];
    if (files.length > LIMITS.files) bad.push(`You can add up to ${LIMITS.files} files at a time.`);
    if (files.reduce((n, f) => n + f.size, 0) > LIMITS.bytes) bad.push("That's more than 25 MB. Try fewer files.");
    else for (const f of files.slice(0, LIMITS.files)) try { got.push(...(await openFile(f))); } catch (e) { bad.push(e instanceof Error ? e.message : `${f.name} couldn't be opened.`); }
    const all = [...own, ...got];
    if (all.length > LIMITS.pages) bad.push(`Only the first ${LIMITS.pages} pages were added.`);
    setOwn(all.slice(0, LIMITS.pages)); setOpening(false);
    if (bad.length) setError({ message: bad.join(" ") });
  }

  function finish(r: Result) {
    setResult(r); setPhase("done"); setJudging(false);
    requestAnimationFrame(() => {
      const el = document.getElementById("verdict");
      el?.focus({ preventScroll: true });
      const top = el?.getBoundingClientRect().top ?? 0;
      if (top > innerHeight * 0.55 || top < 0) el?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    });
  }
  const wait = (n: number) => new Promise((r) => setTimeout(r, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : n));

  /** Shows our answer key for a sample. The page always says that it's saved, not live. */
  async function showSaved(why = "") {
    if (set === "own") return;
    const r = savedResult(data, set), ctl = new AbortController();
    stop.current?.abort(); stop.current = ctl;
    setError(null); setNotice(why); setPhase("running"); setProgress({}); setPages(r.pages); setJudging(true); setChecks([]);
    const show = r.checks.filter((c) => c.at.length > 1);
    for (let i = 1; i <= show.length && !ctl.signal.aborted; i++) { setChecks(show.slice(0, i)); await wait(Math.min(220, 1600 / show.length)); }
    await wait(500);
    if (!ctl.signal.aborted) finish(r);
  }

  async function run() {
    setResult(null); setD({}); setChecks([]); setError(null); setNotice("");
    if (!live) { if (set === "own") setError({ message: "Reading your own papers isn't switched on for this site yet. Send us a message below and we'll run them for you." }); else await showSaved(); return; }
    const ctl = new AbortController();
    stop.current?.abort(); stop.current = ctl;
    setPhase("running"); setJudging(false); setPages(null);
    setProgress(Object.fromEntries(inputs.map((_, i) => [i, { state: "waiting", lines: [], doubled: 0, differ: 0 } as Progress])));
    const got: Page[] = new Array(inputs.length);
    const upd = (i: number, p: Partial<Progress>) => !ctl.signal.aborted && setProgress((x) => ({ ...x, [i]: { ...x[i], ...p } }));
    if (innerWidth < 900) desk.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    try {
      const r = await runEngine(ind, proc, inputs, rule, {
        reading: (i) => upd(i, { state: "reading" }),
        lines: (i, lines) => upd(i, { lines }),
        read: (i, p) => { got[i] = p; upd(i, { state: "read", lines: p.lines, kind: set === "own" ? p.kind : undefined }); },
        doubled: (i, doubled, differ) => upd(i, { doubled, differ }),
        judging: () => { if (!ctl.signal.aborted) { setPages([...got]); setJudging(true); } },
        checks: (c) => !ctl.signal.aborted && setChecks(c),
      }, ctl.signal);
      if (ctl.signal.aborted) return;
      setPages(r.pages); setChecks(r.checks); await wait(700);
      if (!ctl.signal.aborted) finish(r);
    } catch (e) {
      if (ctl.signal.aborted) return;
      const err = e instanceof EngineError ? e : new EngineError("failed", "Something went wrong. Please try again.");
      if (set !== "own" && err.code === "setup") { setLive(false); await showSaved("Live reading isn't switched on yet, so this is our saved answer for the sample."); return; }
      setPhase("desk"); setProgress({}); setJudging(false); setPages(null); setChecks([]); setError({ message: err.message, saved: set !== "own" });
    }
  }

  const P = Object.values(progress), linesRead = P.reduce((n, p) => n + p.lines.length, 0), readCount = P.filter((p) => p.state === "read").length, twice = P.reduce((n, p) => n + p.doubled, 0);
  const found = checks.filter((c) => c.status !== "agree").length, agreed = checks.length - found;
  const zoomed = zoom !== null ? inputs[zoom] : null;
  const h = t ? headline(t, proc) : null;
  return (
    <>
      <section className="desk" id="desk" ref={desk} data-phase={phase}><div className="in">
        {phase !== "done" && (
          <div className="sets" role="group" aria-label="Which papers to use">
            {SETS.map((s) => <button key={s.id} type="button" aria-pressed={set === s.id} disabled={phase === "running"} onClick={() => choose(s.id)}><span className="thumbs" aria-hidden="true">{docsOf(data, s.id).slice(0, 3).map(({ doc }) => <span key={doc.file} style={{ backgroundImage: `url(/papers/${doc.file}.webp)` }} />)}</span><b>{s.name}</b><small>{s.text}</small></button>)}
            <button type="button" className="mine" aria-pressed={set === "own"} disabled={phase === "running"} onClick={() => choose("own")}><span className="thumbs plus" aria-hidden="true">+</span><b>Your own papers</b><small>{canOwn ? "PDF, photo, Word or Excel" : "Not for patient records yet"}</small></button>
          </div>
        )}
        {error && <div className="oops" role="alert"><p>{error.message}</p>{error.saved && <><button type="button" className="btn dark" onClick={run}>Try again</button><button type="button" className="btn line" onClick={() => showSaved("The live reading didn't finish, so this is our saved answer for the sample.")}>Show the saved answer</button></>}</div>}
        {notice && phase === "done" && <p className="notice">{notice}</p>}

        {phase !== "done" && set === "own" && (canOwn ? (
          <div className={`drop${over ? " over" : ""}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}>
            <h2>{own.length ? "Add more papers" : "Drop your papers here"}</h2>
            <p>This job works best with: {proc.papers.map((x) => x.as.replace(/^Your /, "your ").toLowerCase()).join(", ")}.</p>
            <div className="btns"><label className="btn dark pick">{opening ? "Opening..." : "Choose files"}<input type="file" multiple accept={ACCEPT} disabled={phase === "running"} onChange={(e) => { if (e.target.files?.length) add(e.target.files); e.target.value = ""; }} /></label><label className="btn line pick phone">Take a photo<input type="file" accept="image/*" capture="environment" disabled={phase === "running"} onChange={(e) => { if (e.target.files?.length) add(e.target.files); e.target.value = ""; }} /></label></div>
            <small>Up to {LIMITS.files} files and {LIMITS.pages} pages. We don&apos;t keep a copy. The AI company that reads them may keep one for up to 30 days. Please cover ID and bank numbers, and don&apos;t send patient records.</small>
          </div>
        ) : <div className="drop"><h2>Samples only for now</h2><p>Patient records need a signed health-data agreement before anyone can send them. Try the sample papers, or send us a message and we&apos;ll set it up with you.</p><a className="btn dark" href="#talk">Talk to us</a></div>)}

        {phase !== "done" && inputs.length > 0 && <>
          <div className="act">
            {phase === "desk" ? <>
              <button type="button" className="go" onClick={run} disabled={live === null || opening}>Check these papers</button>
              <p>{live === false && set !== "own" ? "Live reading is off right now, so you'll see our saved answer for this sample." : `It reads every line on ${inputs.length === 1 ? "this page" : `these ${inputs.length} pages`}, checks the numbers twice and shows its proof.`}</p>
              <details className="rule"><summary>Add a rule of your own</summary><label htmlFor="rule">Anything we should know about how you work?</label><textarea id="rule" rows={2} maxLength={1500} value={rule} onChange={(e) => setRule(e.target.value)} placeholder="For example: we never accept Net 15, or treat a $5 difference as fine." />{live === false && <small>This is used in live readings only.</small>}</details>
            </> : (
              <ol className="steps" aria-live="polite">
                {P.length > 0 && <>
                  <li className={readCount === P.length ? "ok" : "now"}><b>Reading</b><span>{linesRead} lines on {readCount} of {P.length} pages</span></li>
                  <li className={judging ? "ok" : twice ? "now" : ""}><b>Reading numbers again</b><span>{twice ? `${twice} lines checked twice` : "Next"}</span></li>
                </>}
                <li className={judging ? "now" : ""}><b>{P.length ? "Matching and judging" : "Opening the saved answer"}</b><span>{judging && checks.length ? `${found} to look at, ${agreed} ${agreed === 1 ? "agrees" : "agree"}` : judging ? "Comparing the papers" : "Next"}</span></li>
                <li className="stopit"><button type="button" className="txt" onClick={clear}>Stop</button></li>
              </ol>
            )}
          </div>
          <Board key={set} inputs={inputs} progress={progress} checks={checks} pages={pages} judging={judging} onOpen={setZoom} onRemove={set === "own" && phase === "desk" ? (i) => setOwn(own.filter((_, k) => k !== i)) : undefined} />
        </>}

        {phase === "done" && result && t && <>
          <div className="act again"><button type="button" className="btn line" onClick={clear}>Choose other papers</button><button type="button" className="btn line" onClick={run}>Run it again</button></div>
          <Results key={result.live + set} r={result} ind={ind} proc={proc} d={d} setD={setD} t={t} openPaper={setZoom} />
        </>}
      </div></section>
      <Worth proc={proc} ms={result?.live ? result.ms : null} onChange={setSaving} />
      <Contact title="Want this done for you every day?" text="See everything here for free. When you want the report kept, or this whole job taken off your desk, tell us where to reach you."
        lead={{ industry: ind.name, process: proc.name, files: set === "own" ? `${own.length} of their own pages` : `Sample: ${SETS.find((s) => s.id === set)!.name}`, found: h && t ? `${h.big ? `${h.big} ` : ""}${h.rest}` : undefined, saving: saving || undefined }} />
      <dialog ref={dialog} className="zoom" aria-label="The paper up close" onClose={() => setZoom(null)} onClick={() => dialog.current?.close()}>
        {zoomed && (zoomed.src ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={zoomed.src} alt={zoomed.name} /> : <pre>{zoomed.rows?.join("\n")}</pre>)}
        <button type="button" className="x" aria-label="Close">×</button>
      </dialog>
    </>
  );
}
