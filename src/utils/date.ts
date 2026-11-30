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

export function formatTimeSlot(
  startTime?: string | null,
  endTime?: string | null
): string | null {
  const start = (startTime || '').trim();
  const end = (endTime || '').trim();
  if (!start) return null;
  return end ? `${start} - ${end}` : start;
}

export function parseTimeSlot(timeSlot?: string | null): {
  startTime: string;
  endTime: string;
} {
  const raw = (timeSlot || '').trim();
  if (!raw) return { startTime: '', endTime: '' };
  const match = raw.match(/^(\d{2}:\d{2})(?:\s*-\s*(\d{2}:\d{2}))?$/);
  if (match) {
    return { startTime: match[1] || '', endTime: match[2] || '' };
  }
  return { startTime: '', endTime: '' };
}

export function computeReminderTime(
  startTime?: string | null,
  offsetMinutes?: number | null
): string | null {
  const start = (startTime || '').trim();
  if (!start || offsetMinutes === null || offsetMinutes === undefined) {
    return null;
  }
  const [hh, mm] = start.split(':').map(Number);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return null;

  let total = hh * 60 + mm - offsetMinutes;
  while (total < 0) total += 1440;
  total %= 1440;

  const outH = String(Math.floor(total / 60)).padStart(2, '0');
  const outM = String(total % 60).padStart(2, '0');
  return `${outH}:${outM}`;
}

export function addMinutesToHHMM(hhmm: string, deltaMinutes: number): string {
  const [hh, mm] = hhmm.split(':').map(Number);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return hhmm;
  let total = (hh * 60 + mm + deltaMinutes) % 1440;
  if (total < 0) total += 1440;
  const outH = String(Math.floor(total / 60)).padStart(2, '0');
  const outM = String(total % 60).padStart(2, '0');
  return `${outH}:${outM}`;
}

export function formatReminderBadge(offset?: number | null): string | null {
  if (offset === null || offset === undefined) return null;
  if (offset === 0) return 'At time';
  return `${offset}m before`;
}
