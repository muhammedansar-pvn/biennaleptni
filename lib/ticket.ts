import "server-only";
import { connectDb } from "./db";
import { Registration } from "./models";

export async function findByToken(token: string) {
  if (!/^[\w-]{32}$/.test(token)) return null;
  await connectDb();
  return Registration.findOne({ token }).lean();
}
