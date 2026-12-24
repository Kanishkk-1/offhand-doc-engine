import fs from "node:fs";
import path from "node:path";
import type { SampleData } from "../types";
import type { Cover } from "@/components/folders";

export function sampleData(industry: string, process: string): SampleData {
  return JSON.parse(fs.readFileSync(path.join(globalThis.process.cwd(), "lib/data", `${industry}.${process}.json`), "utf8"));
}
/** The paper on the front of a folder, with its first mistake circled. */
export function coverOf(industry: string, process: string): Cover {
  const d = sampleData(industry, process), s = d.sets.typical, first = s.problems[0].at[0].at, doc = s.docs.find((x) => x.key === first[0])!, p = d.papers[doc.file], l = p.lines[first[1]], other = s.docs.find((x) => x !== doc);
  return { src: `/papers/${doc.file}.webp`, w: p.w, h: p.h, box: l ? [l[1], l[2], l[3], l[4]] : null, back: other ? `/papers/${other.file}.webp` : null };
}
