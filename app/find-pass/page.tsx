import type { Metadata } from "next";
import PageShell from "@/components/PageShell";
import FindPassForm from "./FindPassForm";

export const metadata: Metadata = { title: "Find your pass | Students' Biennale" };

export default function FindPassPage() {
  return (
    <PageShell title="Find your pass">
      <FindPassForm />
    </PageShell>
  );
}
