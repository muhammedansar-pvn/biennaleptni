import { fail, route } from "@/lib/api";
import { homeFor, roleForPassword, startSession } from "@/lib/auth";
import { allow, clientIp } from "@/lib/rateLimit";

export const POST = route(async (body, request) => {
  const limit = (cost: number) => allow(`login:ip:${clientIp(request)}`, 10, 15, cost);
  if (!(await limit(1))) return fail(429, "Too many attempts. Please wait 15 minutes and try again.");

  const role = roleForPassword(String(body.password ?? ""));
  if (!role) return fail(401, "Wrong password.");

  await limit(-1); // only wrong passwords count
  await startSession(role, request);
  return Response.json({ url: homeFor(role) });
});
