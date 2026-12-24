import { createHash } from "node:crypto";
import hashes from "../data/hashes.json";
import { findProcess } from "../catalogue";
import { CALLS_PER_HOUR, MAX_IMAGE } from "./settings";
import { refuse } from "./ai";

const seen = new Map<string, { n: number; until: number }>();

/**
 * Keeps one visitor from running up the bill. The count lives in this server's memory, so it slows people down
 * but isn't exact. The hard limit is the budget you set with the AI provider.
 */
export function tooMany(req: Request, cost = 1): Response | null {
  const who = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local", now = Date.now();
  if (seen.size > 5000) for (const [k, v] of seen) if (v.until < now) seen.delete(k);
  const s = seen.get(who);
  if (!s || s.until < now) { seen.set(who, { n: cost, until: now + 3_600_000 }); return null; }
  s.n += cost;
  return s.n > CALLS_PER_HOUR ? refuse(429, "limit", "You've reached the limit for one hour. Please come back later, or send us a message and we'll run it for you.") : null;
}

export type Picture = { industry: string; process: string; image: string; type: string; w: number; h: number };

/** Checks a picture before it goes to the AI. */
export function checkPicture(b: Partial<Picture>) {
  const found = findProcess(String(b.industry), String(b.process));
  if (!found) return { error: refuse(400, "process", "We don't know that process.") };
  if (typeof b.image !== "string" || !["image/jpeg", "image/png", "image/webp"].includes(String(b.type)) || !(Number(b.w) > 0) || !(Number(b.h) > 0)) return { error: refuse(400, "file", "We couldn't open that page.") };
  if (b.image.length > MAX_IMAGE) return { error: refuse(413, "size", "That page is too large. Try a smaller scan.") };
  // Patient papers need a signed health-data agreement first, so healthcare reads only our own samples.
  if (found.ind.ownFiles === false && !(createHash("sha256").update(Buffer.from(b.image, "base64")).digest("hex") in hashes)) return { error: refuse(403, "samples-only", "Healthcare runs on our sample papers for now. Please don't send real patient records.") };
  return { ...found, pic: b as Picture };
}
