/**
 * Currency/number formatting for the whole app. EBOS displays Thai Baht
 * with an English UI (per PRD locale scope) — one helper here so no
 * component hand-rolls its own "฿" + toFixed combination.
 */
export function formatTHB(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return `฿${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return `${value.toFixed(1)}%`;
}

/**
 * Human duration from a past date to now, e.g. "2y 3m", "5m", "12 days".
 * Used for supplier tenure (now − register date).
 */
export function formatDurationSince(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const from = new Date(dateStr);
  if (Number.isNaN(from.getTime())) return "—";

  const now = new Date();
  let months = (now.getFullYear() - from.getFullYear()) * 12 + (now.getMonth() - from.getMonth());
  if (now.getDate() < from.getDate()) months -= 1;

  if (months < 0) return "—";
  if (months === 0) {
    const days = Math.max(0, Math.floor((now.getTime() - from.getTime()) / 86_400_000));
    return `${days} day${days === 1 ? "" : "s"}`;
  }
  const years = Math.floor(months / 12);
  const rem = months % 12;
  if (years === 0) return `${rem}m`;
  return rem === 0 ? `${years}y` : `${years}y ${rem}m`;
}

/** Short "just now" / "5m ago" / "3h ago" style recency, for AI Copilot finding freshness. */
export function formatRelativeTime(dateStr: string | null | undefined): string {
  if (!dateStr) return "never";
  const from = new Date(dateStr).getTime();
  if (Number.isNaN(from)) return "never";

  const seconds = Math.max(0, Math.floor((Date.now() - from) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
