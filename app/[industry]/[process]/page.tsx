import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { Level } from "@/components/bits";
import { Workbench } from "@/components/workbench";
import { findProcess, INDUSTRIES } from "@/lib/catalogue";
import { sampleData } from "@/lib/server/samples";

type P = { params: Promise<{ industry: string; process: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => INDUSTRIES.flatMap((i) => i.processes.map((p) => ({ industry: i.id, process: p.id })));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { industry, process } = await params, f = findProcess(industry, process);
  return f ? { title: `${f.proc.name}, ${f.ind.name.toLowerCase()}`, description: `${f.proc.promise} ${f.proc.intro}` } : {};
}

export default async function Page({ params }: P) {
  const { industry, process } = await params, f = findProcess(industry, process);
  if (!f) notFound();
  const { ind, proc } = f, i = ind.processes.indexOf(proc), next = ind.processes[(i + 1) % ind.processes.length];
  return (
    <div style={{ "--t": ind.tint, "--s": ind.shade } as CSSProperties}>
      <section className="proc-top"><div className="in">
        <p className="crumb"><Link href="/">All trades</Link><Link href={`/${ind.id}`}>{ind.name}</Link><Level n={proc.level} /></p>
        <h1>{proc.question}</h1>
        <p className="lead">{proc.intro}</p>
      </div></section>
      <Workbench ind={{ ...ind, processes: [] }} proc={proc} data={sampleData(ind.id, proc.id)} />
      <nav className="next" aria-label="Next job"><div className="in"><Link href={`/${ind.id}/${next.id}`}><small>Next job in {ind.name.toLowerCase()}</small>{next.name}</Link></div></nav>
    </div>
  );
}
