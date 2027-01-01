import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import { isRegistrationOpen } from "@/lib/db";
import RegisterClient from "./RegisterClient";

export const metadata: Metadata = { title: "Register | Students' Biennale" };
export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const open = await isRegistrationOpen();
  return (
    <PageShell title={open ? "Register" : "Registration is closed"}>
      {open ? <RegisterClient /> : <p>Online registration has closed. You can still register at the counter on the day.</p>}
      <p className="mt-6">
        Already registered? <Link href="/find-pass" className="font-bold text-blue underline">Find your pass</Link>
      </p>
    </PageShell>
  );
}
