import { TIMEZONE } from "./constants";

const NAIVE_LOCAL =
  /^(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/;

function zoneOffsetMs(instant: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(instant));
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  const asUtc = Date.UTC(
    read("year"),
    read("month") - 1,
    read("day"),
    read("hour"),
    read("minute"),
    read("second"),
  );
  return asUtc - instant;
}

function zonedLocalToDate(
  dateKey: string,
  hour: number,
  minute: number,
  second: number,
  timeZone: string,
): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second);
  const firstOffset = zoneOffsetMs(utcGuess, timeZone);
  let instant = utcGuess - firstOffset;
  const secondOffset = zoneOffsetMs(instant, timeZone);
  if (secondOffset !== firstOffset) {
    instant = utcGuess - secondOffset;
  }
  return new Date(instant);
}

export function parseDashboardInstant(value: string | Date): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  const trimmed = value.trim();
  if (!trimmed) return null;

  const naive = trimmed.match(NAIVE_LOCAL);
  if (naive) {
    return zonedLocalToDate(
      naive[1],
      Number(naive[2]),
      Number(naive[3]),
      Number(naive[4] ?? "0"),
      TIMEZONE,
    );
  }

  const date = new Date(trimmed);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function toIsoTimestamp(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = parseDashboardInstant(value);
  return date ? date.toISOString() : null;
}

export function cetDateKey(iso: string | Date): string {
  const date = parseDashboardInstant(iso);
  if (!date) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function todayCetKey(now = new Date()): string {
  return cetDateKey(now);
}

export function addDays(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const utc = Date.UTC(year, month - 1, day + days);
  return new Date(utc).toISOString().slice(0, 10);
}

export function enumerateDates(start: string, end: string): string[] {
  const dates: string[] = [];
  let cursor = start;
  while (cursor <= end) {
    dates.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return dates;
}

export function formatCetDateTime(iso: string | null): string {
  if (!iso) return "—";
  const date = parseDashboardInstant(iso);
  if (!date) return "—";
  return new Intl.DateTimeFormat("hu-HU", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatCetClock(iso: string): string {
  const date = parseDashboardInstant(iso);
  if (!date) return "—";
  return new Intl.DateTimeFormat("hu-HU", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

export function formatHuDate(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat("hu-HU", {
    month: "short",
    day: "numeric",
  }).format(new Date(Date.UTC(year, month - 1, day, 12)));
}

export function lastNDaysKeys(n: number, today = todayCetKey()): string[] {
  return Array.from({ length: n }, (_, index) => addDays(today, index - (n - 1)));
}

export function daysSinceCet(iso: string | null | undefined, today = todayCetKey()): number {
  if (!iso) return 0;
  const sentDay = cetDateKey(iso);
  if (!sentDay) return 0;
  const start = Date.parse(`${sentDay}T12:00:00Z`);
  const end = Date.parse(`${today}T12:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 0;
  return Math.max(0, Math.round((end - start) / 86_400_000));
}
