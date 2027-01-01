"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { send } from "@/lib/post";

const LINKS = [
  { href: "/admin", label: "Admin", adminOnly: true },
  { href: "/counter", label: "Counter" },
  { href: "/admin/scan", label: "Scan" },
];

export default function StaffHeader({ role }: { role: "admin" | "counter" }) {
  const path = usePathname();

  async function logout() {
    const result = await send("/api/logout", {});
    if (result.error) return alert(result.error);
    window.location.assign("/login");
  }

  const item = "flex min-h-14 flex-1 items-center justify-center border-r border-black px-2 font-bold";
  return (
    <nav className="flex border-b border-black">
      {LINKS.filter((link) => role === "admin" || !link.adminOnly).map(({ href, label }) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
          className={`${item} ${path === href ? "bg-blue text-white" : ""}`}>
          {label}
        </Link>
      ))}
      <button onClick={logout} className={`${item} border-r-0`}>Log out</button>
    </nav>
  );
}
