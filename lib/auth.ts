import "server-only";
import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { fail, route } from "./api";

export type Role = "admin" | "counter";
const COOKIE = "session";
const HOURS = 24;

const password = (role: Role) =>
  (role === "admin" ? process.env.ADMIN_PASSWORD : process.env.COUNTER_PASSWORD) ?? "";

function same(a: string, b: string) {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(a), hash(b));
}

// The password is part of the key, so changing it signs that role out everywhere.
function sign(payload: string, role: Role) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || !password(role)) throw new Error("SESSION_SECRET and both staff passwords must be set");
  return createHmac("sha256", `${secret}:${password(role)}`).update(payload).digest("base64url");
}

export function roleForPassword(input: string): Role | null {
  for (const role of ["admin", "counter"] as const) {
    if (password(role) && same(input, password(role))) return role;
  }
  return null;
}

export async function startSession(role: Role, request: Request) {
  const payload = `${role}.${Date.now() + HOURS * 3_600_000}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload, role)}`, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: HOURS * 3600,
    // Plain http is only ever used for local testing; Vercel is always https.
    secure: Boolean(process.env.VERCEL) || request.headers.get("x-forwarded-proto") === "https",
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function getRole(): Promise<Role | null> {
  const [role, expires, signature] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if ((role !== "admin" && role !== "counter") || !signature) return null;
  if (!same(signature, sign(`${role}.${expires}`, role))) return null;
  return Number(expires) > Date.now() ? role : null;
}

export const homeFor = (role: Role) => (role === "admin" ? "/admin" : "/counter");

/** For pages. Admin may open everything; counter only pages that allow it. */
export async function requirePage(allowed: Role) {
  const role = await getRole();
  if (!role) redirect("/login");
  if (role !== "admin" && role !== allowed) redirect(homeFor(role));
  return role;
}

/** For APIs: like route(), but refuses anyone without the role. */
export function staffRoute<C = unknown>(allowed: Role, handler: Parameters<typeof route<C>>[0]) {
  return route<C>(async (body, request, context) => {
    const role = await getRole();
    if (!role) return fail(401, "Please log in again.");
    if (role !== "admin" && role !== allowed) return fail(403, "You do not have access to this.");
    return handler(body, request, context);
  });
}
