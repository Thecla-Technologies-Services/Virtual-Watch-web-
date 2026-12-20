// Display helpers for API values (ISO dates, enum names, money).

const DASH = "—";

/** "2024-03-12T10:00:00Z" → "Mar 12, 2024" */
export function formatDate(iso?: string | null): string {
  if (!iso) return DASH;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return DASH;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** "2024-03-12T10:00:00Z" → "12 Mar 2024, 10:00" */
export function formatDateTime(iso?: string | null): string {
  if (!iso) return DASH;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return DASH;
  return d.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** "2 hours ago", "3 days ago", or a date once it's over a month old. */
export function formatRelative(iso?: string | null, never = "Never"): string {
  if (!iso) return never;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return never;
  const seconds = Math.round((Date.now() - d.getTime()) / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  return formatDate(iso);
}

/** "DomiciliaryCare" → "Domiciliary care", "FREE_TRIAL" → "Free trial" */
export function labelize(value?: string | null): string {
  if (!value) return DASH;
  const words = value
    .replace(/[_-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function formatMoney(amount?: number | null, currency = "GBP"): string {
  if (amount === undefined || amount === null) return DASH;
  try {
    return new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(amount);
  } catch {
    return amount.toFixed(2);
  }
}

/** "+8%" / "-3%" with the sign, for KPI deltas. */
export function formatPercentChange(value?: number | null): string {
  if (value === undefined || value === null) return DASH;
  const rounded = Math.round(value * 10) / 10;
  return `${rounded > 0 ? "+" : ""}${rounded}%`;
}

export function initialsOf(name?: string | null): string {
  if (!name) return "?";
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function orDash(value?: string | number | null): string {
  return value === undefined || value === null || value === "" ? DASH : String(value);
}
