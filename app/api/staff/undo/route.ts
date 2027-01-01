import { fail } from "@/lib/api";
import { staffRoute } from "@/lib/auth";
import { undoCheckIn } from "@/lib/checkin";

export const POST = staffRoute("counter", async ({ id, enteredAt }) =>
  (await undoCheckIn(String(id ?? ""), String(enteredAt ?? "")))
    ? Response.json({ ok: true })
    : fail(409, "This entry has already changed. Search for the student again."),
);
