/**
 * Local-first date helpers. The server runs on the student's machine, so
 * server-local time is the student's time (ADR-014). No date library —
 * these are the few operations the product actually needs.
 */

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function endOfDay(date: Date): Date {
  const start = startOfDay(date);
  return new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** Monday-first week containing `date`. */
export function startOfWeek(date: Date): Date {
  const day = (date.getDay() + 6) % 7; // Monday = 0
  return startOfDay(addDays(date, -day));
}

export function weekDays(date: Date): Date[] {
  const monday = startOfWeek(date);
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

/** "Saturday 30 August 2026" */
export function formatLongDate(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** "Sat 30 Aug" */
export function formatShortDate(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

/** "14:05" */
export function formatClock(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(
    2,
    "0",
  )}`;
}

/** Milliseconds as "2 h 40 m" / "40 m" / "<1 m". */
export function formatDurationMs(ms: number): string {
  if (ms < 60_000) return "<1 m";
  const totalMinutes = Math.floor(ms / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} m`;
  if (minutes === 0) return `${hours} h`;
  return `${hours} h ${minutes} m`;
}

/** Minutes as "1 h 30 m" / "45 m". */
export function formatMinutes(minutes: number): string {
  return formatDurationMs(minutes * 60_000);
}

/** "14:00–14:50" for a planned block. */
export function formatTimeRange(start: Date, minutes: number): string {
  const end = new Date(start.getTime() + minutes * 60_000);
  return `${formatClock(start)}–${formatClock(end)}`;
}

/** yyyy-mm-dd in local time, for URLs and date inputs. */
export function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Parse a yyyy-mm-dd string as a local date; null when malformed. */
export function parseDayKey(key: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  const [, year, month, day] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Combine a local date and an "HH:mm" string; null when time is invalid. */
export function atTime(date: Date, time: string): Date | null {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match) return null;
  const [, hours, minutes] = match;
  const combined = new Date(date);
  combined.setHours(Number(hours), Number(minutes), 0, 0);
  return Number.isNaN(combined.getTime()) ? null : combined;
}

/** "HH:mm" input value for a date. */
export function timeInputValue(date: Date): string {
  return formatClock(date);
}

/** Relative day label: "Today", "Tomorrow", "Yesterday", else short date. */
export function relativeDayLabel(date: Date, today = new Date()): string {
  if (isSameDay(date, today)) return "Today";
  if (isSameDay(date, addDays(today, 1))) return "Tomorrow";
  if (isSameDay(date, addDays(today, -1))) return "Yesterday";
  return formatShortDate(date);
}
