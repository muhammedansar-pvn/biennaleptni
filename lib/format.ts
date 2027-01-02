const dateTime = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

export const formatTime = (date: Date | string) => dateTime.format(new Date(date));

const reportParts = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Kolkata",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

/** "02 Jan 2027, 8:45 AM" */
export function formatReportTime(date: Date) {
  const part = Object.fromEntries(reportParts.formatToParts(date).map((p) => [p.type, p.value]));
  return `${part.day} ${part.month} ${part.year}, ${part.hour}:${part.minute} ${part.dayPeriod}`;
}

/** Quotes a CSV cell and stops spreadsheets from running it as a formula. */
export function csvCell(value: unknown) {
  const text = String(value ?? "");
  return `"${(/^\s*[=+\-@\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
}
