"use client";
import { useEffect, useState } from "react";
import type { Process } from "@/lib/types";
import { seconds } from "./results";

type Key = "week" | "minutes" | "check" | "cost" | "years" | "fees";
const LABEL: Record<Key, string> = { week: "Papers like these a week", minutes: "Minutes for each one by hand", check: "Minutes to look over our result", cost: "What an hour costs you, in dollars", years: "Years you've done it by hand", fees: "Late fees and missed discounts a month" };
const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`, num = (n: number) => Math.round(n).toLocaleString("en-US");

/** Time and money, worked out from the client's own numbers. Nothing here is a statistic. */
export function Worth({ proc, ms, onChange }: { proc: Process; ms: number | null; onChange: (s: string) => void }) {
  const [v, setV] = useState<Record<Key, string>>({ week: String(proc.by.week), minutes: String(proc.by.minutes), check: String(proc.by.check), cost: "30", years: "3", fees: "" });
  const n = (k: Key) => Math.max(0, Number(v[k]) || 0);
  // Hours are rounded first, so every sum on the page can be checked with a calculator.
  const now = Math.round((n("week") * n("minutes") * 52) / 60), look = Math.round((n("week") * n("check") * 52) / 60), back = Math.max(0, now - look), cost = n("cost"), fees = n("fees") * 12;
  const year = back * cost + fees, share = now ? Math.min(1, look / now) : 1;
  useEffect(() => { onChange(back ? `${num(back)} hours a year back, on ${num(n("week"))} papers a week` : ""); }, [v]); // eslint-disable-line react-hooks/exhaustive-deps
  const angle = Math.min(1, back / Math.max(now, 1)) * 330;
  return (
    <section className="worth" id="worth"><div className="in">
      <h2>What it&apos;s worth to stop doing this by hand</h2>
      <p className="lead">These are starting guesses. Put in your own numbers and everything below follows.</p>
      <div className="wgrid">
        <div className="nums">{(Object.keys(LABEL) as Key[]).map((k) => <label key={k} htmlFor={`w-${k}`}>{LABEL[k]}<input id={`w-${k}`} type="number" inputMode="decimal" min={0} max={100000} value={v[k]} placeholder={k === "fees" ? "leave empty if none" : "0"} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></label>)}</div>
        <output className="out">
          <svg className="clock" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" /><path className="arc" pathLength={360} strokeDasharray={`${angle} 360`} d="M60 14a46 46 0 1 0 .01 0" />{Array.from({ length: 12 }, (_, i) => <path key={i} className="tick" d="M60 10v6" transform={`rotate(${i * 30} 60 60)`} />)}<path className="hand" d="M60 60V24" style={{ transform: `rotate(${-angle}deg)` }} /><path className="hand short" d="M60 60h20" /><circle className="dot" cx="60" cy="60" r="4" /></svg>
          <div>{back > 0 ? <><strong>{num(back)} hours</strong><span>back every year{year ? `, worth ${usd(year)}` : ""}</span></> : <><strong>0 hours</strong><span>{now ? "At these numbers it isn't worth changing." : "Put in your own numbers."}</span></>}
          {ms !== null && <small>This run took {seconds(ms)}. You said one takes {n("minutes")} minutes by hand.</small>}</div>
        </output>
      </div>
      <div className="bars" aria-hidden="true"><div><span>By hand</span><i style={{ width: "100%" }} /><b>{num(now)} hours a year</b></div><div><span>With us</span><i className="us" style={{ width: `${Math.max(1.5, share * 100)}%` }} /><b>{num(look)} hours a year</b></div></div>
      <div className="years">
        <div><h3>What it has cost so far</h3><b>{usd(now * n("years") * cost + fees * n("years"))}</b><p>{num(now)} hours a year × ${n("cost")} × {n("years")} {n("years") === 1 ? "year" : "years"}{fees ? `, plus ${usd(fees)} a year in fees` : ""}</p></div>
        <div><h3>The next three years</h3><b>{usd(year * 3)}</b><p>{num(back)} hours back a year × ${n("cost")} × 3{fees ? `, plus the fees` : ""}</p></div>
      </div>
      <div className="two hurts"><div><h3>What it&apos;s been doing to your business</h3><ul>{proc.hurts.map((x) => <li key={x}>{x}</li>)}</ul></div><div><h3>What gets better from here</h3><ul>{proc.helps.map((x) => <li key={x}>{x}</li>)}</ul></div></div>
      <p className="promise"><span>{proc.promise}</span></p>
    </div></section>
  );
}
