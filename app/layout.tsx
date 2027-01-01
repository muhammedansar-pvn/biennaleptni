import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { EVENT } from "@/lib/event";
import "./globals.css";

const grotesk = localFont({
  src: [
    { path: "../assets/fonts/space-grotesk-latin-400-normal.woff", weight: "400" },
    { path: "../assets/fonts/space-grotesk-latin-700-normal.woff", weight: "700" },
  ],
  variable: "--font-grotesk",
});
const anton = localFont({
  src: "../assets/fonts/anton-latin-400-normal.woff",
  variable: "--font-anton-local",
});

export const metadata: Metadata = {
  title: `${EVENT.tagline} | ${EVENT.title}`,
  description: `${EVENT.title}. ${EVENT.date}, ${EVENT.place}. ${EVENT.host}.`,
};
export const viewport: Viewport = { themeColor: "#F0EDE6" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${grotesk.variable} ${anton.variable}`}>
      <body>{children}</body>
    </html>
  );
}
