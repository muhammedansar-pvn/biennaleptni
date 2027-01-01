import type { Metadata } from "next";
import StaffHeader from "@/components/StaffHeader";
import { requirePage } from "@/lib/auth";
import Scanner from "./Scanner";

export const metadata: Metadata = { title: "Scan passes", robots: { index: false } };

export default async function ScanPage() {
  const role = await requirePage("counter"); // counter staff may scan too
  return (
    <div className="mx-auto min-h-dvh max-w-xl border-black sm:border-x">
      <StaffHeader role={role} />
      <main>
        <h1 className="sr-only">Scan passes</h1>
        <Scanner />
      </main>
    </div>
  );
}
