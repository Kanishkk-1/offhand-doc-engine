import { connect } from "@/lib/server/ai";
export const dynamic = "force-dynamic";
/** Tells the page whether live reading is switched on. */
export const GET = (req: Request) => Response.json({ live: connect(req) !== null, contact: Boolean(process.env.LEAD_WEBHOOK_URL || (process.env.RESEND_API_KEY && process.env.LEAD_EMAIL)) });
