import { Contact } from "@/components/contact";
import { Folders } from "@/components/folders";
import { Search } from "@/components/search";
import { INDUSTRIES } from "@/lib/catalogue";
import { coverOf } from "@/lib/server/samples";

const FRONT: Record<string, string> = { "machine-shops": "customer-order", distribution: "supplier-bill", freight: "carrier-bill", "chemicals-food": "certificate-of-analysis", construction: "sub-insurance", insurance: "issued-policy", "medical-devices": "device-history", pharma: "batch-record", healthcare: "credentialing" };

export default function Home() {
  const jobs = INDUSTRIES.reduce((n, i) => n + i.processes.length, 0);
  return (
    <>
      <section className="hero"><div className="in">
        <h1>What paperwork eats your week?</h1>
        <p className="lead">Open your trade, pick a job, and watch it get done on our sample papers or your own. You&apos;ll see what was wrong, what it has been costing you, and what it&apos;s worth to stop.</p>
        <Search />
      </div></section>
      <section className="stack"><div className="in">
        <p className="count">{jobs} jobs in {INDUSTRIES.length} trades, from the quick ones to the ones that take days</p>
        <Folders industries={INDUSTRIES} covers={Object.fromEntries(INDUSTRIES.map((i) => [i.id, coverOf(i.id, FRONT[i.id] ?? i.processes[0].id)]))} />
      </div></section>
      <section className="trust"><div className="in">
        <div><h3>It shows its proof</h3><p>Every problem comes with the strip of paper it was found on. If it can&apos;t point to one, it asks you instead.</p></div>
        <div><h3>It reads numbers twice</h3><p>A second reading checks every figure without seeing the first. If they differ, you&apos;re told.</p></div>
        <div><h3>You decide</h3><p>Nothing is sent, paid or changed. You choose what to do, and the message writes itself.</p></div>
      </div></section>
      <Contact />
    </>
  );
}
