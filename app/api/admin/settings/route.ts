import { fail } from "@/lib/api";
import { staffRoute } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { Setting } from "@/lib/models";

export const POST = staffRoute("admin", async ({ registrationOpen }) => {
  if (typeof registrationOpen !== "boolean") return fail(400, "Invalid request.");
  await connectDb();
  await Setting.updateOne({ _id: "settings" }, { registrationOpen }, { upsert: true });
  return Response.json({ registrationOpen });
});
