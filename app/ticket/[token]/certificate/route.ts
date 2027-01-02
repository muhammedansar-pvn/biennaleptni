import { TOO_MANY } from "@/lib/api";
import { makeCertificates, pdfResponse } from "@/lib/certificate";
import { getCertificateWindow } from "@/lib/certificateWindow";
import { allow } from "@/lib/rateLimit";
import { findByToken } from "@/lib/ticket";

export const maxDuration = 60;

const refuse = (status: number, message: string) =>
  new Response(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  try {
    const student = await findByToken(token);
    if (!student) return refuse(404, "Pass not found.");
    if (!student.enteredAt) return refuse(403, "Certificates are only for students who attended.");
    const { status } = await getCertificateWindow();
    if (status === "soon") return refuse(403, "Certificates will be available soon.");
    if (status === "closed") return refuse(403, "Certificate download has closed.");
    if (!(await allow(`certificate:${token}`, 10))) return refuse(429, TOO_MANY);
    return pdfResponse(await makeCertificates([student]), `${student.regId}-certificate.pdf`);
  } catch (error) {
    console.error(error);
    return refuse(500, "Something went wrong. Please go back and try again.");
  }
}
