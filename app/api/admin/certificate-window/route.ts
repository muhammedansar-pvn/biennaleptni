import { fail } from "@/lib/api";
import { staffRoute } from "@/lib/auth";
import { getCertificateWindow, parseIst, saveCertificateWindow } from "@/lib/certificateWindow";

export const POST = staffRoute("admin", async ({ action, start, end }) => {
  const current = await getCertificateWindow();
  const now = new Date();

  if (action === "open") {
    // Keep an end time that is still ahead; otherwise stay open until closed by hand.
    if (current.status !== "open") await saveCertificateWindow(now, current.end && current.end > now ? current.end : null);
  } else if (action === "close") {
    if (current.status === "open") await saveCertificateWindow(current.start, now);
    if (current.status === "soon") await saveCertificateWindow(null, null); // cancels a planned opening
  } else if (action === "schedule") {
    if (!start && !end) await saveCertificateWindow(null, null);
    else {
      const from = parseIst(start);
      const to = parseIst(end);
      if (!from || !to) return fail(400, "Enter both a start and an end time.");
      if (to <= from) return fail(400, "The end must be after the start.");
      await saveCertificateWindow(from, to);
    }
  } else return fail(400, "Invalid request.");

  return Response.json({ status: (await getCertificateWindow()).status });
});
