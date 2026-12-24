"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { INDUSTRIES } from "@/lib/catalogue";
import { Level } from "./bits";

const ALL = INDUSTRIES.flatMap((ind) => ind.processes.map((p) => ({ ind, p, hay: [ind.name, ind.for, p.name, p.in, p.against, p.get, p.question, p.promise, ...p.papers.map((d) => d.as)].join(" ").toLowerCase() })));

export function Search() {
  const [q, setQ] = useState("");
  const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  const hits = useMemo(() => (words.length ? ALL.map((a) => ({ ...a, n: words.filter((w) => a.hay.includes(w.replace(/s$/, ""))).length + (a.p.name.toLowerCase().includes(words[0]) ? 0.5 : 0) })).filter((a) => a.n >= words.length).sort((a, b) => b.n - a.n) : []), [q]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="search">
      <label htmlFor="q">Find a job by its paper or its problem</label>
      <input id="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Freight bill, insurance certificate, batch record..." autoComplete="off" />
      {words.length > 0 && (
        <div className="hits" role="region" aria-label="Search results" aria-live="polite">
          {hits.slice(0, 7).map(({ ind, p }) => <Link key={ind.id + p.id} href={`/${ind.id}/${p.id}`} style={{ "--t": ind.tint } as React.CSSProperties}><i />{p.name}<small>{ind.name}</small><Level n={p.level} /></Link>)}
          {!hits.length && <p>Nothing matches that yet. <a href="#talk">Tell us what you need</a> and we&apos;ll take a look.</p>}
        </div>
      )}
    </div>
  );
}
