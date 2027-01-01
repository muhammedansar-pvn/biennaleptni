import type { Metadata } from "next";
import { redirect } from "next/navigation";
import PageShell from "@/components/PageShell";
import { getRole, homeFor } from "@/lib/auth";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Staff login", robots: { index: false } };

export default async function LoginPage() {
  const role = await getRole();
  if (role) redirect(homeFor(role));
  return (
    <PageShell title="Staff login">
      <LoginForm />
    </PageShell>
  );
}
