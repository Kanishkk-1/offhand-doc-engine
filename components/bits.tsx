import type { CSSProperties } from "react";
import { LEVELS } from "@/lib/catalogue";
import type { Box, Line, Page } from "@/lib/types";

export const Level = ({ n }: { n: 1 | 2 | 3 }) => <span className="lv" title={`${LEVELS[n]} job`}><i aria-hidden="true">{[1, 2, 3].map((k) => <u key={k} className={k <= n ? "on" : ""} />)}</i>{LEVELS[n]}</span>;

const pct = (v: number) => `${(v * 100).toFixed(2)}%`;
export const place = ([x, y, w, h]: Box, pad = 0): CSSProperties => ({ left: pct(x - pad), top: pct(y - pad), width: pct(w + pad * 2), height: pct(h + pad * 2) });

/** A circle drawn around something with a red pen. */
export const Pen = ({ box, delay = 0 }: { box: Box; delay?: number }) => (
  <svg className="pen" style={{ ...place([box[0] - 0.022, box[1] - 0.013, box[2] + 0.046, box[3] + 0.026]), "--d": `${delay}ms` } as CSSProperties} viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true">
    <path vectorEffect="non-scaling-stroke" d="M28 9C70-1 168 0 190 20c16 17-34 37-98 37C36 57 2 44 6 26 9 12 48 3 118 5" />
  </svg>
);

const torn = (seed: number) => {
  const pts: string[] = [], n = 22, r = (i: number) => (Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453) % 1;
  for (let i = 0; i <= n; i++) pts.push(`${((i / n) * 100).toFixed(1)}% ${(Math.abs(r(i)) * 6).toFixed(1)}%`);
  for (let i = n; i >= 0; i--) pts.push(`${((i / n) * 100).toFixed(1)}% ${(100 - Math.abs(r(i + 40)) * 6).toFixed(1)}%`);
  return `polygon(${pts.join(",")})`;
};

/** The strip of paper that proves a finding, cut out of the page itself. */
export function Strip({ page, line, seed }: { page: Page; line: Line; seed: number }) {
  if (!page.src || !line.box) return <span className="strip words"><mark>{line.text}</mark></span>;
  const [x, y, w, h] = line.box;
  const cw = Math.min(1, Math.max(w + 0.05, 0.5)), cx = Math.min(1 - cw, Math.max(0, x + w / 2 - cw / 2));
  const pad = Math.min(0.02, h * 0.3 + 0.003), cy = Math.max(0, y - pad), ch = Math.min(1 - cy, h + pad * 2);
  return (
    <span className="strip" style={{ aspectRatio: `${(cw * page.w).toFixed(0)} / ${(ch * page.h).toFixed(0)}`, clipPath: torn(seed) }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={page.src} alt="" style={{ width: pct(1 / cw), transform: `translate(${pct(-cx)}, ${pct(-cy)})` }} />
      <i style={{ left: pct((x - cx) / cw), top: pct((y - cy) / ch), width: pct(w / cw), height: pct(h / ch) }} />
    </span>
  );
}
