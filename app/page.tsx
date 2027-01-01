import Link from "next/link";
import Poster from "@/components/Poster";
import { EVENT } from "@/lib/event";

const DETAILS = [
  ["Date", EVENT.date],
  ["Time", EVENT.time],
  ["Place", EVENT.place],
  ["Venue", EVENT.venue],
  ["Contact", EVENT.contact],
];

export default function Home() {
  return (
    <main className="wide:grid wide:min-h-dvh wide:grid-cols-[min(56vw,75.2dvh)_1fr]">
      <h1 className="sr-only">{EVENT.tagline}: {EVENT.title}</h1>
      <Poster />
      <div className="flex flex-col border-black wide:border-l">
        <div className="hidden h-[3.84dvh] border-b border-black wide:block" />
        <div className="hidden min-h-12 flex-1 grid-cols-[3fr_1fr] border-b border-black wide:grid">
          <div className="border-r border-black bg-red" />
          <div />
        </div>
        <Link href="/register" className="flex min-h-20 items-center justify-center border-y border-black bg-blue p-4 text-3xl font-bold text-white wide:min-h-36 wide:border-t-0 wide:text-5xl">
          Register
        </Link>
        <Link href="/find-pass" className="flex min-h-14 items-center justify-center border-b border-black p-3 text-lg font-bold underline">
          Already registered? Find your pass
        </Link>
        <dl>
          {DETAILS.map(([label, value]) => (
            <div key={label} className="grid grid-cols-[6rem_1fr] border-b border-black wide:grid-cols-[9rem_1fr]">
              <dt className="border-r border-black p-4">{label}</dt>
              <dd className="p-4 font-bold [overflow-wrap:anywhere] wide:text-xl">{value}</dd>
            </div>
          ))}
        </dl>
        <footer className="flex flex-1 items-end justify-between gap-4 p-4">
          <strong>{EVENT.host}</strong>
          <Link href="/login" className="py-2 text-sm underline">Staff login</Link>
        </footer>
      </div>
    </main>
  );
}
