export type Role = "check" | "agreed" | "received" | "rules" | "proof" | "other";
/** Position on the page, as fractions of its width and height: left, top, width, height. */
export type Box = [number, number, number, number];
export type Line = { text: string; box: Box | null; hand?: boolean; unsure?: string;
  /** The figures the readings disagreed on. A finding that doesn't use them isn't affected. */
  shaky?: number[] };
export type Page = {
  id: string; name: string; src: string | null; w: number; h: number;
  kind: string; from: string; number: string; date: string; lines: Line[];
};
export type Proof = { page: number; line: number; says: string };
export type Status = "problem" | "agree" | "ask";
export type Check = {
  id: string; title: string; status: Status; say: string; value: string; amount: number | null; sum: string | null;
  ask: string; at: Proof[]; about: string;
  /** Why this was turned into a question: something in it couldn't be traced to a paper. */
  doubt?: string;
};
/** "about" says which job the message belongs to, when the papers cover more than one. */
export type Note = { about?: string; to: string; subject: string; open: string; close: string };
export type Result = {
  pages: Page[]; checks: Check[]; notes: Note[]; entry: [string, string][]; pay: { page: number; line: number }[];
  missing: string[]; hand: string[]; live: boolean; ms: number; doubled: number;
  /** Tokens used by each call: model, in, out. The scoring tool turns these into dollars. */
  usage?: [string, number, number][];
};
export type Decision = "hold" | "pass";

export type Process = {
  id: string; level: 1 | 2 | 3; name: string; in: string; against: string; get: string; question: string; intro: string; promise: string;
  hurts: string[]; helps: string[]; by: { minutes: number; week: number; check: number }; verbs: [string, string];
  money?: string; pay?: string; regulated?: boolean; rules: string[]; papers: { key: string; as: string; role: Role }[];
};
export type Industry = {
  id: string; name: string; tint: string; shade: string; headline: string; mark: string; for: string; ownFiles?: boolean; processes: Process[];
};

export type SetName = "typical" | "messy" | "clean" | "pile";
export type SampleDoc = { key: string; as: string; role: Role; file: string; look: string; who: string; title: string };
export type SampleSet = {
  docs: SampleDoc[];
  problems: { id: string; title: string; say: string; amount: number | null; sum: string | null; ask: string; look: boolean; at: { at: [string, number]; says: string }[] }[];
  agrees: { title: string; value: string; at: [string, number][] }[];
  note: Note; entry: [string, string][]; notes: string[]; pay: [string, number] | null;
};
export type SampleData = {
  papers: Record<string, { w: number; h: number; lines: [string, number, number, number, number][] }>;
  sets: Record<"clean" | "typical" | "messy", SampleSet>;
};
