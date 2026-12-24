"use client";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import type { Box, Industry } from "@/lib/types";
import { Level, Pen } from "./bits";

export type Cover = { src: string; w: number; h: number; box: Box | null; back: string | null };
export const Marked = ({ text, mark }: { text: string; mark: string }) => { const i = text.indexOf(mark); return i < 0 ? <>{text}</> : <>{text.slice(0, i)}<em>{mark}</em>{text.slice(i + mark.length)}</>; };

/** The stack of folders. One is open at a time. */
export function Folders({ industries, covers }: { industries: Industry[]; covers: Record<string, Cover> }) {
  const [open, setOpen] = useState(industries[0]?.id);
  return (
    <div className="folders">
      {industries.map((ind, i) => {
        const on = open === ind.id, c = covers[ind.id];
        return (
          <section key={ind.id} className={`folder${on ? " open" : ""}`} style={{ "--t": ind.tint, "--s": ind.shade, "--i": i } as CSSProperties}>
            <h2><button type="button" className="tab" aria-expanded={on} aria-controls={`f-${ind.id}`} onClick={() => setOpen(on ? "" : ind.id)}><span>{ind.name}</span></button></h2>
            <div className="body" id={`f-${ind.id}`} onClick={() => !on && setOpen(ind.id)}>
              <div className="slide" inert={!on}>
                <div className="inside">
                  <div className="pitch">
                    {c && <div className="cover" aria-hidden="true">
                      {/* eslint-disable @next/next/no-img-element */}
                      {c.back && <img className="under" src={c.back} alt="" loading="lazy" />}
                      <div className="front"><div className="whole"><img src={c.src} alt="" width={c.w} height={c.h} loading={i ? "lazy" : "eager"} />{on && c.box && <Pen box={c.box} delay={450} />}</div></div>
                    </div>}
                    <h3><Marked text={ind.headline} mark={ind.mark} /></h3>
                    <p>{ind.for}</p>
                    <Link className="btn blue" href={`/${ind.id}`}>Open the {ind.name.toLowerCase()} page</Link>
                  </div>
                  <Jobs ind={ind} />
                </div>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function Jobs({ ind }: { ind: Industry }) {
  return (
    <div className="jobs">
      <div className="row head" aria-hidden="true"><span>Job</span><span>Checked against</span><span>You get</span><span /></div>
      {ind.processes.map((p) => (
        <Link key={p.id} className="row" href={`/${ind.id}/${p.id}`}>
          <b>{p.name}</b><span>{p.against}</span><span className="get">{p.get}</span><Level n={p.level} />
        </Link>
      ))}
    </div>
  );
}
