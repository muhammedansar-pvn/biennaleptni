import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageShell from "@/components/PageShell";
import { getCertificateWindow } from "@/lib/certificateWindow";
import { findByToken } from "@/lib/ticket";

export const metadata: Metadata = {
  title: "Your entry pass | Students' Biennale",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function TicketPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const student = await findByToken(token);
  if (!student) notFound();
  const certificate = student.enteredAt ? (await getCertificateWindow()).status : null;
  const image = `/ticket/${token}/pass.png`;

  return (
    <PageShell title="Your entry pass">
      {certificate && (
        <section className="mb-8 border border-black p-4">
          <h2 className="mb-3 text-xl font-bold">Certificate</h2>
          {certificate === "open" && <a href={`/ticket/${token}/certificate`} className="btn w-full">Download certificate</a>}
          {certificate === "soon" && <p>Certificates will be available soon</p>}
          {certificate === "closed" && <p>Certificate download has closed</p>}
        </section>
      )}
      <p className="mb-4 [overflow-wrap:anywhere]">
        <strong>{student.name}</strong>, you are registered as <strong className="whitespace-nowrap">{student.regId}</strong>.
        Save this pass and show it at the entrance.
      </p>
      <a href={image} download={`${student.regId}.png`} className="btn mb-6 w-full">Download pass</a>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} width={1080} height={1920} alt={`Entry pass ${student.regId} with QR code`} className="h-auto w-full" />
      <p className="mt-6">Do not share this page. Anyone with the link can use your pass.</p>
    </PageShell>
  );
}
