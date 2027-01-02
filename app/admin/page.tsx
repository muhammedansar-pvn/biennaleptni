import type { Metadata } from "next";
import Link from "next/link";
import StaffHeader from "@/components/StaffHeader";
import { requirePage } from "@/lib/auth";
import { connectDb, isRegistrationOpen } from "@/lib/db";
import { formatTime } from "@/lib/format";
import { Registration } from "@/lib/models";
import { searchFilter } from "@/lib/search";
import { isTemplateMissing } from "@/lib/certificate";
import { getCertificateWindow, toIstInput } from "@/lib/certificateWindow";
import { SECTORS } from "@/lib/validate";
import CertificatePanel from "./CertificatePanel";
import RegistrationList from "./RegistrationList";
import RegistrationSwitch from "./RegistrationSwitch";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
const PAGE_SIZE = 50;

type Query = { q: string; sector: string; status: string; page: string };

export default async function AdminPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const role = await requirePage("admin");
  const params = await searchParams;
  const text = (key: keyof Query) => (typeof params[key] === "string" ? (params[key] as string) : "");
  const query: Query = { q: text("q").trim(), sector: text("sector"), status: text("status"), page: "" };
  const page = Math.max(1, Math.floor(Number(text("page"))) || 1);

  const filter: Record<string, unknown> = query.q ? searchFilter(query.q) : {};
  if (query.sector) filter.sector = query.sector;
  if (query.status === "entered") filter.enteredAt = { $ne: null };
  if (query.status === "not-entered") filter.enteredAt = null;

  await connectDb();
  const [open, counts, found, rows, certificates, templateMissing] = await Promise.all([
    isRegistrationOpen(),
    Registration.aggregate<{ _id: string; registered: number; entered: number }>([
      { $group: { _id: "$sector", registered: { $sum: 1 }, entered: { $sum: { $cond: ["$enteredAt", 1, 0] } } } },
      { $sort: { _id: 1 } },
    ]),
    Registration.countDocuments(filter),
    Registration.find(filter).sort({ _id: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
    getCertificateWindow(),
    isTemplateMissing(),
  ]);
  // The fixed list in its own order, then any other value that was saved earlier.
  const sectors = [
    ...SECTORS.map((name) => counts.find((c) => c._id === name) ?? { _id: name, registered: 0, entered: 0 }),
    ...counts.filter((c) => !SECTORS.includes(c._id)),
  ];
  const label = (name: string) => (SECTORS.includes(name) ? name : `${name} (not in list)`);
  const { start, end, status } = certificates;
  const summary = {
    soon: start ? `Opens ${formatTime(start)}.` : "Not opened yet.",
    open: end ? `Closes ${formatTime(end)}.` : "Stays open until you close it.",
    closed: end ? `Closed ${formatTime(end)}.` : "",
  }[status];
  const total = (key: "registered" | "entered") => sectors.reduce((sum, sector) => sum + sector[key], 0);
  const pages = Math.max(1, Math.ceil(found / PAGE_SIZE));
  const pageLink = (number: number) => `/admin?${new URLSearchParams({ ...query, page: String(number) })}`;

  return (
    <div className="mx-auto min-h-dvh max-w-5xl border-black lg:border-x">
      <StaffHeader role={role} />
      <main>
        <h1 className="sr-only">Admin</h1>
        <section aria-label="Totals" className="grid grid-cols-2 border-b border-black">
          <p className="border-r border-black bg-blue p-4 text-white">
            <strong className="block text-5xl">{total("registered")}</strong> registered
          </p>
          <p className="bg-red p-4 text-black">
            <strong className="block text-5xl">{total("entered")}</strong> entered
          </p>
        </section>

        <section className="grid gap-3 border-b border-black p-4 sm:grid-cols-2">
          <RegistrationSwitch open={open} />
          <a href="/api/admin/export" download className="btn btn-plain">Export CSV</a>
          <Link href="/admin/reports" className="btn btn-plain sm:col-span-2">WhatsApp reports</Link>
        </section>

        <CertificatePanel
          status={status}
          summary={summary}
          start={toIstInput(start)}
          end={toIstInput(end)}
          templateMissing={templateMissing}
          sectors={sectors.filter((s) => s.entered).map((s) => ({ name: s._id, entered: s.entered }))}
        />

        <details className="border-b border-black p-4">
          <summary className="cursor-pointer font-bold">Counts by sector</summary>
          <table className="mt-3 w-full text-left">
            <thead>
              <tr className="border-b border-black"><th className="py-2">Sector</th><th className="text-right">Registered</th><th className="text-right">Entered</th></tr>
            </thead>
            <tbody>
              {sectors.map((sector) => (
                <tr key={sector._id} className="border-b border-black">
                  <td className="py-2 [overflow-wrap:anywhere]">{label(sector._id)}</td>
                  <td className="text-right">{sector.registered}</td>
                  <td className="text-right">{sector.entered}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>

        <form className="grid gap-3 border-b border-black p-4 sm:grid-cols-[2fr_1fr_1fr_auto]">
          <input name="q" type="search" defaultValue={query.q} placeholder="Name, phone or ID" aria-label="Search" maxLength={60} className="field" />
          <select name="sector" defaultValue={query.sector} aria-label="Sector" className="field">
            <option value="">All sectors</option>
            {sectors.map((sector) => <option key={sector._id} value={sector._id}>{label(sector._id)}</option>)}
          </select>
          <select name="status" defaultValue={query.status} aria-label="Entry status" className="field">
            <option value="">Everyone</option>
            <option value="entered">Entered</option>
            <option value="not-entered">Not entered</option>
          </select>
          <button className="btn">Search</button>
        </form>

        <p className="flex justify-between gap-4 border-b border-black px-4 py-3">
          <span>{found} {found === 1 ? "registration" : "registrations"}</span>
          {(query.q || query.sector || query.status) && <Link href="/admin" className="font-bold text-blue underline">Clear filters</Link>}
        </p>
        <RegistrationList
          students={rows.map((s) => ({
            id: String(s._id),
            regId: s.regId,
            token: s.token,
            name: s.name,
            phone: s.phone,
            school: s.school,
            class: s.class,
            sector: s.sector,
            unit: s.unit,
            entry: s.enteredAt ? `Entered ${formatTime(s.enteredAt)} (${s.entryMethod})` : "",
          }))}
        />
        {pages > 1 && (
          <nav aria-label="Pages" className="flex items-center justify-between p-4">
            {page > 1 ? <Link href={pageLink(page - 1)} className="btn btn-plain">Previous</Link> : <span />}
            <span>Page {page} of {pages}</span>
            {page < pages ? <Link href={pageLink(page + 1)} className="btn btn-plain">Next</Link> : <span />}
          </nav>
        )}
      </main>
    </div>
  );
}
