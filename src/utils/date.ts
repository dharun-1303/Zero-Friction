/**
 * Returns local calendar date as YYYY-MM-DD.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns yesterday's local calendar date as YYYY-MM-DD.
 */
export function getYesterdayDateKey(date: Date = new Date()): string {
  const prev = new Date(date);
  prev.setDate(prev.getDate() - 1);
  return getLocalDateKey(prev);
}

/**
 * Computes whole local calendar days elapsed since an ISO timestamp.
 */
export function getDaysAgo(isoTimestamp: string, now: Date = new Date()): number {
  const created = new Date(isoTimestamp);
  if (Number.isNaN(created.getTime())) return 0;

  const startOfCreated = new Date(
    created.getFullYear(),
    created.getMonth(),
    created.getDate()
  );
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = startOfToday.getTime() - startOfCreated.getTime();
  return Math.max(0, Math.round(diffMs / 86_400_000));
}

export function formatDaysAgoBadge(isoTimestamp: string): string {
  const days = getDaysAgo(isoTimestamp);
  if (days === 0) return 'Today';
  return `${days}d ago`;
}
