export function formatInr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const sign = safe < 0 ? "-" : "";
  return `${sign}₹${Math.abs(safe).toLocaleString("en-IN")}`;
}

export function formatShortDate(isoDate?: string | null): string {
  if (!isoDate) return "Not set";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function getDefaultDueDateIso(weeksAhead = 4): string {
  const d = new Date();
  d.setDate(d.getDate() + weeksAhead * 7);
  return d.toISOString().slice(0, 10);
}
