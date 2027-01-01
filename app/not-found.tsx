import Link from "next/link";
import PageShell from "@/components/PageShell";

export default function NotFound() {
  return (
    <PageShell title="Page not found">
      <p className="mb-6">This link is wrong or no longer works.</p>
      <Link href="/find-pass" className="btn w-full">Find your pass</Link>
    </PageShell>
  );
}
