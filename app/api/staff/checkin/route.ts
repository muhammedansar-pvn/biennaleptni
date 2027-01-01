import { staffRoute } from "@/lib/auth";
import { checkIn } from "@/lib/checkin";

/** { token } comes from the QR scanner, { id } from the counter search. */
export const POST = staffRoute("counter", async ({ token, id }) =>
  Response.json(
    typeof token === "string"
      ? await checkIn({ token }, "qr")
      : await checkIn({ id: String(id ?? "") }, "counter"),
  ),
);
