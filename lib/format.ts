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

/** Quotes a CSV cell and stops spreadsheets from running it as a formula. */
export function csvCell(value: unknown) {
  const text = String(value ?? "");
  return `"${(/^\s*[=+\-@\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
}
