import { answer, connect, refuse } from "@/lib/server/ai";
import { checkPicture, tooMany } from "@/lib/server/guard";
import { DOUBLE_SCHEMA, DOUBLE_SYSTEM, doublePrompt } from "@/lib/server/prompts";
import { READ_MODEL } from "@/lib/server/settings";
export const maxDuration = 120;

/** Reads the numbers on a page a second time, without seeing the first reading. */
export async function POST(req: Request) {
  const ai = connect(req);
  if (!ai) return refuse(503, "setup", "Live reading isn't switched on for this site yet.");
  const b = await req.json().catch(() => ({}));
  const ok = checkPicture(b);
  if (ok.error) return ok.error;
  const rows: string[] = Array.isArray(b.rows) ? b.rows.slice(0, 300).map((r: unknown) => String(r).slice(0, 300)) : [];
  if (!rows.length) return refuse(400, "rows", "There's nothing to read twice.");
  return tooMany(req) ?? answer(ai, {
    model: READ_MODEL, system: DOUBLE_SYSTEM, schema: DOUBLE_SCHEMA, effort: "low", maxTokens: 16000,
    content: [{ type: "image", source: { type: "base64", media_type: ok.pic.type as "image/jpeg", data: ok.pic.image } }, { type: "text", text: doublePrompt(rows) }],
  }, req.signal);
}
