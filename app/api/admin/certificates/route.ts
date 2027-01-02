import { fail } from "@/lib/api";
import { staffRoute } from "@/lib/auth";
import { makeCertificates, pdfResponse } from "@/lib/certificate";
import { connectDb } from "@/lib/db";
import { Registration } from "@/lib/models";

export const maxDuration = 60;

const SAMPLES = ["Ali", "Muhammed Abdurahman Kunhimarakkar Valiyaparambil Thangal K P"].map((name) => ({
  name,
  school: "Sample Higher Secondary School",
  sector: "Randathani East",
}));

/** All checked-in students in one PDF, or with ?preview=1 two sample pages. */
export const GET = staffRoute("admin", async (_body, request) => {
  const query = new URL(request.url).searchParams;
  if (query.has("preview")) return pdfResponse(await makeCertificates(SAMPLES), "certificate-preview.pdf", "inline");

  const sector = query.get("sector");
  await connectDb();
  const students = await Registration.find({ enteredAt: { $ne: null }, ...(sector && { sector }) })
    .sort({ sector: 1, nameKey: 1 })
    .lean();
  if (!students.length) return fail(404, "No checked-in students found.");
  const label = sector ? sector.toLowerCase().replace(/[^a-z0-9]+/g, "-") : "all";
  return pdfResponse(await makeCertificates(students), `certificates-${label}.pdf`);
});
