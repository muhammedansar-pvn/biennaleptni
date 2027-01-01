import Image from "next/image";
import Link from "next/link";
import { EVENT } from "@/lib/event";

/** Poster-style frame for the public inner pages. Lines run to the screen edges. */
export default function PageShell({ title, children }: { title: string; children: React.ReactNode }) {
  const column = "mx-auto w-full max-w-xl border-black sm:border-x";
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-black">
        <div className={`${column} grid grid-cols-[1fr_7rem]`}>
          <div className="border-r border-black">
            <div className="h-8 border-b border-black bg-blue" />
            <Link href="/" className="block p-4 leading-tight">
              Higher Secondary
              <strong className="block text-xl">Students&rsquo; Biennale</strong>
            </Link>
          </div>
          <Image src="/logo.png" alt="Biennale logo" width={452} height={440} sizes="7rem" priority className="self-center p-3" />
        </div>
      </header>
      <div className="grid h-6 grid-cols-[2fr_3fr] border-b border-black">
        <div className="bg-blue" />
        <div className="bg-red" />
      </div>
      <main className={`${column} flex-1 p-4 py-8 sm:p-8`}>
        <h1 className="mb-6 text-3xl font-bold">{title}</h1>
        {children}
      </main>
      <footer className="border-t border-black text-sm">
        <div className={`${column} p-4`}>
          <strong>{EVENT.date}, {EVENT.place}</strong>
          <br />
          {EVENT.host}. Contact: {EVENT.contact}
        </div>
      </footer>
    </div>
  );
}
