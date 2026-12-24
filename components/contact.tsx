"use client";
import { useEffect, useState } from "react";

export type Lead = { industry?: string; process?: string; files?: string; found?: string; saving?: string };

export function Contact({ lead = {}, title = "Want this done for you every day?", text = "Tell us a little about your paperwork. We'll reply with what we'd take off your desk and what it would cost." }: { lead?: Lead; title?: string; text?: string }) {
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState("");
  const [ready, setReady] = useState(true);
  useEffect(() => { fetch("/api/status").then((r) => r.json()).then((s) => setReady(s.contact)).catch(() => {}); }, []);
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setState("busy"); setError("");
    try {
      const r = await (await fetch("/api/lead", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...lead, ...f, agree: f.agree === "on" }) })).json();
      if (r.ok) setState("sent"); else { setError(r.message); setState("idle"); }
    } catch { setError("Your message didn't go through. Check your internet and try again."); setState("idle"); }
  }
  const known = [lead.process, lead.found, lead.saving].filter(Boolean);
  return (
    <section className="talk" id="talk"><div className="in">
      <div>
        <h2>{title}</h2>
        <p className="lead">{text}</p>
        {known.length > 0 && <div className="known"><h3>We&apos;ll include this with your message</h3><ul>{known.map((k) => <li key={k}>{k}</li>)}</ul></div>}
      </div>
      {state === "sent" ? <div className="sent" role="status"><span className="stamp-big">Sent</span><p>Thank you. We&apos;ve got your message and we&apos;ll get back to you.</p></div> : (
        <form onSubmit={send} noValidate={false}>
          <label>Your name<input name="name" required autoComplete="name" /></label>
          <label>Work email<input name="email" type="email" required autoComplete="email" /></label>
          <label>Company<input name="company" autoComplete="organization" /></label>
          <label><span>Phone or WhatsApp <small>optional</small></span><input name="phone" type="tel" autoComplete="tel" /></label>
          <label>Papers like these a month<select name="volume" defaultValue=""><option value="" disabled>Choose</option><option>Under 50</option><option>50 to 200</option><option>200 to 1,000</option><option>Over 1,000</option></select></label>
          <label><span>Software you use now <small>optional</small></span><input name="software" /></label>
          <label className="wide"><span>Best time to talk <small>optional</small></span><input name="time" placeholder="Weekday mornings, Eastern time" /></label>
          <label className="wide"><span>Anything else <small>optional</small></span><textarea name="message" rows={3} /></label>
          <input className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          <label className="tick wide"><input name="agree" type="checkbox" required /> You can contact me about this.</label>
          <button className="btn yellow" disabled={state === "busy"}>{state === "busy" ? "Sending..." : "Send it"}</button>
          {(error || !ready) && <p className="err" role="alert">{error || "This form isn't connected yet, so messages won't be sent."}</p>}
        </form>
      )}
    </div></section>
  );
}
