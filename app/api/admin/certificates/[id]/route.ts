import { isValidObjectId } from "mongoose";
import { fail } from "@/lib/api";
import { staffRoute } from "@/lib/auth";
import { makeCertificates, pdfResponse } from "@/lib/certificate";
import { connectDb } from "@/lib/db";
import { Registration } from "@/lib/models";

export const maxDuration = 60;

export const GET = staffRoute<{ params: Promise<{ id: string }> }>("admin", async (_body, _request, { params }) => {
  const { id } = await params;
  await connectDb();
  const student = isValidObjectId(id) ? await Registration.findById(id).lean() : null;
  if (!student) return fail(404, "This registration no longer exists.");
  if (!student.enteredAt) return fail(409, "This student is not checked in.");
  return pdfResponse(await makeCertificates([student]), `${student.regId}-certificate.pdf`);
});
