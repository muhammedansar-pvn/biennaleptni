import { staffRoute } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { csvCell, formatTime } from "@/lib/format";
import { Registration } from "@/lib/models";

const HEADER = ["ID", "Name", "Phone", "School", "Class", "Sector", "Unit", "Registered at", "Entered at", "Entry method"];

export const GET = staffRoute("admin", async () => {
  await connectDb();
  const students = await Registration.find().sort({ createdAt: 1 }).lean();
  const rows = students.map((s) => [
    s.regId, s.name, s.phone, s.school, s.class, s.sector, s.unit,
    formatTime(s.createdAt), s.enteredAt ? formatTime(s.enteredAt) : "", s.entryMethod,
  ]);
  // The leading BOM makes Excel read the file as UTF-8.
  const csv = "\uFEFF" + [HEADER, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="biennale-registrations.csv"',
      "Cache-Control": "private, no-store",
    },
  });
});
