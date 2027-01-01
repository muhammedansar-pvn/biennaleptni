import { fail } from "@/lib/api";
import { staffRoute } from "@/lib/auth";
import { checkIn, staffView } from "@/lib/checkin";
import { createRegistration } from "@/lib/register";
import { validateStudent } from "@/lib/validate";

/** Registers a student at the counter and checks them in. Works while public registration is closed. */
export const POST = staffRoute("counter", async (body) => {
  const { data, errors, ok } = validateStudent(body);
  if (!ok) return fail(400, "Please correct the marked fields.", { errors });
  const { student, duplicate } = await createRegistration(data);
  if (duplicate) return Response.json({ status: "duplicate", student: staffView(student) });
  return Response.json(await checkIn({ id: String(student._id) }, "spot"));
});
