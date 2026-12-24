import { answer, connect, refuse } from "@/lib/server/ai";
import { checkPicture, tooMany } from "@/lib/server/guard";
import { READ_SCHEMA, READ_SYSTEM, readPrompt } from "@/lib/server/prompts";
import { READ_MODEL } from "@/lib/server/settings";
export const maxDuration = 120;

/** Reads one page. The picture goes to the AI and is never saved here. */
export async function POST(req: Request) {
  const ai = connect(req);
  if (!ai) return refuse(503, "setup", "Live reading isn't switched on for this site yet.");
  const b = await req.json().catch(() => ({}));
  const ok = checkPicture(b);
  if (ok.error) return ok.error;
  const { pic } = ok;
  return tooMany(req) ?? answer(ai, {
    model: READ_MODEL, system: READ_SYSTEM, schema: READ_SCHEMA, effort: "low", maxTokens: 24000,
    content: [{ type: "image", source: { type: "base64", media_type: pic.type as "image/jpeg", data: pic.image } }, { type: "text", text: readPrompt(pic.w, pic.h) }],
  }, req.signal);
}
