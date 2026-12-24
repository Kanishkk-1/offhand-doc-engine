export const maxDuration = 30;

/**
 * Passes a contact request on. Set LEAD_WEBHOOK_URL (Slack, Zapier, Make or your own), or RESEND_API_KEY with LEAD_EMAIL
 * and LEAD_FROM for plain email. If neither is set, or sending fails, the visitor is told so.
 */
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const s = (k: string, n = 300) => String(b?.[k] ?? "").trim().slice(0, n);
  const lead = { name: s("name", 120), email: s("email", 200), company: s("company", 160), phone: s("phone", 40), volume: s("volume", 60), software: s("software", 160), time: s("time", 120), message: s("message", 2000), industry: s("industry", 80), process: s("process", 120), files: s("files", 60), found: s("found", 400), saving: s("saving", 300) };
  if (s("website")) return Response.json({ ok: true }); // a field people can't see: only robots fill it in
  if (!lead.name || !/^\S+@\S+\.\S+$/.test(lead.email) || b?.agree !== true) return Response.json({ ok: false, message: "Please fill in your name and email, and tick the box." }, { status: 400 });
  const lines = Object.entries(lead).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n"), subject = `New request: ${lead.process || "Offhand"}, ${lead.company || lead.name}`;
  try {
    const { LEAD_WEBHOOK_URL: hook, RESEND_API_KEY: key, LEAD_EMAIL: to, LEAD_FROM: from } = process.env;
    let res: Response | null = null;
    if (hook) res = await fetch(hook, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: `${subject}\n${lines}`, ...lead }) });
    else if (key && to) res = await fetch("https://api.resend.com/emails", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${key}` }, body: JSON.stringify({ from: from || "Offhand <onboarding@resend.dev>", to: [to], reply_to: lead.email, subject, text: lines }) });
    if (!res) return Response.json({ ok: false, code: "setup", message: "This form isn't connected yet, so your message wasn't sent." }, { status: 503 });
    if (!res.ok) throw new Error(`lead ${res.status}`);
    return Response.json({ ok: true });
  } catch (e) {
    console.error("lead", e instanceof Error ? e.message : e);
    return Response.json({ ok: false, message: "Your message didn't go through. Please try again." }, { status: 502 });
  }
}
