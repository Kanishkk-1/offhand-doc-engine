import Anthropic from "@anthropic-ai/sdk";

export type Ai = { client: Anthropic; direct: boolean };

/**
 * Finds a way to reach the AI. Your own Anthropic key comes first. Without one, a site on Vercel signs in to
 * Vercel's AI Gateway by itself, so no key has to be stored anywhere.
 */
export function connect(req: Request): Ai | null {
  if (process.env.ANTHROPIC_API_KEY) return { client: new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, authToken: null, baseURL: process.env.AI_BASE_URL || "https://api.anthropic.com" }), direct: true };
  const token = process.env.AI_GATEWAY_API_KEY || req.headers.get("x-vercel-oidc-token") || process.env.VERCEL_OIDC_TOKEN;
  if (token) return { client: new Anthropic({ authToken: token, apiKey: null, baseURL: process.env.AI_BASE_URL || "https://ai-gateway.vercel.sh" }), direct: false };
  return null;
}

/** The gateway writes "claude-haiku-5-5" as "anthropic/claude-haiku-5.5". */
const gatewayName = (model: string) => `anthropic/${model.replace(/-(\d+)-(\d+)$/, "-$1.$2")}`;

type Ask = { model: string; system: string; content: Anthropic.ContentBlockParam[]; schema: Record<string, unknown>; effort: "low" | "medium" | "high"; maxTokens: number };

/**
 * Asks the AI for an answer in a fixed shape and passes the words on as they arrive, one JSON event a line:
 * {t:"text",d} while it writes, then {t:"done"} or {t:"error",code,message}.
 */
export function answer(ai: Ai, ask: Ask, signal: AbortSignal): Response {
  const enc = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(out) {
      const send = (e: unknown) => { try { out.enqueue(enc.encode(JSON.stringify(e) + "\n")); } catch { /* the visitor left */ } };
      const beat = setInterval(() => send({ t: "wait" }), 5000);
      try {
        for (let attempt = 1; ; attempt++) {
          const params = {
            model: ai.direct ? ask.model : gatewayName(ask.model), max_tokens: ask.maxTokens, system: ask.system,
            output_config: { effort: ask.effort, format: { type: "json_schema" as const, schema: ask.schema } },
            messages: [{ role: "user" as const, content: ask.content }],
          };
          // If a request is declined by mistake, Anthropic's API can hand it to another model. Haiku and the gateway don't have that switch.
          const stream = ai.direct && !ask.model.includes("haiku")
            ? ai.client.beta.messages.stream({ ...params, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" } as Parameters<typeof ai.client.beta.messages.stream>[0], { signal })
            : ai.client.messages.stream(params as Anthropic.MessageStreamParams, { signal });
          for await (const e of stream as AsyncIterable<Anthropic.RawMessageStreamEvent>) if (e.type === "content_block_delta" && e.delta.type === "text_delta") send({ t: "text", d: e.delta.text });
          const m = await stream.finalMessage();
          if (m.stop_reason === "end_turn") { send({ t: "done", model: ask.model, tokens: [m.usage.input_tokens, m.usage.output_tokens] }); break; }
          // A reply that didn't fit the shape is thrown away. Asking once more usually works.
          if ((m.stop_reason as string) === "schema_enforcement_failed" && attempt < 2) { send({ t: "again" }); continue; }
          send({ t: "error", code: m.stop_reason, message: m.stop_reason === "max_tokens" ? "These papers are too long for one run. Try fewer pages." : m.stop_reason === "refusal" ? "The AI wouldn't read this paper." : "The reading didn't finish. Please try again." });
          break;
        }
      } catch (err) {
        if (!signal.aborted) { console.error("ai", err instanceof Error ? err.message : err); send(explain(err)); }
      } finally { clearInterval(beat); try { out.close(); } catch { /* already closed */ } }
    },
  });
  return new Response(body, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
}

function explain(err: unknown) {
  if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) return { t: "error", code: "setup", message: "Live reading isn't switched on for this site yet." };
  if (err instanceof Anthropic.RateLimitError) return { t: "error", code: "busy", message: "The engine is busy. Please try again in a minute." };
  if (err instanceof Anthropic.APIError && err.status === 402) return { t: "error", code: "setup", message: "Live reading isn't switched on for this site yet." };
  return { t: "error", code: "failed", message: "Something went wrong on our side. Please try again." };
}

export const refuse = (status: number, code: string, message: string) => Response.json({ t: "error", code, message }, { status });
