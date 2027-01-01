import { isValidObjectId } from "mongoose";
import { fail } from "@/lib/api";
import { staffRoute } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { Registration } from "@/lib/models";
import { nameKey, validateStudent } from "@/lib/validate";

type Context = { params: Promise<{ id: string }> };
const GONE = "This registration no longer exists.";

export const PATCH = staffRoute<Context>("admin", async (body, _request, { params }) => {
  const { id } = await params;
  if (!isValidObjectId(id)) return fail(404, GONE);
  const { data, errors, ok } = validateStudent(body);
  if (!ok) return fail(400, "Please correct the marked fields.", { errors });

  await connectDb();
  try {
    const result = await Registration.updateOne({ _id: id }, { ...data, nameKey: nameKey(data.name) });
    return result.matchedCount ? Response.json({ ok: true }) : fail(404, GONE);
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
    return fail(409, "Another registration already has this name and phone number.");
  }
});

export const DELETE = staffRoute<Context>("admin", async (_body, _request, { params }) => {
  const { id } = await params;
  if (!isValidObjectId(id)) return fail(404, GONE);
  await connectDb();
  const result = await Registration.deleteOne({ _id: id });
  return result.deletedCount ? Response.json({ ok: true }) : fail(404, GONE);
});
