const shortDate = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit", month: "short", timeZone: "UTC",
});

export function formatReportDate(value) {
  if (value instanceof Date && !Number.isFinite(value.getTime())) return "";
  const day = (value instanceof Date ? value.toISOString() : String(value)).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return "";
  const date = new Date(`${day}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(day) ? shortDate.format(date) : "";
}

export function csvCell(value) {
  const text = String(value ?? "");
  const prefix = typeof value === "string" && /^\s*[=+\-@]/.test(text) ? "'" : "";
  return `"${prefix}${text.replaceAll('"', '""')}"`;
}

export function downloadCsv(rows, filename) {
  const csv = rows.map(row => row.map(csvCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function datedFilename(prefix) {
  return `${prefix}-${new Date().toISOString().slice(0, 10)}.csv`;
}
