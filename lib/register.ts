import "server-only";
import { randomBytes } from "crypto";
import { connectDb } from "./db";
import { Counter, Registration } from "./models";
import { nameKey, type StudentInput } from "./validate";

/** Creates a registration, or returns the existing one for the same name and phone. */
export async function createRegistration(data: StudentInput) {
  await connectDb();
  const identity = { nameKey: nameKey(data.name), phone: data.phone };

  const existing = await Registration.findOne(identity).lean();
  if (existing) return { student: existing, duplicate: true };

  const counter = await Counter.findOneAndUpdate(
    { _id: "registration" },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" },
  ).lean();

  try {
    const created = await Registration.create({
      ...data,
      ...identity,
      regId: `HSB-${String(counter!.seq).padStart(3, "0")}`,
      token: randomBytes(24).toString("base64url"),
    });
    return { student: created.toObject(), duplicate: false };
  } catch (error) {
    // The same student was submitted twice at the same moment.
    const winner = await Registration.findOne(identity).lean();
    if (winner) return { student: winner, duplicate: true };
    throw error;
  }
}
