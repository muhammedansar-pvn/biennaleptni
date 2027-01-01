import { fail, route, TOO_MANY } from "@/lib/api";
import { connectDb } from "@/lib/db";
import { Registration } from "@/lib/models";
import { allow, clientIp } from "@/lib/rateLimit";
import { isPhone, nameKey, normalizePhone } from "@/lib/validate";

export const POST = route(async (body, request) => {
  if (!(await allow(`find:ip:${clientIp(request)}`, 30))) return fail(429, TOO_MANY);

  const phone = normalizePhone(body.phone);
  const key = nameKey(body.name);
  if (!isPhone(phone) || !key) {
    return fail(400, "Enter your name and 10-digit mobile number.");
  }
  if (!(await allow(`find:phone:${phone}`, 5))) return fail(429, TOO_MANY);

  await connectDb();
  const student = await Registration.findOne({ nameKey: key, phone }).lean();
  if (!student) {
    return fail(404, "No pass found. Enter the name and number exactly as you registered them.");
  }
  return Response.json({ url: `/ticket/${student.token}` });
});
