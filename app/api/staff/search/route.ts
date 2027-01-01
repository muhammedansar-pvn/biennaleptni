import { staffRoute } from "@/lib/auth";
import { staffView } from "@/lib/checkin";
import { connectDb } from "@/lib/db";
import { Registration } from "@/lib/models";
import { searchFilter } from "@/lib/search";

const LIMIT = 20;

export const POST = staffRoute("counter", async (body) => {
  const query = String(body.query ?? "").trim();
  if (query.length < 2) return Response.json({ students: [], more: false });
  await connectDb();
  const found = await Registration.find(searchFilter(query)).sort({ nameKey: 1 }).limit(LIMIT + 1).lean();
  return Response.json({ students: found.slice(0, LIMIT).map(staffView), more: found.length > LIMIT });
});
