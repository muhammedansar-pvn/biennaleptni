import type { Metadata } from "next";
import StaffHeader from "@/components/StaffHeader";
import { requirePage } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { Registration } from "@/lib/models";
import { checkInReport, OTHER, registrationReport, sectorReport, type SectorCount } from "@/lib/reports";
import { SECTORS } from "@/lib/validate";
import { RefreshButton, SectorPicker } from "./Controls";
import ReportCard from "./ReportCard";

export const metadata: Metadata = { title: "WhatsApp reports", robots: { index: false } };

export default async function ReportsPage({ searchParams }: {
  searchParams: Promise<{ sector?: string | string[] }>;
}) {
  const role = await requirePage("admin");
  const wanted = (await searchParams).sector;
  const sector = typeof wanted === "string" && [...SECTORS, OTHER].includes(wanted) ? wanted : SECTORS[0];

  await connectDb();
  const [counts, students] = await Promise.all([
    Registration.aggregate<SectorCount>([
      { $group: { _id: "$sector", registered: { $sum: 1 }, entered: { $sum: { $cond: ["$enteredAt", 1, 0] } } } },
    ]),
    // Only the name and entry time are read, so nothing private can reach a report.
    Registration.find({ sector: sector === OTHER ? { $nin: SECTORS } : sector }, { _id: 0, name: 1, enteredAt: 1 }).lean(),
  ]);
  const now = new Date();

  return (
    <div className="mx-auto min-h-dvh max-w-3xl border-black md:border-x">
      <StaffHeader role={role} />
      <main>
        <div className="flex items-center justify-between gap-3 border-b border-black p-4">
          <h1 className="text-2xl font-bold">WhatsApp reports</h1>
          <RefreshButton />
        </div>
        <ReportCard id="registration" title="Registration status" text={registrationReport(counts, now)} />
        <ReportCard id="checkin" title="Check-in status" text={checkInReport(counts, now)} />
        <ReportCard
          id="sector"
          title="Sector detail"
          text={sectorReport(sector, students.map((s) => ({ name: s.name, entered: Boolean(s.enteredAt) })), now)}
        >
          <SectorPicker
            sector={sector}
            options={counts.some((c) => !SECTORS.includes(c._id)) || sector === OTHER ? [...SECTORS, OTHER] : SECTORS}
          />
          <p>This report contains students&rsquo; names. Share it only with organisers.</p>
        </ReportCard>
      </main>
    </div>
  );
}
