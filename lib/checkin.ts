import "server-only";
import { isValidObjectId, type Types } from "mongoose";
import { connectDb } from "./db";
import { formatTime } from "./format";
import { Registration, type RegistrationDoc } from "./models";

/** What staff may see: no full phone number and no pass token. */
export function staffView(s: RegistrationDoc & { _id: Types.ObjectId }) {
  return {
    id: String(s._id),
    regId: s.regId,
    name: s.name,
    school: s.school,
    class: s.class,
    sector: s.sector,
    phoneEnd: s.phone.slice(-4),
    enteredAt: s.enteredAt ? s.enteredAt.toISOString() : null,
    enteredText: s.enteredAt ? formatTime(s.enteredAt) : "",
  };
}
export type StaffStudent = ReturnType<typeof staffView>;
export type CheckInResult =
  | { status: "ok" | "already"; student: StaffStudent }
  | { status: "invalid" };

/**
 * The only way anyone is marked as entered. The filter requires an empty
 * enteredAt, so of several simultaneous requests MongoDB lets exactly one win.
 */
export async function checkIn(
  who: { token: string } | { id: string },
  method: "qr" | "counter" | "spot",
): Promise<CheckInResult> {
  if ("id" in who && !isValidObjectId(who.id)) return { status: "invalid" };
  const match = "id" in who ? { _id: who.id } : { token: who.token };

  await connectDb();
  const entered = await Registration.findOneAndUpdate(
    { ...match, enteredAt: null },
    { enteredAt: new Date(), entryMethod: method },
    { returnDocument: "after" },
  ).lean();
  if (entered) return { status: "ok", student: staffView(entered) };

  const existing = await Registration.findOne(match).lean();
  return existing ? { status: "already", student: staffView(existing) } : { status: "invalid" };
}

/** Undoes one specific entry, so an old screen cannot undo a newer one. */
export async function undoCheckIn(id: string, enteredAt: string) {
  const time = new Date(enteredAt);
  if (!isValidObjectId(id) || Number.isNaN(time.getTime())) return false;
  await connectDb();
  const result = await Registration.updateOne(
    { _id: id, enteredAt: time },
    { enteredAt: null, entryMethod: null },
  );
  return result.modifiedCount === 1;
}
