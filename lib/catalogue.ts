import data from "./data/catalogue.json";
import type { Industry, Process } from "./types";

export const INDUSTRIES = data as unknown as Industry[];
export const LEVELS = ["", "Simple", "Medium", "Complex"] as const;
export const findProcess = (industry: string, process: string): { ind: Industry; proc: Process } | null => {
  const ind = INDUSTRIES.find((i) => i.id === industry), proc = ind?.processes.find((p) => p.id === process);
  return ind && proc ? { ind, proc } : null;
};
