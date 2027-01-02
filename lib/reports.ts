import { EVENT } from "./event";
import { formatReportTime } from "./format";
import { SECTORS } from "./validate";

export const OTHER = "Other";
export type SectorCount = { _id: string; registered: number; entered: number };

const HEADING = `*${EVENT.title.toUpperCase()}*\n_${EVENT.host}_`;
const ratio = (entered: number, registered: number) => (registered ? entered / registered : 0);
const percent = (entered: number, registered: number) => `${Math.round(ratio(entered, registered) * 100)}%`;

/** Removes the characters WhatsApp uses for formatting, and any line breaks. */
const plainName = (name: string) => name.replace(/[*_~`]/g, "").replace(/\s+/g, " ").trim();

/** All listed sectors, sorted by score and then A to Z. Any other saved value is added up as "Other", last. */
function rank(counts: SectorCount[], score: (row: SectorCount) => number) {
  const rows = SECTORS.map((name) => counts.find((c) => c._id === name) ?? { _id: name, registered: 0, entered: 0 });
  rows.sort((a, b) => score(b) - score(a) || a._id.localeCompare(b._id));
  const other = counts.filter((c) => !SECTORS.includes(c._id));
  return other.length ? [...rows, { _id: OTHER, ...total(other) }] : rows;
}

const total = (counts: SectorCount[]) => ({
  registered: counts.reduce((sum, c) => sum + c.registered, 0),
  entered: counts.reduce((sum, c) => sum + c.entered, 0),
});

export function registrationReport(counts: SectorCount[], now: Date) {
  const lines = rank(counts, (c) => c.registered).map((c, i) => `${i + 1}. ${c._id}: *${c.registered}*`);
  return [
    HEADING,
    `📋 *Registration Status*\n🗓 ${formatReportTime(now)}`,
    lines.join("\n"),
    `*Total: ${total(counts).registered}*`,
    `🔗 Register: ${EVENT.url}`,
  ].join("\n\n");
}

export function checkInReport(counts: SectorCount[], now: Date) {
  const lines = rank(counts, (c) => ratio(c.entered, c.registered)).map(
    (c, i) => `${i + 1}. ${c._id}: *${c.entered}/${c.registered}* (${percent(c.entered, c.registered)})`,
  );
  const { entered, registered } = total(counts);
  return [
    HEADING,
    `✅ *Check-in Status*\n🗓 ${formatReportTime(now)}`,
    lines.join("\n"),
    `*Entered: ${entered}/${registered}* (${percent(entered, registered)})\n*Yet to arrive: ${registered - entered}*`,
  ].join("\n\n");
}

export function sectorReport(sector: string, students: { name: string; entered: boolean }[], now: Date) {
  const list = students
    .map((s) => ({ ...s, name: plainName(s.name) }))
    .sort((a, b) => Number(b.entered) - Number(a.entered) || a.name.localeCompare(b.name));
  return [
    HEADING,
    `📍 *${sector === OTHER ? "Other Sectors" : `${sector} Sector`}*\n🗓 ${formatReportTime(now)}`,
    list.map((s) => `${s.entered ? "✅" : "▫️"} ${s.name}`).join("\n") || "No students registered yet",
    `*Entered: ${list.filter((s) => s.entered).length}/${list.length}*`,
  ].join("\n\n");
}
