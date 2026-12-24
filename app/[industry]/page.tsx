import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { Contact } from "@/components/contact";
import { Marked } from "@/components/folders";
import { INDUSTRIES, LEVELS } from "@/lib/catalogue";
import { coverOf } from "@/lib/server/samples";

type P = { params: Promise<{ industry: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => INDUSTRIES.map((i) => ({ industry: i.id }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { industry } = await params, ind = INDUSTRIES.find((i) => i.id === industry);
  return ind ? { title: ind.name, description: `${ind.headline} ${ind.for} ${ind.processes.length} jobs you can try on sample papers.` } : {};
}

export default async function Page({ params }: P) {
  const { industry } = await params, ind = INDUSTRIES.find((i) => i.id === industry);
  if (!ind) notFound();
  return (
    <div style={{ "--t": ind.tint, "--s": ind.shade } as CSSProperties}>
      <section className="ind-top"><div className="in">
        <Link className="back" href="/">All trades</Link>
        <h1><Marked text={ind.headline} mark={ind.mark} /></h1>
        <p className="lead">{ind.for}</p>
      </div></section>
      <section className="ind-jobs"><div className="in">
        {([1, 2, 3] as const).map((n) => (
          <div key={n} className="tier">
            <h2>{LEVELS[n]}<small>{["", "Minutes each, all day long", "The ones that need two or three papers", "The ones that take hours or days"][n]}</small></h2>
            <div className="cards">
              {ind.processes.filter((p) => p.level === n).map((p) => {
                const c = coverOf(ind.id, p.id);
                return (
                  <Link key={p.id} className="job" href={`/${ind.id}/${p.id}`}>
                    <span className="pic">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={c.src} alt="" loading="lazy" /></span>
                    <span className="txt"><b>{p.name}</b><span>{p.promise}</span><dl><dt>Comes in</dt><dd>{p.in}</dd><dt>Checked against</dt><dd>{p.against}</dd><dt>You get</dt><dd>{p.get}</dd></dl></span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div></section>
      <Contact lead={{ industry: ind.name }} />
    </div>
  );
}
