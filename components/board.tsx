"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Input } from "@/lib/intake";
import type { Check, Line, Page } from "@/lib/types";
import { Pen, place } from "./bits";

export type Progress = { state: "waiting" | "reading" | "read"; lines: Line[]; doubled: number; differ: number; kind?: string };

/** The desk with every paper on it. Lines light up as they're copied, and matches are joined as they're found. */
export function Board({ inputs, progress, checks, pages, judging, onOpen, onRemove }: {
  inputs: Input[]; progress: Record<number, Progress>; checks: Check[]; pages: Page[] | null; judging: boolean; onOpen: (i: number) => void; onRemove?: (i: number) => void;
}) {
  const board = useRef<HTMLDivElement>(null);
  const [wires, setWires] = useState<{ d: string; tone: string; id: string }[]>([]);
  const linked = checks.filter((c) => c.at.length > 1).slice(-14);

  useLayoutEffect(() => {
    const draw = () => {
      const el = board.current;
      if (!el || !pages || !linked.length) return setWires([]);
      const R = el.getBoundingClientRect();
      const mid = (page: number, line: number, side: "l" | "r") => {
        const img = el.querySelector<HTMLElement>(`[data-page="${page}"] .sheet`), box = pages[page]?.lines[line]?.box;
        if (!img || !box) return null;
        const r = img.getBoundingClientRect();
        return [r.left - R.left + el.scrollLeft + r.width * (side === "r" ? box[0] + box[2] : box[0]), r.top - R.top + r.height * (box[1] + box[3] / 2)] as const;
      };
      setWires(linked.flatMap((c) => c.at.slice(1).flatMap((b, k) => {
        const a = c.at[0], flip = b.page < a.page, p = mid(a.page, a.line, flip ? "l" : "r"), q = mid(b.page, b.line, flip ? "r" : "l");
        if (!p || !q || a.page === b.page) return [];
        const dx = Math.max(30, Math.abs(q[0] - p[0]) / 2) * (flip ? -1 : 1);
        return [{ id: `${c.id}-${k}`, tone: c.status, d: `M${p[0].toFixed(1)} ${p[1].toFixed(1)}C${(p[0] + dx).toFixed(1)} ${p[1].toFixed(1)} ${(q[0] - dx).toFixed(1)} ${q[1].toFixed(1)} ${q[0].toFixed(1)} ${q[1].toFixed(1)}` }];
      })));
    };
    draw();
    addEventListener("resize", draw);
    return () => removeEventListener("resize", draw);
  }, [checks, pages]); // eslint-disable-line react-hooks/exhaustive-deps

  // On a phone, follow the paper that's being read.
  const now = Object.entries(progress).find(([, p]) => p.state === "reading")?.[0];
  useEffect(() => {
    const el = board.current, card = now !== undefined ? el?.querySelector<HTMLElement>(`[data-page="${now}"]`) : null;
    if (el && card && el.scrollWidth > el.clientWidth + 8) el.scrollTo({ left: card.offsetLeft - 16, behavior: "smooth" });
  }, [now]);

  const marks = (i: number) => checks.flatMap((c) => c.at.filter((a) => a.page === i).map((a) => ({ c, line: pages?.[i]?.lines[a.line] }))).filter((m) => m.line?.box);
  return (
    <div className={`board n${Math.min(inputs.length, 4)}${judging ? " judging" : ""}`} ref={board}>
      {inputs.map((p, i) => {
        const g = progress[i];
        return (
          <figure key={p.key} data-page={i} className={g?.state} style={{ "--i": i } as React.CSSProperties}>
            <figcaption>{g?.kind || p.name}</figcaption>
            <button type="button" className="sheet" onClick={() => onOpen(i)} aria-label={`Look at ${p.name} up close`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.src ? <img src={p.src} width={p.w} height={p.h} alt="" /> : <span className="words">{p.rows?.slice(0, 26).join("\n")}</span>}
              {g && !judging && g.lines.map((l, k) => l.box && <i key={k} className="lit" style={place(l.box, 0.003)} />)}
              {judging && marks(i).map((m, k) => m.c.status === "problem" ? <Pen key={k} box={m.line!.box!} /> : <i key={k} className={`lit ${m.c.status}`} style={place(m.line!.box!, 0.003)} />)}
              {g?.state === "reading" && <span className="scan" />}
            </button>
            {onRemove && !g && <button type="button" className="x" onClick={() => onRemove(i)} aria-label={`Remove ${p.name}`}>×</button>}
            {g && <small className="tally">{g.state === "waiting" ? "Waiting" : g.state === "reading" ? (g.lines.length ? `${g.lines.length} lines` : "Opening") : g.doubled ? `${g.lines.length} lines, ${g.doubled} checked twice` : `${g.lines.length} lines`}</small>}
          </figure>
        );
      })}
      <svg className="wires" aria-hidden="true">{wires.map((w) => <path key={w.id} className={w.tone} d={w.d} pathLength={1} />)}</svg>
    </div>
  );
}
