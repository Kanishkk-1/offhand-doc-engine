/**
 * The models are fixed here and nowhere else.
 * Reading is most of the work, so it runs on the lightest model. Judging decides what the client is told, so it gets a stronger one.
 * To run everything on the lightest model, set JUDGE_MODEL to "claude-haiku-5-5", then score it (see the README).
 */
export const READ_MODEL = process.env.READ_MODEL || "claude-haiku-5-5";
export const JUDGE_MODEL = process.env.JUDGE_MODEL || "claude-sonnet-5-6";

/** The most calls one visitor can make in an hour. A three-page run counts as eight. */
export const CALLS_PER_HOUR = Number(process.env.CALLS_PER_HOUR || 240);
/** The largest picture of a page we accept, in characters of base64. Vercel refuses requests over 4.5 MB. */
export const MAX_IMAGE = 4_000_000;
