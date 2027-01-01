import { fail, route, TOO_MANY } from "@/lib/api";
import { isRegistrationOpen } from "@/lib/db";
import { allow, clientIp } from "@/lib/rateLimit";
import { createRegistration } from "@/lib/register";
import { validateStudent } from "@/lib/validate";

export const POST = route(async (body, request) => {
  if (!(await allow(`register:ip:${clientIp(request)}`, 60))) return fail(429, TOO_MANY);

  const { data, errors, ok } = validateStudent(body);
  if (!ok) return fail(400, "Please correct the marked fields.", { errors });
  if (!(await isRegistrationOpen())) return fail(403, "Online registration is closed.");
  if (!(await allow(`register:phone:${data.phone}`, 5))) return fail(429, TOO_MANY);

  const { student, duplicate } = await createRegistration(data);
  if (duplicate) {
    return fail(409, "This name and phone number are already registered.", { duplicate: true });
  }
  return Response.json({ url: `/ticket/${student.token}` }, { status: 201 });
});
