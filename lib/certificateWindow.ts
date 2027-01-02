import "server-only";
import { connectDb } from "./db";
import { Setting } from "./models";

export type CertificateStatus = "soon" | "open" | "closed";
const IST = 5.5 * 3_600_000; // India has no daylight saving

/** Uses the server's clock. With no start time set, downloads are not open yet. */
export async function getCertificateWindow() {
  await connectDb();
  const setting = await Setting.findById("settings").lean();
  const start = setting?.certStart ?? null;
  const end = setting?.certEnd ?? null;
  const now = Date.now();
  const status: CertificateStatus =
    !start || now < start.getTime() ? "soon" : end && now >= end.getTime() ? "closed" : "open";
  return { start, end, status };
}

export async function saveCertificateWindow(certStart: Date | null, certEnd: Date | null) {
  await connectDb();
  await Setting.updateOne({ _id: "settings" }, { certStart, certEnd }, { upsert: true });
}

/** "2027-01-10T17:00" from a date field, always read as Indian time. */
export function parseIst(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00+05:30`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export const toIstInput = (date: Date | null) =>
  date ? new Date(date.getTime() + IST).toISOString().slice(0, 16) : "";
