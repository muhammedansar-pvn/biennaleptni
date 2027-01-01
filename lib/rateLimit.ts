import "server-only";
import { createHmac } from "crypto";
import { connectDb } from "./db";
import { RateLimit } from "./models";

/** Counts one attempt in MongoDB. Returns false once the limit is passed. Use cost -1 to refund. */
export async function allow(key: string, limit: number, minutes = 10, cost = 1) {
  await connectDb();
  const windowMs = minutes * 60_000;
  const slot = Math.floor(Date.now() / windowMs);
  // Hashed, so phone numbers and IP addresses are not stored here.
  const id = createHmac("sha256", process.env.SESSION_SECRET ?? "").update(key).digest("hex");
  const record = await RateLimit.findOneAndUpdate(
    { _id: `${id}:${slot}` },
    { $inc: { count: cost }, $setOnInsert: { expiresAt: new Date((slot + 1) * windowMs) } },
    { upsert: true, returnDocument: "after" },
  ).lean();
  return record!.count! <= limit;
}

/** Vercel sets these headers itself, so visitors cannot forge them there. */
export const clientIp = (request: Request) =>
  request.headers.get("x-real-ip") ??
  request.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
  "local";
