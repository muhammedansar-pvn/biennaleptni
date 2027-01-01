import type { Metadata } from "next";
import StaffHeader from "@/components/StaffHeader";
import { requirePage } from "@/lib/auth";
import CounterDesk from "./CounterDesk";

export const metadata: Metadata = { title: "Counter", robots: { index: false } };

export default async function CounterPage() {
  const role = await requirePage("counter");
  return (
    <div className="mx-auto min-h-dvh max-w-3xl border-black md:border-x">
      <StaffHeader role={role} />
      <main className="p-4">
        <h1 className="sr-only">Counter check-in</h1>
        <CounterDesk />
      </main>
    </div>
  );
}
